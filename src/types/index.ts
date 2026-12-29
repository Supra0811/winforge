export type TweakCategory = "appearance" | "privacy" | "performance";
export type RiskLevel = "safe" | "recommended" | "advanced";

export type AppCategory =
  | "utilities"
  | "browsers"
  | "communication"
  | "media"
  | "gaming"
  | "dev3d"
  | "runtimes";

export type BloatCategory =
  | "ai_bing"
  | "games_entertainment"
  | "productivity"
  | "communication"
  | "system_optional";

export type NavTab =
  | "overview"
  | "appearance"
  | "privacy"
  | "performance"
  | "debloat"
  | "apps"
  | "profiles"
  | "console";

export interface TweakItem {
  id: string;
  name: string;
  description: string;
  category: TweakCategory;
  subcategory: string;
  risk: RiskLevel;
  requiresAdmin: boolean;
  needsExplorerRestart?: boolean;
  needsReboot?: boolean;
  applyScript: string;
  revertScript: string;
  checkScript: string;
  highlight?: boolean;
}

export interface BloatwareItem {
  id: string;
  name: string;
  description: string;
  category: BloatCategory;
  risk: RiskLevel;
  patterns: string[];
  checkType?: "onedrive";
  removeScript: string;
  warning?: string;
}

export interface AppItem {
  id: string;
  name: string;
  description: string;
  category: AppCategory;
  popular?: boolean;
  custom?: boolean;
}

export interface PresetProfile {
  id: string;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  tweaks: string[];
  bloatware: string[];
  apps: string[];
  isBuiltin?: boolean;
  createdAt?: string;
}

export interface SavedProfile {
  id: string;
  name: string;
  description: string;
  created_at: string;
  tweaks: string[];
  bloatware: string[];
  apps: string[];
}

export interface SystemInfo {
  os_name: string;
  os_version: string;
  os_build: string;
  computer_name: string;
  user_name: string;
  cpu_name: string;
  ram_total_gb: number;
  ram_free_gb: number;
  gpu_name: string;
  disk_c_free_gb: number;
  disk_c_total_gb: number;
  power_plan: string;
  is_admin: boolean;
  winget_available: boolean;
  winget_version: string;
}

export interface ExecutionTask {
  id: string;
  label: string;
  kind: "tweak_apply" | "tweak_revert" | "debloat_remove" | "app_install" | "app_uninstall";
  script?: string;
  winget_id?: string;
  requires_admin?: boolean;
}

export interface ExecutionRequest {
  tasks: ExecutionTask[];
  create_restore_point: boolean;
  restart_explorer: boolean;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  level: "info" | "ok" | "warn" | "error" | "cmd";
  message: string;
  task_id?: string | null;
}

export interface TaskStatusEvent {
  task_id: string;
  label: string;
  status: "pending" | "running" | "done" | "error" | "cancelled";
  index: number;
  total: number;
  message?: string | null;
}

export interface FinishedEvent {
  total: number;
  succeeded: number;
  failed: number;
  cancelled: boolean;
}

export interface MaintenanceAction {
  id: string;
  name: string;
  description: string;
  requiresAdmin: boolean;
}
