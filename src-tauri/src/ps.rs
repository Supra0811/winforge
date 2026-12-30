use base64::{engine::general_purpose::STANDARD, Engine as _};
use std::fs;
use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::thread;
use std::time::Duration;

static TEMP_SCRIPT_SEQ: AtomicU64 = AtomicU64::new(1);

fn wrap_ps_script(script: &str) -> String {
    format!(
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n\
         $OutputEncoding = [System.Text.Encoding]::UTF8\n\
         $ProgressPreference = 'SilentlyContinue'\n\
         $ErrorActionPreference = 'Continue'\n\
         {}\n",
        script
    )
}

fn write_temp_ps1(script: &str) -> Result<PathBuf, String> {
    let seq = TEMP_SCRIPT_SEQ.fetch_add(1, Ordering::Relaxed);
    let pid = std::process::id();
    let path = std::env::temp_dir().join(format!("winforge_{}_{}.ps1", pid, seq));
    let wrapped = wrap_ps_script(script);
    let mut bytes = Vec::with_capacity(wrapped.len() + 3);
    bytes.extend_from_slice(&[0xEF, 0xBB, 0xBF]);
    bytes.extend_from_slice(wrapped.as_bytes());
    fs::write(&path, bytes).map_err(|e| format!("Falha ao criar script temporário: {}", e))?;
    Ok(path)
}

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
pub const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub struct CommandResult {
    pub success: bool,
    #[allow(dead_code)]
    pub exit_code: i32,
    pub stdout: String,
    pub stderr: String,
}

#[allow(dead_code)]
pub fn encode_ps_utf16le(script: &str) -> String {
    let wrapped = format!(
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n\
         $OutputEncoding = [System.Text.Encoding]::UTF8\n\
         $ProgressPreference = 'SilentlyContinue'\n\
         $ErrorActionPreference = 'Continue'\n\
         {}\n",
        script
    );
    let mut bytes = Vec::with_capacity(wrapped.len() * 2);
    for unit in wrapped.encode_utf16() {
        bytes.extend_from_slice(&unit.to_le_bytes());
    }
    STANDARD.encode(bytes)
}

pub fn run_ps_capture(script: &str) -> Result<CommandResult, String> {
    let temp_path = write_temp_ps1(script)?;
    let mut cmd = Command::new("powershell.exe");
    cmd.args([
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        &temp_path.to_string_lossy(),
    ]);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd.output();
    let _ = fs::remove_file(&temp_path);
    let output = output.map_err(|e| format!("Falha ao iniciar PowerShell: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();
    let exit_code = output.status.code().unwrap_or(-1);

    Ok(CommandResult {
        success: output.status.success(),
        exit_code,
        stdout,
        stderr,
    })
}

pub fn run_cmd_capture(program: &str, args: &[&str]) -> Result<CommandResult, String> {
    let mut cmd = Command::new(program);
    cmd.args(args);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd
        .output()
        .map_err(|e| format!("Falha ao iniciar {}: {}", program, e))?;

    Ok(CommandResult {
        success: output.status.success(),
        exit_code: output.status.code().unwrap_or(-1),
        stdout: String::from_utf8_lossy(&output.stdout).to_string(),
        stderr: String::from_utf8_lossy(&output.stderr).to_string(),
    })
}

fn should_skip_progress_line(line: &str) -> bool {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return true;
    }
    // Filter winget spinner lines like "-", "\", "|", "/"
    if matches!(trimmed, "-" | "\\" | "|" | "/") {
        return true;
    }
    // Filter pure block progress bars with no useful text
    let has_alnum = trimmed.chars().any(|c| c.is_alphanumeric());
    !has_alnum
}

pub fn run_streaming<F>(
    program: &str,
    args: &[String],
    cancel_flag: &Arc<AtomicBool>,
    mut on_line: F,
) -> Result<(i32, bool), String>
where
    F: FnMut(bool, String) + Send + 'static,
{
    let mut cmd = Command::new(program);
    cmd.args(args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Falha ao executar {}: {}", program, e))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let (tx, rx) = std::sync::mpsc::channel::<(bool, String)>();

    let t_out = stdout.map(|out| {
        let tx = tx.clone();
        thread::spawn(move || {
            let reader = BufReader::new(out);
            for line in reader.lines().map_while(Result::ok) {
                // Winget uses \r for progress updates inside a single line
                for part in line.split('\r') {
                    let clean = part.trim();
                    if !should_skip_progress_line(clean) {
                        let _ = tx.send((false, clean.to_string()));
                    }
                }
            }
        })
    });

    let t_err = stderr.map(|err| {
        let tx = tx.clone();
        thread::spawn(move || {
            let reader = BufReader::new(err);
            for line in reader.lines().map_while(Result::ok) {
                let clean = line.trim();
                if !should_skip_progress_line(clean) {
                    let _ = tx.send((true, clean.to_string()));
                }
            }
        })
    });

    drop(tx);

    let mut cancelled = false;
    let exit_code: i32;

    loop {
        while let Ok((is_err, line)) = rx.try_recv() {
            on_line(is_err, line);
        }

        if cancel_flag.load(Ordering::Relaxed) && !cancelled {
            cancelled = true;
            let _ = child.kill();
        }

        match child.try_wait() {
            Ok(Some(status)) => {
                exit_code = status.code().unwrap_or(-1);
                break;
            }
            Ok(None) => {
                thread::sleep(Duration::from_millis(60));
            }
            Err(e) => {
                exit_code = -1;
                on_line(true, format!("Erro aguardando processo: {}", e));
                break;
            }
        }
    }

    if let Some(h) = t_out {
        let _ = h.join();
    }
    if let Some(h) = t_err {
        let _ = h.join();
    }

    while let Ok((is_err, line)) = rx.try_recv() {
        on_line(is_err, line);
    }

    Ok((exit_code, cancelled))
}

pub fn run_ps_streaming<F>(
    script: &str,
    cancel_flag: &Arc<AtomicBool>,
    on_line: F,
) -> Result<(i32, bool), String>
where
    F: FnMut(bool, String) + Send + 'static,
{
    let temp_path = write_temp_ps1(script)?;
    let args = vec![
        "-NoProfile".to_string(),
        "-NonInteractive".to_string(),
        "-ExecutionPolicy".to_string(),
        "Bypass".to_string(),
        "-File".to_string(),
        temp_path.to_string_lossy().to_string(),
    ];
    let res = run_streaming("powershell.exe", &args, cancel_flag, on_line);
    let _ = fs::remove_file(&temp_path);
    res
}

pub fn clean_ps_json(raw: &str) -> &str {
    let trimmed = raw.trim();
    let trimmed = trimmed.strip_prefix('\u{feff}').unwrap_or(trimmed);
    if let (Some(start), Some(end)) = (trimmed.find('{'), trimmed.rfind('}')) {
        if start <= end {
            return &trimmed[start..=end];
        }
    }
    if let (Some(start), Some(end)) = (trimmed.find('['), trimmed.rfind(']')) {
        if start <= end {
            return &trimmed[start..=end];
        }
    }
    trimmed
}
