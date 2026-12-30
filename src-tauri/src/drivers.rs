use crate::ps::{clean_ps_json, run_ps_capture, run_ps_streaming};
use crate::runner::{emit_log, AppState, FinishedEvent, TaskStatusEvent};
use serde::{Deserialize, Serialize};
use std::sync::atomic::Ordering;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProblemDevice {
    pub name: String,
    pub device_class: String,
    pub device_id: String,
    pub error_code: u32,
    pub error_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledDriver {
    pub device_name: String,
    pub device_class: String,
    pub manufacturer: String,
    pub driver_version: String,
    pub driver_date: String,
    pub inf_name: String,
    pub is_signed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VendorRecommendation {
    pub vendor: String,
    pub name: String,
    pub winget_id: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareDriverReport {
    pub problem_devices: Vec<ProblemDevice>,
    pub installed_drivers: Vec<InstalledDriver>,
    pub vendor_recommendations: Vec<VendorRecommendation>,
    pub wu_drivers_blocked_by_policy: bool,
    pub wu_service_status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriverUpdateItem {
    pub update_id: String,
    pub title: String,
    pub driver_class: String,
    pub manufacturer: String,
    pub provider: String,
    pub driver_date: String,
    pub size_mb: f64,
    pub is_mandatory: bool,
    pub reboot_required: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriverUpdateScanResult {
    pub updates: Vec<DriverUpdateItem>,
    pub wu_drivers_blocked_by_policy: bool,
    pub checked_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DriverInstallRequest {
    pub update_ids: Option<Vec<String>>,
    pub create_restore_point: bool,
}

pub const SCAN_HARDWARE_DRIVERS_SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'

$errorLabels = @{
    1  = 'Não configurado corretamente'
    10 = 'Falha ao iniciar o dispositivo'
    12 = 'Recursos insuficientes'
    14 = 'Reinício necessário'
    18 = 'Reinstalar driver'
    19 = 'Registro corrompido'
    21 = 'Removendo dispositivo'
    24 = 'Dispositivo ausente ou não funciona'
    28 = 'Driver não instalado'
    31 = 'Dispositivo não está funcionando'
    32 = 'Driver desabilitado no registro'
    37 = 'Falha ao inicializar o driver'
    39 = 'Driver corrompido ou ausente'
    43 = 'Falha reportada pelo dispositivo'
}

$problemList = [System.Collections.Generic.List[object]]::new()
$pnp = Get-CimInstance Win32_PnPEntity -ErrorAction SilentlyContinue | Where-Object {
    $null -ne $_.ConfigManagerErrorCode -and $_.ConfigManagerErrorCode -ne 0 -and $_.ConfigManagerErrorCode -ne 22
}
foreach ($d in $pnp) {
    $code = [int]$d.ConfigManagerErrorCode
    $label = if ($errorLabels.ContainsKey($code)) { $errorLabels[$code] } else { "Código de erro $code" }
    $problemList.Add([ordered]@{
        name = if ($d.Name) { [string]$d.Name } else { 'Dispositivo desconhecido' }
        device_class = if ($d.PNPClass) { [string]$d.PNPClass } else { 'Outro' }
        device_id = if ($d.DeviceID) { [string]$d.DeviceID } else { '' }
        error_code = $code
        error_label = $label
    })
}

$allowedClasses = @('Display','Net','MEDIA','Bluetooth','System','SCSIAdapter','HDC','USB','Firmware','Monitor','Camera','Biometric')
$seen = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
$driverList = [System.Collections.Generic.List[object]]::new()

$signed = Get-CimInstance Win32_PnPSignedDriver -ErrorAction SilentlyContinue | Where-Object {
    $_.DeviceName -and $_.DriverVersion -and ($allowedClasses -contains $_.DeviceClass)
} | Sort-Object DeviceClass, DeviceName

foreach ($drv in $signed) {
    $dName = ([string]$drv.DeviceName).Trim()
    if (-not $dName -or -not $seen.Add($dName)) { continue }
    $dateStr = ''
    if ($null -ne $drv.DriverDate) {
        try {
            $dt = [datetime]$drv.DriverDate
            if ($dt.Year -gt 1990) { $dateStr = $dt.ToString('yyyy-MM-dd') }
        } catch {}
    }
    $driverList.Add([ordered]@{
        device_name = $dName
        device_class = if ($drv.DeviceClass) { [string]$drv.DeviceClass } else { 'Other' }
        manufacturer = if ($drv.Manufacturer) { [string]$drv.Manufacturer } else { 'Desconhecido' }
        driver_version = [string]$drv.DriverVersion
        driver_date = $dateStr
        inf_name = if ($drv.InfName) { [string]$drv.InfName } else { '' }
        is_signed = [bool]$drv.IsSigned
    })
    if ($driverList.Count -ge 150) { break }
}

$vendorList = [System.Collections.Generic.List[object]]::new()
$cs = Get-CimInstance Win32_ComputerSystem -ErrorAction SilentlyContinue
$sysManuf = if ($cs -and $cs.Manufacturer) { [string]$cs.Manufacturer } else { '' }
$cpuNames = ((Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }) -join ' ')
$gpuNames = ((Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }) -join ' ')
$netNames = ((Get-CimInstance Win32_NetworkAdapter -ErrorAction SilentlyContinue | ForEach-Object { $_.Name }) -join ' ')
$hwBlob = "$sysManuf $cpuNames $gpuNames $netNames"

if ($hwBlob -match 'Intel') {
    $vendorList.Add([ordered]@{
        vendor = 'Intel'
        name = 'Intel Driver & Support Assistant'
        winget_id = 'Intel.IntelDriverAndSupportAssistant'
        reason = 'Hardware Intel detectado (chipset, gráfico ou rede). Mantém drivers oficiais atualizados direto da Intel.'
    })
}
if ($sysManuf -match 'Dell') {
    $vendorList.Add([ordered]@{
        vendor = 'Dell'
        name = 'Dell Command | Update'
        winget_id = 'Dell.CommandUpdate'
        reason = 'Computador Dell detectado. Atualiza BIOS, chipset e drivers oficiais da Dell.'
    })
}
if ($sysManuf -match 'Lenovo') {
    $vendorList.Add([ordered]@{
        vendor = 'Lenovo'
        name = 'Lenovo System Update'
        winget_id = 'Lenovo.SystemUpdate'
        reason = 'Computador Lenovo detectado. Atualiza firmware e drivers oficiais da Lenovo.'
    })
}

$wuPolicy = Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate' -Name 'ExcludeWUDriversInQualityUpdate' -ErrorAction SilentlyContinue
$wuBlocked = ($null -ne $wuPolicy -and [int]$wuPolicy.ExcludeWUDriversInQualityUpdate -eq 1)

$wuSvc = Get-Service -Name 'wuauserv' -ErrorAction SilentlyContinue
$wuStatus = if ($wuSvc) { [string]$wuSvc.Status } else { 'Desconhecido' }

$report = [ordered]@{
    problem_devices = $problemList
    installed_drivers = $driverList
    vendor_recommendations = $vendorList
    wu_drivers_blocked_by_policy = [bool]$wuBlocked
    wu_service_status = $wuStatus
}
$report | ConvertTo-Json -Depth 4 -Compress
"#;

pub const SCAN_DRIVER_UPDATES_SCRIPT: &str = r#"
$ErrorActionPreference = 'Stop'

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($isAdmin) {
    foreach ($svcName in @('BITS', 'wuauserv')) {
        $svc = Get-Service -Name $svcName -ErrorAction SilentlyContinue
        if ($svc -and $svc.Status -ne 'Running') {
            if ($svc.StartType -eq 'Disabled') {
                Set-Service -Name $svcName -StartupType Manual -ErrorAction SilentlyContinue
            }
            Start-Service -Name $svcName -ErrorAction SilentlyContinue
        }
    }
}

$wuPolicy = Get-ItemProperty -Path 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate' -Name 'ExcludeWUDriversInQualityUpdate' -ErrorAction SilentlyContinue
$wuBlocked = ($null -ne $wuPolicy -and [int]$wuPolicy.ExcludeWUDriversInQualityUpdate -eq 1)

$session = New-Object -ComObject Microsoft.Update.Session
$searcher = $session.CreateUpdateSearcher()
$searcher.Online = $true
$searcher.ServerSelection = 2

$result = $searcher.Search("IsInstalled=0 and Type='Driver' and IsHidden=0")

$list = [System.Collections.Generic.List[object]]::new()
foreach ($u in $result.Updates) {
    $dateStr = ''
    if ($null -ne $u.DriverVerDate) {
        try {
            $dt = [datetime]$u.DriverVerDate
            if ($dt.Year -gt 1990) { $dateStr = $dt.ToString('yyyy-MM-dd') }
        } catch {}
    }
    $sizeMb = 0.0
    if ($u.MaxDownloadSize) {
        $sizeMb = [math]::Round([double]$u.MaxDownloadSize / 1MB, 1)
    }
    $list.Add([ordered]@{
        update_id = [string]$u.Identity.UpdateID
        title = [string]$u.Title
        driver_class = if ($u.DriverClass) { [string]$u.DriverClass } else { 'Driver' }
        manufacturer = if ($u.DriverManufacturer) { [string]$u.DriverManufacturer } else { 'Desconhecido' }
        provider = if ($u.DriverProvider) { [string]$u.DriverProvider } else { '' }
        driver_date = $dateStr
        size_mb = $sizeMb
        is_mandatory = [bool]($u.IsMandatory -or $u.AutoSelectOnWebSites)
        reboot_required = [bool]$u.RebootRequired
    })
}

$payload = [ordered]@{
    updates = $list
    wu_drivers_blocked_by_policy = [bool]$wuBlocked
    checked_at = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')
}
$payload | ConvertTo-Json -Depth 4 -Compress
"#;

pub fn build_install_drivers_script(update_ids: Option<&[String]>) -> String {
    let filter_block = match update_ids {
        Some(ids) if !ids.is_empty() => {
            let quoted: Vec<String> = ids
                .iter()
                .map(|id| format!("'{}'", id.replace('\'', "''")))
                .collect();
            format!("$targetIds = @({})", quoted.join(", "))
        }
        _ => "$targetIds = @()".to_string(),
    };

    format!(
        r#"
$ErrorActionPreference = 'Continue'
{filter_block}

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {{
    Write-Error 'Privilégio de Administrador necessário para instalar drivers. Use o botão "Elevar p/ Admin" no topo.'
    exit 5
}}

Write-Output 'Verificando serviços do Windows Update...'
foreach ($svcName in @('BITS', 'wuauserv')) {{
    $svc = Get-Service -Name $svcName -ErrorAction SilentlyContinue
    if ($svc) {{
        if ($svc.StartType -eq 'Disabled') {{
            Set-Service -Name $svcName -StartupType Manual -ErrorAction SilentlyContinue
        }}
        if ($svc.Status -ne 'Running') {{
            Start-Service -Name $svcName -ErrorAction SilentlyContinue
        }}
    }}
}}

$dsKey = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\DriverSearching'
if (Test-Path $dsKey) {{
    Set-ItemProperty -Path $dsKey -Name 'SearchOrderConfig' -Value 1 -Type DWord -Force -ErrorAction SilentlyContinue
}}

$wuPolicyKey = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsUpdate'
$prevExclude = $null
if (Test-Path $wuPolicyKey) {{
    $prop = Get-ItemProperty -Path $wuPolicyKey -Name 'ExcludeWUDriversInQualityUpdate' -ErrorAction SilentlyContinue
    if ($null -ne $prop -and [int]$prop.ExcludeWUDriversInQualityUpdate -eq 1) {{
        $prevExclude = 1
        Write-Output 'Política de bloqueio de drivers detectada — liberando temporariamente para esta atualização...'
        Set-ItemProperty -Path $wuPolicyKey -Name 'ExcludeWUDriversInQualityUpdate' -Value 0 -Type DWord -Force -ErrorAction SilentlyContinue
    }}
}}

$installed = 0
$failed = 0
$rebootRequired = $false

try {{
    Write-Output 'Pesquisando drivers online no Windows Update (pode levar 15 a 45 segundos)...'
    $session = New-Object -ComObject Microsoft.Update.Session
    $searcher = $session.CreateUpdateSearcher()
    $searcher.Online = $true
    $searcher.ServerSelection = 2

    $searchResult = $searcher.Search("IsInstalled=0 and Type='Driver' and IsHidden=0")
    $selected = [System.Collections.Generic.List[object]]::new()

    foreach ($u in $searchResult.Updates) {{
        if ($targetIds.Count -eq 0 -or ($targetIds -contains [string]$u.Identity.UpdateID)) {{
            $selected.Add($u)
        }}
    }}

    if ($selected.Count -eq 0) {{
        Write-Output 'Todos os drivers já estão atualizados pelo Windows Update.'
        exit 0
    }}

    Write-Output ("Encontrados " + $selected.Count + " driver(s) para instalar.")
    $idx = 0

    foreach ($u in $selected) {{
        $idx++
        $title = [string]$u.Title
        Write-Output ("[$idx/" + $selected.Count + "] Preparando: $title")

        if (-not $u.EulaAccepted) {{
            try {{ $u.AcceptEula() }} catch {{}}
        }}

        $col = New-Object -ComObject Microsoft.Update.UpdateColl
        [void]$col.Add($u)

        if (-not $u.IsDownloaded) {{
            Write-Output ("[$idx/" + $selected.Count + "] Baixando...")
            $downloader = $session.CreateUpdateDownloader()
            $downloader.Updates = $col
            $dlRes = $downloader.Download()
            if ($dlRes.ResultCode -ne 2 -and $dlRes.ResultCode -ne 3) {{
                $failed++
                Write-Output ("✗ Falha no download ($($dlRes.ResultCode)): $title")
                continue
            }}
        }}

        Write-Output ("[$idx/" + $selected.Count + "] Instalando...")
        $installer = $session.CreateUpdateInstaller()
        $installer.ForceQuiet = $true
        $installer.Updates = $col
        $instRes = $installer.Install()

        if ($instRes.RebootRequired) {{
            $rebootRequired = $true
        }}

        if ($instRes.ResultCode -eq 2) {{
            $installed++
            Write-Output ("✓ Instalado com sucesso: $title")
        }} elseif ($instRes.ResultCode -eq 3) {{
            $installed++
            Write-Output ("⚠ Instalado com avisos: $title")
        }} else {{
            $failed++
            Write-Output ("✗ Falha na instalação ($($instRes.ResultCode)): $title")
        }}
    }}

    Write-Output 'Reescaneando dispositivos Plug and Play...'
    & pnputil.exe /scan-devices 2>$null | Out-Null

    Write-Output ("Resumo: $installed driver(s) instalado(s), $failed falha(s).")
    if ($rebootRequired) {{
        Write-Output 'REBOOT_REQUIRED: Reinicie o computador para concluir a ativação dos novos drivers.'
    }}
}} finally {{
    if ($null -ne $prevExclude) {{
        Set-ItemProperty -Path $wuPolicyKey -Name 'ExcludeWUDriversInQualityUpdate' -Value $prevExclude -Type DWord -Force -ErrorAction SilentlyContinue
    }}
}}

if ($failed -gt 0) {{ exit 1 }} else {{ exit 0 }}
"#
    )
}

#[tauri::command]
pub async fn scan_hardware_drivers() -> Result<HardwareDriverReport, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let res = run_ps_capture(SCAN_HARDWARE_DRIVERS_SCRIPT)?;
        let json = clean_ps_json(&res.stdout);
        serde_json::from_str::<HardwareDriverReport>(json).map_err(|e| {
            format!(
                "Não foi possível ler drivers locais: {} | saída: {}",
                e,
                res.stdout.trim()
            )
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn scan_driver_updates() -> Result<DriverUpdateScanResult, String> {
    tauri::async_runtime::spawn_blocking(|| {
        let res = run_ps_capture(SCAN_DRIVER_UPDATES_SCRIPT)?;
        if !res.success && res.stdout.trim().is_empty() {
            let err = res.stderr.trim();
            return Err(if err.is_empty() {
                "Falha ao pesquisar drivers no Windows Update.".to_string()
            } else {
                format!("Falha ao pesquisar drivers: {}", err)
            });
        }
        let json = clean_ps_json(&res.stdout);
        serde_json::from_str::<DriverUpdateScanResult>(json).map_err(|e| {
            format!(
                "Não foi possível interpretar resposta do Windows Update: {} | saída: {}",
                e,
                res.stdout.trim()
            )
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

fn emit_driver_status(
    app: &AppHandle,
    task_id: &str,
    label: &str,
    status: &str,
    index: usize,
    total: usize,
    message: Option<&str>,
) {
    let _ = app.emit(
        "runner:task-status",
        TaskStatusEvent {
            task_id: task_id.to_string(),
            label: label.to_string(),
            status: status.to_string(),
            index,
            total,
            message: message.map(|s| s.to_string()),
        },
    );
}

#[tauri::command]
pub async fn install_driver_updates(
    app: AppHandle,
    state: tauri::State<'_, AppState>,
    request: DriverInstallRequest,
) -> Result<(), String> {
    if state.is_running.swap(true, Ordering::SeqCst) {
        return Err("Já existe uma fila em execução.".to_string());
    }
    state.cancel_flag.store(false, Ordering::SeqCst);

    let cancel_flag = state.cancel_flag.clone();
    let is_running = state.is_running.clone();

    tauri::async_runtime::spawn_blocking(move || {
        let total = 1 + usize::from(request.create_restore_point);
        let _ = app.emit("runner:start", total);

        let mut step_index = 0usize;
        let mut succeeded = 0usize;
        let mut failed = 0usize;
        let mut cancelled = false;

        if request.create_restore_point {
            step_index += 1;
            let tid = "__restore_point__";
            let label = "Criar Ponto de Restauração";
            emit_driver_status(&app, tid, label, "running", step_index, total, None);
            emit_log(&app, "cmd", &format!("▶ [{}/{}] {}", step_index, total, label), Some(tid));

            let desc = format!(
                "WinForge Drivers {}",
                chrono::Local::now().format("%Y-%m-%d %H:%M")
            );
            let script = format!(
                r#"
$ErrorActionPreference = 'Stop'
Enable-ComputerRestore -Drive 'C:\' -ErrorAction SilentlyContinue
$srKey = 'HKLM:\Software\Microsoft\Windows NT\CurrentVersion\SystemRestore'
$prev = (Get-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -ErrorAction SilentlyContinue).SystemRestorePointCreationFrequency
Set-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -Value 0 -Type DWord -Force
try {{
    Checkpoint-Computer -Description '{desc}' -RestorePointType 'MODIFY_SETTINGS'
    Write-Output 'Ponto de restauração criado com sucesso.'
}} finally {{
    if ($null -ne $prev) {{
        Set-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -Value $prev -Type DWord -Force
    }} else {{
        Remove-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -ErrorAction SilentlyContinue
    }}
}}
"#
            );
            let app_l = app.clone();
            match run_ps_streaming(&script, &cancel_flag, move |is_err, line| {
                emit_log(&app_l, if is_err { "warn" } else { "info" }, &line, Some(tid));
            }) {
                Ok((_, true)) => {
                    cancelled = true;
                    emit_driver_status(&app, tid, label, "cancelled", step_index, total, Some("Cancelado"));
                }
                Ok((0, false)) => {
                    succeeded += 1;
                    emit_driver_status(&app, tid, label, "done", step_index, total, None);
                    emit_log(&app, "ok", "✓ Ponto de restauração criado.", Some(tid));
                }
                Ok((code, false)) => {
                    failed += 1;
                    emit_driver_status(
                        &app,
                        tid,
                        label,
                        "error",
                        step_index,
                        total,
                        Some(&format!("Código {}", code)),
                    );
                    emit_log(
                        &app,
                        "warn",
                        "Não foi possível criar ponto de restauração. Continuando atualização de drivers...",
                        Some(tid),
                    );
                }
                Err(e) => {
                    failed += 1;
                    emit_driver_status(&app, tid, label, "error", step_index, total, Some(&e));
                    emit_log(&app, "error", &e, Some(tid));
                }
            }
        }

        if !cancelled && !cancel_flag.load(Ordering::Relaxed) {
            step_index += 1;
            let tid = "__drivers_update__";
            let label = match request.update_ids.as_ref() {
                Some(ids) if !ids.is_empty() => format!("Atualizar {} driver(s) selecionado(s)", ids.len()),
                _ => "Pesquisar e atualizar todos os drivers".to_string(),
            };
            emit_driver_status(&app, tid, &label, "running", step_index, total, None);
            emit_log(&app, "cmd", &format!("▶ [{}/{}] {}", step_index, total, label), Some(tid));

            let script = build_install_drivers_script(request.update_ids.as_deref());
            let app_l = app.clone();
            match run_ps_streaming(&script, &cancel_flag, move |is_err, line| {
                let level = if is_err {
                    "warn"
                } else if line.starts_with('✓') {
                    "ok"
                } else if line.starts_with('✗') {
                    "error"
                } else if line.starts_with("⚠") || line.starts_with("REBOOT_REQUIRED") {
                    "warn"
                } else {
                    "info"
                };
                emit_log(&app_l, level, &line, Some(tid));
            }) {
                Ok((_, true)) => {
                    cancelled = true;
                    emit_driver_status(&app, tid, &label, "cancelled", step_index, total, Some("Cancelado"));
                    emit_log(&app, "warn", "Atualização de drivers cancelada.", Some(tid));
                }
                Ok((0, false)) => {
                    succeeded += 1;
                    emit_driver_status(&app, tid, &label, "done", step_index, total, None);
                    emit_log(&app, "ok", "✓ Atualização de drivers finalizada.", Some(tid));
                }
                Ok((code, false)) => {
                    failed += 1;
                    let msg = if code == 5 {
                        "Requer Administrador".to_string()
                    } else {
                        format!("Código {}", code)
                    };
                    emit_driver_status(&app, tid, &label, "error", step_index, total, Some(&msg));
                    emit_log(
                        &app,
                        "error",
                        &format!("✗ Atualização de drivers finalizada com falhas ({}).", msg),
                        Some(tid),
                    );
                }
                Err(e) => {
                    failed += 1;
                    emit_driver_status(&app, tid, &label, "error", step_index, total, Some(&e));
                    emit_log(&app, "error", &e, Some(tid));
                }
            }
        }

        is_running.store(false, Ordering::SeqCst);
        let _ = app.emit(
            "runner:finished",
            FinishedEvent {
                total,
                succeeded,
                failed,
                cancelled,
            },
        );
    });

    Ok(())
}
