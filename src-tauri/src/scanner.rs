use crate::ps::{clean_ps_json, run_cmd_capture, run_ps_capture};
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Debug, Deserialize)]
pub struct StateCheck {
    pub id: String,
    pub check_script: String,
}

#[derive(Debug, Deserialize)]
pub struct BloatCheck {
    pub id: String,
    pub patterns: Vec<String>,
    pub check_type: Option<String>,
}

#[tauri::command]
pub async fn scan_tweak_states(checks: Vec<StateCheck>) -> Result<HashMap<String, bool>, String> {
    if checks.is_empty() {
        return Ok(HashMap::new());
    }

    tauri::async_runtime::spawn_blocking(move || {
        let mut lines = Vec::with_capacity(checks.len() + 6);
        lines.push("$res = [ordered]@{}".to_string());
        for c in &checks {
            let safe_id = c.id.replace('\'', "''");
            lines.push(format!(
                "$res['{}'] = try {{ [bool](& {{ {} }}) }} catch {{ $false }}",
                safe_id, c.check_script
            ));
        }
        lines.push("$res | ConvertTo-Json -Compress".to_string());
        let script = lines.join("\n");

        let output = run_ps_capture(&script)?;
        let json = clean_ps_json(&output.stdout);
        serde_json::from_str::<HashMap<String, bool>>(json).map_err(|e| {
            format!(
                "Falha ao interpretar estado dos ajustes: {} | saída: {}",
                e,
                output.stdout.trim()
            )
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn scan_installed_bloatware(
    items: Vec<BloatCheck>,
) -> Result<HashMap<String, bool>, String> {
    if items.is_empty() {
        return Ok(HashMap::new());
    }

    tauri::async_runtime::spawn_blocking(move || {
        let script = r#"
$names = @()
try {
    $pkgs = Get-AppxPackage -ErrorAction SilentlyContinue
    if ($pkgs) {
        $names = $pkgs | ForEach-Object { $_.Name }
    }
} catch {}
$oneDrive = (Test-Path "$env:LOCALAPPDATA\Microsoft\OneDrive\OneDrive.exe") -or (Test-Path "$env:SystemRoot\SysWOW64\OneDriveSetup.exe" -and (Test-Path "$env:LOCALAPPDATA\Microsoft\OneDrive"))
[ordered]@{
    packages = $names
    onedrive = [bool]$oneDrive
} | ConvertTo-Json -Compress
"#;
        let output = run_ps_capture(script)?;
        let json = clean_ps_json(&output.stdout);

        #[derive(Deserialize)]
        struct PkgSnapshot {
            packages: Vec<String>,
            onedrive: bool,
        }

        let snap: PkgSnapshot = serde_json::from_str(json).map_err(|e| {
            format!(
                "Falha ao ler pacotes AppX: {} | saída: {}",
                e,
                output.stdout.trim()
            )
        })?;

        let lower_pkgs: Vec<String> = snap.packages.into_iter().map(|s| s.to_lowercase()).collect();
        let mut result = HashMap::new();

        for item in items {
            if item.check_type.as_deref() == Some("onedrive") {
                result.insert(item.id, snap.onedrive);
                continue;
            }
            let found = item.patterns.iter().any(|pat| {
                let p = pat.trim().to_lowercase();
                if let Some(prefix) = p.strip_suffix('*') {
                    lower_pkgs.iter().any(|name| name.starts_with(prefix))
                } else if let Some(inner) = p.strip_prefix('*').and_then(|s| s.strip_suffix('*')) {
                    lower_pkgs.iter().any(|name| name.contains(inner))
                } else {
                    lower_pkgs.iter().any(|name| name == &p || name.contains(&p))
                }
            });
            result.insert(item.id, found);
        }

        Ok(result)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn scan_installed_apps(known_ids: Vec<String>) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let output = run_cmd_capture(
            "winget",
            &[
                "list",
                "--disable-interactivity",
                "--accept-source-agreements",
            ],
        );

        let Ok(res) = output else {
            return Ok(Vec::new());
        };

        let haystack = res.stdout.to_lowercase();
        let mut matched = Vec::new();
        for id in known_ids {
            let needle = id.trim().to_lowercase();
            if !needle.is_empty() && haystack.contains(&needle) {
                matched.push(id);
            }
        }
        Ok(matched)
    })
    .await
    .map_err(|e| e.to_string())?
}
