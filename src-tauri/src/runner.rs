use crate::ps::{run_ps_capture, run_ps_streaming};
use crate::winget::{winget_install_script, winget_uninstall_script, WINGET_PREPARE_SCRIPT};
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter};

#[derive(Default)]
pub struct AppState {
    pub cancel_flag: Arc<AtomicBool>,
    pub is_running: Arc<AtomicBool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionTask {
    pub id: String,
    pub label: String,
    pub kind: String,
    pub script: Option<String>,
    pub winget_id: Option<String>,
    pub requires_admin: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExecutionRequest {
    pub tasks: Vec<ExecutionTask>,
    pub create_restore_point: bool,
    pub restart_explorer: bool,
}

#[derive(Debug, Clone, Serialize)]
pub struct LogEvent {
    pub timestamp: String,
    pub level: String,
    pub message: String,
    pub task_id: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct TaskStatusEvent {
    pub task_id: String,
    pub label: String,
    pub status: String,
    pub index: usize,
    pub total: usize,
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct FinishedEvent {
    pub total: usize,
    pub succeeded: usize,
    pub failed: usize,
    pub cancelled: bool,
}

pub fn emit_log(app: &AppHandle, level: &str, message: &str, task_id: Option<&str>) {
    let payload = LogEvent {
        timestamp: chrono::Local::now().format("%H:%M:%S").to_string(),
        level: level.to_string(),
        message: message.to_string(),
        task_id: task_id.map(|s| s.to_string()),
    };
    let _ = app.emit("runner:log", payload);
}

fn emit_status(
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
pub fn cancel_execution(state: tauri::State<'_, AppState>) -> Result<(), String> {
    state.cancel_flag.store(true, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub async fn execute_queue(
    app: AppHandle,
    state: tauri::State<'_, AppState>,
    request: ExecutionRequest,
) -> Result<(), String> {
    if request.tasks.is_empty() {
        return Err("Nenhuma tarefa selecionada para execução.".to_string());
    }
    if state.is_running.swap(true, Ordering::SeqCst) {
        return Err("Já existe uma fila em execução.".to_string());
    }
    state.cancel_flag.store(false, Ordering::SeqCst);

    let cancel_flag = state.cancel_flag.clone();
    let is_running = state.is_running.clone();

    tauri::async_runtime::spawn_blocking(move || {
        let needs_winget = request
            .tasks
            .iter()
            .any(|t| t.kind == "app_install" || t.kind == "app_uninstall");
        let total = request.tasks.len()
            + usize::from(request.create_restore_point)
            + usize::from(needs_winget)
            + usize::from(request.restart_explorer);

        let _ = app.emit("runner:start", total);
        emit_log(
            &app,
            "info",
            &format!("Iniciando fila com {} etapa(s)...", total),
            None,
        );

        let mut step_index = 0usize;
        let mut succeeded = 0usize;
        let mut failed = 0usize;
        let mut cancelled = false;

        if request.create_restore_point {
            step_index += 1;
            let tid = "__restore_point__";
            let label = "Criar Ponto de Restauração";
            emit_status(&app, tid, label, "running", step_index, total, None);
            emit_log(&app, "cmd", &format!("▶ [{}/{}] {}", step_index, total, label), Some(tid));

            let desc = format!(
                "WinForge {}",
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
                    emit_status(&app, tid, label, "cancelled", step_index, total, Some("Cancelado"));
                }
                Ok((0, false)) => {
                    succeeded += 1;
                    emit_status(&app, tid, label, "done", step_index, total, None);
                    emit_log(&app, "ok", "✓ Ponto de restauração criado.", Some(tid));
                }
                Ok((code, false)) => {
                    failed += 1;
                    emit_status(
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
                        "Não foi possível criar o ponto de restauração (verifique Admin / Proteção do Sistema). Continuando...",
                        Some(tid),
                    );
                }
                Err(e) => {
                    failed += 1;
                    emit_status(&app, tid, label, "error", step_index, total, Some(&e));
                    emit_log(&app, "error", &e, Some(tid));
                }
            }
        }

        let mut winget_ready = true;
        if needs_winget && !cancelled && !cancel_flag.load(Ordering::Relaxed) {
            step_index += 1;
            let tid = "__winget_prepare__";
            let label = "Preparar Winget (Instalador de Aplicativo)";
            emit_status(&app, tid, label, "running", step_index, total, None);
            emit_log(
                &app,
                "cmd",
                &format!("▶ [{}/{}] {}", step_index, total, label),
                Some(tid),
            );
            let app_l = app.clone();
            match run_ps_streaming(WINGET_PREPARE_SCRIPT, &cancel_flag, move |is_err, line| {
                emit_log(
                    &app_l,
                    if is_err { "warn" } else { "info" },
                    &line,
                    Some(tid),
                );
            }) {
                Ok((_, true)) => {
                    cancelled = true;
                    winget_ready = false;
                    emit_status(
                        &app,
                        tid,
                        label,
                        "cancelled",
                        step_index,
                        total,
                        Some("Cancelado"),
                    );
                }
                Ok((0, false)) => {
                    succeeded += 1;
                    emit_status(&app, tid, label, "done", step_index, total, None);
                    emit_log(&app, "ok", "✓ Winget pronto para uso.", Some(tid));
                }
                Ok((code, false)) => {
                    failed += 1;
                    winget_ready = false;
                    emit_status(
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
                        "error",
                        "✗ Não foi possível preparar o Winget. As instalações de apps serão puladas.",
                        Some(tid),
                    );
                }
                Err(e) => {
                    failed += 1;
                    winget_ready = false;
                    emit_status(&app, tid, label, "error", step_index, total, Some(&e));
                    emit_log(&app, "error", &e, Some(tid));
                }
            }
        }

        for task in &request.tasks {
            if cancelled || cancel_flag.load(Ordering::Relaxed) {
                cancelled = true;
                break;
            }

            step_index += 1;
            if (task.kind == "app_install" || task.kind == "app_uninstall") && !winget_ready {
                failed += 1;
                emit_status(
                    &app,
                    &task.id,
                    &task.label,
                    "error",
                    step_index,
                    total,
                    Some("Winget indisponível"),
                );
                emit_log(
                    &app,
                    "error",
                    &format!("✗ Pulado {}: Winget indisponível.", task.label),
                    Some(&task.id),
                );
                continue;
            }

            emit_status(&app, &task.id, &task.label, "running", step_index, total, None);
            emit_log(
                &app,
                "cmd",
                &format!("▶ [{}/{}] {}", step_index, total, task.label),
                Some(&task.id),
            );

            let run_result = if task.kind == "app_install" {
                let winget_id = task.winget_id.clone().unwrap_or_default();
                let script = winget_install_script(&winget_id);
                let app_l = app.clone();
                let tid = task.id.clone();
                run_ps_streaming(&script, &cancel_flag, move |is_err, line| {
                    emit_log(&app_l, if is_err { "warn" } else { "info" }, &line, Some(&tid));
                })
            } else if task.kind == "app_uninstall" {
                let winget_id = task.winget_id.clone().unwrap_or_default();
                let script = winget_uninstall_script(&winget_id);
                let app_l = app.clone();
                let tid = task.id.clone();
                run_ps_streaming(&script, &cancel_flag, move |is_err, line| {
                    emit_log(&app_l, if is_err { "warn" } else { "info" }, &line, Some(&tid));
                })
            } else {
                let script = task.script.clone().unwrap_or_default();
                let app_l = app.clone();
                let tid = task.id.clone();
                run_ps_streaming(&script, &cancel_flag, move |is_err, line| {
                    emit_log(&app_l, if is_err { "warn" } else { "info" }, &line, Some(&tid));
                })
            };

            match run_result {
                Ok((_, true)) => {
                    cancelled = true;
                    emit_status(&app, &task.id, &task.label, "cancelled", step_index, total, Some("Cancelado"));
                    emit_log(&app, "warn", "Execução cancelada pelo usuário.", Some(&task.id));
                }
                Ok((0, false)) => {
                    succeeded += 1;
                    emit_status(&app, &task.id, &task.label, "done", step_index, total, None);
                    emit_log(&app, "ok", &format!("✓ Concluído: {}", task.label), Some(&task.id));
                }
                // Winget "already installed / no applicable update found" codes
                Ok((code, false))
                    if task.kind == "app_install"
                        && (code == -1978335189 || code == -1978335135 || code == -1978335152) =>
                {
                    succeeded += 1;
                    emit_status(
                        &app,
                        &task.id,
                        &task.label,
                        "done",
                        step_index,
                        total,
                        Some("Já instalado"),
                    );
                    emit_log(
                        &app,
                        "ok",
                        &format!("✓ {} já está instalado e atualizado.", task.label),
                        Some(&task.id),
                    );
                }
                Ok((code, false)) => {
                    failed += 1;
                    let msg = if code == -1073741819 {
                        "Winget travou (0xC0000005). Use 'Reparar Winget' na Visão Geral."
                            .to_string()
                    } else {
                        format!("Saiu com código {}", code)
                    };
                    emit_status(&app, &task.id, &task.label, "error", step_index, total, Some(&msg));
                    emit_log(
                        &app,
                        "error",
                        &format!("✗ Falha em {} ({})", task.label, msg),
                        Some(&task.id),
                    );
                }
                Err(e) => {
                    failed += 1;
                    emit_status(&app, &task.id, &task.label, "error", step_index, total, Some(&e));
                    emit_log(&app, "error", &format!("✗ {}: {}", task.label, e), Some(&task.id));
                }
            }
        }

        if request.restart_explorer && !cancelled {
            step_index += 1;
            let tid = "__restart_explorer__";
            let label = "Reiniciar Windows Explorer";
            emit_status(&app, tid, label, "running", step_index, total, None);
            emit_log(&app, "cmd", &format!("▶ [{}/{}] {}", step_index, total, label), Some(tid));
            let res = run_ps_capture(
                "Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 600; Start-Process explorer.exe",
            );
            match res {
                Ok(r) if r.success => {
                    succeeded += 1;
                    emit_status(&app, tid, label, "done", step_index, total, None);
                    emit_log(&app, "ok", "✓ Explorer reiniciado.", Some(tid));
                }
                _ => {
                    failed += 1;
                    emit_status(&app, tid, label, "error", step_index, total, Some("Falha"));
                    emit_log(&app, "warn", "Não foi possível reiniciar o Explorer.", Some(tid));
                }
            }
        }

        is_running.store(false, Ordering::SeqCst);
        let summary = if cancelled {
            format!(
                "Fila interrompida: {} concluída(s), {} falha(s).",
                succeeded, failed
            )
        } else {
            format!(
                "Fila finalizada: {} concluída(s), {} falha(s) de {} etapa(s).",
                succeeded, failed, total
            )
        };
        emit_log(
            &app,
            if failed > 0 || cancelled { "warn" } else { "ok" },
            &summary,
            None,
        );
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
