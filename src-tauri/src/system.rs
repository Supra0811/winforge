use crate::ps::{clean_ps_json, run_ps_capture, run_ps_streaming};
use crate::runner::{emit_log, AppState};
use serde::{Deserialize, Serialize};
use std::sync::atomic::Ordering;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    pub os_name: String,
    pub os_version: String,
    pub os_build: String,
    pub computer_name: String,
    pub user_name: String,
    pub cpu_name: String,
    pub ram_total_gb: f64,
    pub ram_free_gb: f64,
    pub gpu_name: String,
    pub disk_c_free_gb: f64,
    pub disk_c_total_gb: f64,
    pub power_plan: String,
    pub is_admin: bool,
    pub winget_available: bool,
    pub winget_version: String,
}

#[tauri::command]
pub async fn get_system_info() -> Result<SystemInfo, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let script = r#"
$os = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
$cpu = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1
$gpus = @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Where-Object {
    $_.Name -and $_.Name -notmatch 'Parsec|Virtual|Basic Display|Microsoft Remote|RDP|VMware|VBox|Citrix|Mirror|spacedesk'
})
$gpu = $gpus | Where-Object { $_.Name -match 'NVIDIA|GeForce|RTX|GTX|Quadro|Radeon\s+RX|Radeon\s+Pro|Intel.*Arc' } | Select-Object -First 1
if (-not $gpu) { $gpu = $gpus | Select-Object -First 1 }
if (-not $gpu) { $gpu = Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Select-Object -First 1 }
$disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'" -ErrorAction SilentlyContinue
$regVer = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion' -ErrorAction SilentlyContinue
$build = if ($regVer.CurrentBuild) { [string]$regVer.CurrentBuild } else { [string]$os.BuildNumber }
$displayVer = if ($regVer.DisplayVersion) { [string]$regVer.DisplayVersion } else { '' }
$osName = if ($build -match '^\d+$' -and [int]$build -ge 22000) {
    ($os.Caption -replace 'Windows 10', 'Windows 11').Trim()
} else {
    ([string]$os.Caption).Trim()
}
$osName = ($osName -replace '^Microsoft\s+', '').Trim()

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

$activeScheme = (powercfg /getactivescheme 2>$null) | Out-String
$powerPlan = 'Equilibrado'
if ($activeScheme -match '\((.+)\)') {
    $powerPlan = $Matches[1].Trim()
}

$wingetCmd = Get-Command winget -ErrorAction SilentlyContinue
$wingetAvail = $null -ne $wingetCmd
$wingetVer = ''
if ($wingetAvail) {
    $wv = (& winget --version 2>$null) | Out-String
    $wingetVer = $wv.Trim()
}

$ramTotal = if ($os.TotalVisibleMemorySize) { [math]::Round($os.TotalVisibleMemorySize / 1MB, 1) } else { 0 }
$ramFree = if ($os.FreePhysicalMemory) { [math]::Round($os.FreePhysicalMemory / 1MB, 1) } else { 0 }
$diskTotal = if ($disk.Size) { [math]::Round($disk.Size / 1GB, 1) } else { 0 }
$diskFree = if ($disk.FreeSpace) { [math]::Round($disk.FreeSpace / 1GB, 1) } else { 0 }

$info = [ordered]@{
    os_name = $osName
    os_version = $displayVer
    os_build = $build
    computer_name = [string]$env:COMPUTERNAME
    user_name = [string]$env:USERNAME
    cpu_name = if ($cpu.Name) { ([string]$cpu.Name -replace '\s+', ' ').Trim() } else { 'Desconhecido' }
    ram_total_gb = $ramTotal
    ram_free_gb = $ramFree
    gpu_name = if ($gpu.Name) { ([string]$gpu.Name -replace '\s+', ' ').Trim() } else { 'Desconhecida' }
    disk_c_free_gb = $diskFree
    disk_c_total_gb = $diskTotal
    power_plan = $powerPlan
    is_admin = [bool]$isAdmin
    winget_available = [bool]$wingetAvail
    winget_version = $wingetVer
}
$info | ConvertTo-Json -Compress
"#;

        let res = run_ps_capture(script)?;
        let json = clean_ps_json(&res.stdout);
        serde_json::from_str::<SystemInfo>(json).map_err(|e| {
            format!(
                "Não foi possível ler informações do sistema: {} | saída: {}",
                e,
                res.stdout.trim()
            )
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn relaunch_as_admin(app: AppHandle) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| format!("Falha ao localizar executável: {}", e))?;
    let exe_escaped = exe.display().to_string().replace('\'', "''");
    let script = format!(
        "Start-Process -FilePath '{}' -Verb RunAs",
        exe_escaped
    );
    let res = run_ps_capture(&script)?;
    if !res.success {
        return Err(
            "Elevação cancelada ou recusada pelo Controle de Conta de Usuário (UAC).".to_string(),
        );
    }
    app.exit(0);
    Ok(())
}

#[tauri::command]
pub async fn create_restore_point(description: Option<String>) -> Result<String, String> {
    let desc = description
        .unwrap_or_else(|| format!("WinForge {}", chrono::Local::now().format("%Y-%m-%d %H:%M")))
        .replace('\'', "''");

    tauri::async_runtime::spawn_blocking(move || {
        let script = format!(
            r#"
$ErrorActionPreference = 'Stop'
Enable-ComputerRestore -Drive 'C:\' -ErrorAction SilentlyContinue
$srKey = 'HKLM:\Software\Microsoft\Windows NT\CurrentVersion\SystemRestore'
$prevFreq = (Get-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -ErrorAction SilentlyContinue).SystemRestorePointCreationFrequency
Set-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -Value 0 -Type DWord -Force
try {{
    Checkpoint-Computer -Description '{desc}' -RestorePointType 'MODIFY_SETTINGS'
    Write-Output "OK: Ponto de restauração criado com sucesso ({desc})."
}} finally {{
    if ($null -ne $prevFreq) {{
        Set-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -Value $prevFreq -Type DWord -Force
    }} else {{
        Remove-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -ErrorAction SilentlyContinue
    }}
}}
"#
        );
        let res = run_ps_capture(&script)?;
        if res.success {
            Ok(res.stdout.trim().to_string())
        } else {
            let err = res.stderr.trim();
            Err(if err.is_empty() {
                "Não foi possível criar o ponto de restauração. Execute como Administrador.".to_string()
            } else {
                err.to_string()
            })
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn restart_explorer() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let script = r#"
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 600
Start-Process explorer.exe
Write-Output 'Explorer reiniciado.'
"#;
        let res = run_ps_capture(script)?;
        if res.success {
            Ok("Explorer reiniciado com sucesso.".to_string())
        } else {
            Err(res.stderr.trim().to_string())
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn run_maintenance_action(
    app: AppHandle,
    state: tauri::State<'_, AppState>,
    action_id: String,
) -> Result<String, String> {
    if state.is_running.swap(true, Ordering::SeqCst) {
        return Err("Já existe uma execução em andamento.".to_string());
    }
    state.cancel_flag.store(false, Ordering::SeqCst);

    let cancel_flag = state.cancel_flag.clone();
    let is_running = state.is_running.clone();

    let (title, script) = match action_id.as_str() {
        "repair_winget" => (
            "Reparar / atualizar Winget",
            crate::winget::WINGET_PREPARE_SCRIPT,
        ),
        "clean_temp" => (
            "Limpeza de arquivos temporários",
            r#"
$freed = 0
$targets = @($env:TEMP, 'C:\Windows\Temp', 'C:\Windows\SoftwareDistribution\Download')
foreach ($t in $targets) {
    if (Test-Path $t) {
        Write-Output "Limpando: $t"
        Get-ChildItem -Path $t -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object {
            try {
                if (-not $_.PSIsContainer) {
                    $size = $_.Length
                    Remove-Item $_.FullName -Force -ErrorAction Stop
                    $freed += $size
                }
            } catch {}
        }
        Get-ChildItem -Path $t -Directory -Force -ErrorAction SilentlyContinue | ForEach-Object {
            Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
}
$mb = [math]::Round($freed / 1MB, 1)
Write-Output "Espaço liberado: $mb MB"
"#,
        ),
        "flush_dns" => (
            "Limpeza de cache DNS",
            r#"
ipconfig /flushdns
Write-Output 'Cache DNS limpo.'
"#,
        ),
        "clear_recycle" => (
            "Esvaziar Lixeira",
            r#"
Clear-RecycleBin -Force -ErrorAction SilentlyContinue
Write-Output 'Lixeira esvaziada.'
"#,
        ),
        "sfc_scan" => (
            "Verificação de integridade (SFC /scannow)",
            r#"
Write-Output 'Executando sfc /scannow (pode levar alguns minutos)...'
sfc /scannow
"#,
        ),
        "dism_health" => (
            "Reparo de imagem (DISM RestoreHealth)",
            r#"
Write-Output 'Executando DISM /Online /Cleanup-Image /RestoreHealth...'
DISM /Online /Cleanup-Image /RestoreHealth
"#,
        ),
        _ => {
            is_running.store(false, Ordering::SeqCst);
            return Err(format!("Ação de manutenção desconhecida: {}", action_id));
        }
    };

    emit_log(&app, "cmd", &format!("▶ Manutenção: {}", title), Some(&action_id));

    let result = tauri::async_runtime::spawn_blocking(move || {
        let app_for_log = app.clone();
        let aid = action_id.clone();
        let run_res = run_ps_streaming(script, &cancel_flag, move |is_err, line| {
            emit_log(
                &app_for_log,
                if is_err { "warn" } else { "info" },
                &line,
                Some(&aid),
            );
        });
        is_running.store(false, Ordering::SeqCst);

        match run_res {
            Ok((_, true)) => {
                emit_log(&app, "warn", "Manutenção cancelada pelo usuário.", Some(&action_id));
                Err("Cancelado pelo usuário.".to_string())
            }
            Ok((0, false)) => {
                emit_log(&app, "ok", &format!("✓ Concluído: {}", title), Some(&action_id));
                Ok(format!("{} concluída.", title))
            }
            Ok((code, false)) => {
                emit_log(
                    &app,
                    "warn",
                    &format!("Finalizado com código {}. Algumas etapas podem exigir privilégio de Administrador.", code),
                    Some(&action_id),
                );
                Ok(format!("{} finalizada (código {}).", title, code))
            }
            Err(e) => {
                emit_log(&app, "error", &e, Some(&action_id));
                Err(e)
            }
        }
    })
    .await
    .map_err(|e| e.to_string())?;

    result
}
