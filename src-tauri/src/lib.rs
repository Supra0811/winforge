mod drivers;
mod profiles;
mod ps;
mod runner;
mod scanner;
mod system;
mod winget;

use runner::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            system::get_system_info,
            system::relaunch_as_admin,
            system::create_restore_point,
            system::restart_explorer,
            system::run_maintenance_action,
            scanner::scan_tweak_states,
            scanner::scan_installed_bloatware,
            scanner::scan_installed_apps,
            drivers::scan_hardware_drivers,
            drivers::scan_driver_updates,
            drivers::install_driver_updates,
            runner::execute_queue,
            runner::cancel_execution,
            profiles::list_profiles,
            profiles::save_profile,
            profiles::delete_profile,
            profiles::export_ps1_script,
        ])
        .run(tauri::generate_context!())
        .expect("Erro ao executar o WinForge");
}
