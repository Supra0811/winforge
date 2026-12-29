use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::process::Command;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedProfile {
    pub id: String,
    pub name: String,
    pub description: String,
    pub created_at: String,
    pub tweaks: Vec<String>,
    pub bloatware: Vec<String>,
    pub apps: Vec<String>,
}

fn profiles_dir() -> Result<PathBuf, String> {
    let base = std::env::var("APPDATA")
        .map(PathBuf::from)
        .map_err(|_| "Variável APPDATA não encontrada.".to_string())?;
    let dir = base.join("WinForge").join("profiles");
    fs::create_dir_all(&dir).map_err(|e| format!("Falha ao criar pasta de perfis: {}", e))?;
    Ok(dir)
}

fn sanitize_name(raw: &str) -> String {
    raw.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect()
}

#[tauri::command]
pub fn list_profiles() -> Result<Vec<SavedProfile>, String> {
    let dir = profiles_dir()?;
    let mut profiles = Vec::new();
    let entries = fs::read_dir(&dir).map_err(|e| format!("Falha ao ler perfis: {}", e))?;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) == Some("json") {
            if let Ok(content) = fs::read_to_string(&path) {
                if let Ok(prof) = serde_json::from_str::<SavedProfile>(&content) {
                    profiles.push(prof);
                }
            }
        }
    }
    profiles.sort_by(|a, b| b.created_at.cmp(&a.created_at));
    Ok(profiles)
}

#[tauri::command]
pub fn save_profile(profile: SavedProfile) -> Result<SavedProfile, String> {
    let dir = profiles_dir()?;
    let safe_id = sanitize_name(&profile.id);
    if safe_id.is_empty() {
        return Err("Identificador de perfil inválido.".to_string());
    }
    let path = dir.join(format!("{}.json", safe_id));
    let json = serde_json::to_string_pretty(&profile)
        .map_err(|e| format!("Falha ao serializar perfil: {}", e))?;
    fs::write(&path, json).map_err(|e| format!("Falha ao salvar perfil: {}", e))?;
    Ok(profile)
}

#[tauri::command]
pub fn delete_profile(id: String) -> Result<(), String> {
    let dir = profiles_dir()?;
    let safe_id = sanitize_name(&id);
    let path = dir.join(format!("{}.json", safe_id));
    if path.exists() {
        fs::remove_file(&path).map_err(|e| format!("Falha ao excluir perfil: {}", e))?;
    }
    Ok(())
}

#[tauri::command]
pub fn export_ps1_script(filename: String, content: String) -> Result<String, String> {
    let user_profile = std::env::var("USERPROFILE")
        .map(PathBuf::from)
        .map_err(|_| "Variável USERPROFILE não encontrada.".to_string())?;
    let desktop = user_profile.join("Desktop");
    let target_dir = if desktop.is_dir() {
        desktop
    } else {
        user_profile
    };

    let clean_name = filename
        .trim()
        .chars()
        .filter(|c| !['<', '>', ':', '"', '/', '\\', '|', '?', '*'].contains(c))
        .collect::<String>();
    let final_name = if clean_name.to_lowercase().ends_with(".ps1") {
        clean_name
    } else if clean_name.is_empty() {
        "WinForge_Setup.ps1".to_string()
    } else {
        format!("{}.ps1", clean_name)
    };

    let path = target_dir.join(&final_name);
    // Write UTF-8 with BOM so Windows PowerShell 5.1 reads Portuguese characters cleanly
    let mut bytes = Vec::with_capacity(content.len() + 3);
    bytes.extend_from_slice(&[0xEF, 0xBB, 0xBF]);
    bytes.extend_from_slice(content.as_bytes());
    fs::write(&path, bytes).map_err(|e| format!("Falha ao gravar script: {}", e))?;

    let full_path = path.display().to_string();
    let mut cmd = Command::new("explorer.exe");
    cmd.arg(format!("/select,{}", full_path));
    #[cfg(target_os = "windows")]
    cmd.creation_flags(crate::ps::CREATE_NO_WINDOW);
    let _ = cmd.spawn();

    Ok(full_path)
}
