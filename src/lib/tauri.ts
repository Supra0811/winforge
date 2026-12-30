import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  DriverInstallRequest,
  DriverUpdateScanResult,
  ExecutionRequest,
  FinishedEvent,
  HardwareDriverReport,
  LogEntry,
  SavedProfile,
  SystemInfo,
  TaskStatusEvent,
} from "../types";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export interface StateCheckPayload {
  id: string;
  check_script: string;
}

export interface BloatCheckPayload {
  id: string;
  patterns: string[];
  check_type?: string;
}

export async function apiGetSystemInfo(): Promise<SystemInfo> {
  if (!isTauriRuntime()) {
    return {
      os_name: "Windows 11 Home (Preview)",
      os_version: "26H2",
      os_build: "26300",
      computer_name: "PREVIEW-PC",
      user_name: "usuario",
      cpu_name: "Modo prévia no navegador",
      ram_total_gb: 16,
      ram_free_gb: 9.4,
      gpu_name: "Abra o WinForge.exe para dados reais",
      disk_c_free_gb: 182.5,
      disk_c_total_gb: 512,
      power_plan: "Equilibrado",
      is_admin: false,
      winget_available: true,
      winget_version: "v1.10",
    };
  }
  return invoke<SystemInfo>("get_system_info");
}

export async function apiRelaunchAsAdmin(): Promise<void> {
  if (!isTauriRuntime()) {
    throw new Error("Disponível apenas no aplicativo desktop WinForge.exe.");
  }
  return invoke("relaunch_as_admin");
}

export async function apiCreateRestorePoint(description?: string): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error("Disponível apenas no aplicativo desktop WinForge.exe.");
  }
  return invoke<string>("create_restore_point", { description });
}

export async function apiRestartExplorer(): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error("Disponível apenas no aplicativo desktop WinForge.exe.");
  }
  return invoke<string>("restart_explorer");
}

export async function apiRunMaintenance(actionId: string): Promise<string> {
  if (!isTauriRuntime()) {
    throw new Error("Disponível apenas no aplicativo desktop WinForge.exe.");
  }
  return invoke<string>("run_maintenance_action", { actionId });
}

export async function apiScanTweakStates(
  checks: StateCheckPayload[]
): Promise<Record<string, boolean>> {
  if (!isTauriRuntime()) {
    return {
      dark_mode: true,
      show_file_extensions: true,
      enable_game_mode: true,
    };
  }
  return invoke<Record<string, boolean>>("scan_tweak_states", { checks });
}

export async function apiScanBloatware(
  items: BloatCheckPayload[]
): Promise<Record<string, boolean>> {
  if (!isTauriRuntime()) {
    return {
      bloat_copilot: true,
      bloat_bing_news: true,
      bloat_bing_weather: true,
      bloat_clipchamp: true,
      bloat_solitaire: true,
      bloat_onedrive: true,
    };
  }
  return invoke<Record<string, boolean>>("scan_installed_bloatware", { items });
}

export async function apiScanInstalledApps(knownIds: string[]): Promise<string[]> {
  if (!isTauriRuntime()) {
    return ["7zip.7zip", "Discord.Discord", "Valve.Steam", "Microsoft.VisualStudioCode"];
  }
  return invoke<string[]>("scan_installed_apps", { knownIds });
}

export async function apiScanHardwareDrivers(): Promise<HardwareDriverReport> {
  if (!isTauriRuntime()) {
    return {
      problem_devices: [
        {
          name: "Controlador de Rede (Exemplo)",
          device_class: "Net",
          device_id: "PCI\\VEN_8086&DEV_0000",
          error_code: 28,
          error_label: "Driver não instalado",
        },
      ],
      installed_drivers: [
        {
          device_name: "NVIDIA GeForce RTX (Preview)",
          device_class: "Display",
          manufacturer: "NVIDIA",
          driver_version: "32.0.15.6636",
          driver_date: "2025-02-10",
          inf_name: "oem12.inf",
          is_signed: true,
        },
      ],
      vendor_recommendations: [
        {
          vendor: "Intel",
          name: "Intel Driver & Support Assistant",
          winget_id: "Intel.IntelDriverAndSupportAssistant",
          reason: "Hardware Intel detectado (chipset, gráfico ou rede).",
        },
      ],
      wu_drivers_blocked_by_policy: false,
      wu_service_status: "Running",
    };
  }
  return invoke<HardwareDriverReport>("scan_hardware_drivers");
}

export async function apiScanDriverUpdates(): Promise<DriverUpdateScanResult> {
  if (!isTauriRuntime()) {
    return {
      updates: [
        {
          update_id: "preview-1",
          title: "Intel - Net - 23.100.0.4 (Preview)",
          driver_class: "Network",
          manufacturer: "Intel",
          provider: "Intel",
          driver_date: "2025-03-01",
          size_mb: 18.4,
          is_mandatory: true,
          reboot_required: false,
        },
      ],
      wu_drivers_blocked_by_policy: false,
      checked_at: "Prévia",
    };
  }
  return invoke<DriverUpdateScanResult>("scan_driver_updates");
}

export async function apiInstallDriverUpdates(request: DriverInstallRequest): Promise<void> {
  if (!isTauriRuntime()) {
    throw new Error("A atualização real de drivers só funciona no WinForge.exe.");
  }
  return invoke("install_driver_updates", { request });
}

export async function apiExecuteQueue(request: ExecutionRequest): Promise<void> {
  if (!isTauriRuntime()) {
    throw new Error("A execução real de comandos só funciona no WinForge.exe.");
  }
  return invoke("execute_queue", { request });
}

export async function apiCancelExecution(): Promise<void> {
  if (!isTauriRuntime()) return;
  return invoke("cancel_execution");
}

export async function apiListProfiles(): Promise<SavedProfile[]> {
  if (!isTauriRuntime()) return [];
  return invoke<SavedProfile[]>("list_profiles");
}

export async function apiSaveProfile(profile: SavedProfile): Promise<SavedProfile> {
  if (!isTauriRuntime()) return profile;
  return invoke<SavedProfile>("save_profile", { profile });
}

export async function apiDeleteProfile(id: string): Promise<void> {
  if (!isTauriRuntime()) return;
  return invoke("delete_profile", { id });
}

export async function apiExportPs1(filename: string, content: string): Promise<string> {
  if (!isTauriRuntime()) {
    const blob = new Blob(["\uFEFF" + content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".ps1") ? filename : `${filename}.ps1`;
    a.click();
    URL.revokeObjectURL(url);
    return a.download;
  }
  return invoke<string>("export_ps1_script", { filename, content });
}

export interface RunnerEventHandlers {
  onStart: (total: number) => void;
  onLog: (entry: Omit<LogEntry, "id">) => void;
  onTaskStatus: (ev: TaskStatusEvent) => void;
  onFinished: (ev: FinishedEvent) => void;
}

export async function subscribeRunnerEvents(
  handlers: RunnerEventHandlers
): Promise<() => void> {
  if (!isTauriRuntime()) return () => {};
  const unlisteners: UnlistenFn[] = [];
  unlisteners.push(await listen<number>("runner:start", (e) => handlers.onStart(e.payload)));
  unlisteners.push(
    await listen<Omit<LogEntry, "id">>("runner:log", (e) => handlers.onLog(e.payload))
  );
  unlisteners.push(
    await listen<TaskStatusEvent>("runner:task-status", (e) => handlers.onTaskStatus(e.payload))
  );
  unlisteners.push(
    await listen<FinishedEvent>("runner:finished", (e) => handlers.onFinished(e.payload))
  );
  return () => {
    for (const u of unlisteners) u();
  };
}
