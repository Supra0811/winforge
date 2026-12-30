pub const WINGET_PREPARE_SCRIPT: &str = r#"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
function Log([string]$m) { [Console]::Out.WriteLine($m) }
function Get-WingetPath {
    $p = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\winget.exe'
    if (Test-Path $p) { return $p }
    $c = Get-Command winget.exe -ErrorAction SilentlyContinue
    if ($c) { return $c.Source }
    return $null
}
function Test-Winget {
    $exe = Get-WingetPath
    if (-not $exe) { Log 'Winget não encontrado neste Windows.'; return $false }
    try {
        $log = Join-Path $env:TEMP ('wf_wgv_' + [guid]::NewGuid().ToString('N') + '.log')
        $p = Start-Process -FilePath $exe -ArgumentList '--version' -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput $log
        $v = (Get-Content $log -ErrorAction SilentlyContinue | Out-String).Trim()
        Remove-Item $log -Force -ErrorAction SilentlyContinue
        if ($p.ExitCode -ne 0) { Log "Winget travou ao iniciar (código $($p.ExitCode))."; return $false }
        if ($v -match 'v(\d+)\.(\d+)') {
            if ([int]$Matches[1] -gt 1 -or [int]$Matches[2] -ge 6) { Log "Winget OK: $v"; return $true }
        }
        Log "Winget desatualizado: $v"; return $false
    } catch { Log "Erro ao testar o Winget: $($_.Exception.Message)"; return $false }
}
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (Test-Winget) { exit 0 }

Log 'Etapa 1/3: re-registrando o Instalador de Aplicativo...'
Add-AppxPackage -RegisterByFamilyName -MainPackage Microsoft.DesktopAppInstaller_8wekyb3d8bbwe -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3
if (Test-Winget) { exit 0 }

Log 'Etapa 2/3: reparo oficial via módulo Microsoft.WinGet.Client (PowerShell Gallery)...'
try {
    Install-PackageProvider -Name NuGet -MinimumVersion 2.8.5.201 -Force -Scope CurrentUser -ErrorAction Stop | Out-Null
    Set-PSRepository -Name PSGallery -InstallationPolicy Trusted -ErrorAction SilentlyContinue
    Install-Module -Name Microsoft.WinGet.Client -Force -Scope CurrentUser -AllowClobber -Repository PSGallery -ErrorAction Stop
    Import-Module Microsoft.WinGet.Client -Force -ErrorAction Stop
    if ($isAdmin) { Repair-WinGetPackageManager -Force -Latest -AllUsers -ErrorAction Stop }
    else { Repair-WinGetPackageManager -Force -Latest -ErrorAction Stop }
} catch { Log "Etapa 2 falhou: $($_.Exception.Message)" }
Start-Sleep -Seconds 3
if (Test-Winget) { exit 0 }

Log 'Etapa 3/3: baixando o Instalador de Aplicativo e as dependências do GitHub oficial (microsoft/winget-cli)...'
try {
    $base = 'https://github.com/microsoft/winget-cli/releases/latest/download'
    $tmp = Join-Path $env:TEMP 'winforge_winget'
    New-Item -ItemType Directory -Force -Path $tmp | Out-Null
    Invoke-WebRequest -Uri "$base/DesktopAppInstaller_Dependencies.zip" -OutFile "$tmp\deps.zip" -UseBasicParsing -ErrorAction Stop
    Expand-Archive -Path "$tmp\deps.zip" -DestinationPath "$tmp\deps" -Force
    Get-ChildItem "$tmp\deps" -Recurse -Filter *.appx | Where-Object { $_.FullName -match '\\x64\\' } | ForEach-Object {
        Log "Instalando dependência: $($_.Name)"
        Add-AppxPackage -Path $_.FullName -ErrorAction SilentlyContinue
    }
    Invoke-WebRequest -Uri "$base/Microsoft.DesktopAppInstaller_8wekyb3d8bbwe.msixbundle" -OutFile "$tmp\AppInstaller.msixbundle" -UseBasicParsing -ErrorAction Stop
    Add-AppxPackage -Path "$tmp\AppInstaller.msixbundle" -ForceApplicationShutdown -ErrorAction Stop
    Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
} catch { Log "Etapa 3 falhou: $($_.Exception.Message)" }
Start-Sleep -Seconds 3
if (Test-Winget) { exit 0 }

Log 'Não foi possível preparar o Winget. Verifique a internet ou abra a Microsoft Store e atualize o "Instalador de Aplicativo", depois tente novamente.'
exit 1
"#;

pub fn winget_install_script(id: &str) -> String {
    let winget_id = id.replace('\'', "''");
    format!(
        r#"
$wg = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\winget.exe'
if (-not (Test-Path $wg)) {{ $wg = 'winget.exe' }}
$logOut = Join-Path $env:TEMP ("winforge_wg_" + [guid]::NewGuid().ToString('N') + ".log")
$wgArgs = @('install', '--id', '{winget_id}', '-e', '--silent', '--accept-package-agreements', '--accept-source-agreements', '--source', 'winget')
$p = Start-Process -FilePath $wg -ArgumentList $wgArgs -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput $logOut
if (Test-Path $logOut) {{
    Get-Content $logOut -ErrorAction SilentlyContinue | Where-Object {{ $_.Trim() -ne '' }} | ForEach-Object {{ Write-Output $_ }}
    Remove-Item $logOut -Force -ErrorAction SilentlyContinue
}}
exit $p.ExitCode
"#
    )
}

pub fn winget_uninstall_script(id: &str) -> String {
    let winget_id = id.replace('\'', "''");
    format!(
        r#"
$wg = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\winget.exe'
if (-not (Test-Path $wg)) {{ $wg = 'winget.exe' }}
$logOut = Join-Path $env:TEMP ("winforge_wg_" + [guid]::NewGuid().ToString('N') + ".log")
$wgArgs = @('uninstall', '--id', '{winget_id}', '-e', '--silent', '--accept-source-agreements')
$p = Start-Process -FilePath $wg -ArgumentList $wgArgs -WindowStyle Hidden -Wait -PassThru -RedirectStandardOutput $logOut
if (Test-Path $logOut) {{
    Get-Content $logOut -ErrorAction SilentlyContinue | Where-Object {{ $_.Trim() -ne '' }} | ForEach-Object {{ Write-Output $_ }}
    Remove-Item $logOut -Force -ErrorAction SilentlyContinue
}}
exit $p.ExitCode
"#
    )
}
