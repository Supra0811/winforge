import { APP_MAP } from "./apps";
import { BLOAT_MAP } from "./bloatware";
import { TWEAK_MAP } from "./tweaks";
import type { PresetProfile } from "../types";

export const BUILTIN_PRESETS: PresetProfile[] = [
  {
    id: "essential_clean",
    name: "Setup Limpo & Essencial",
    tagline: "Recomendado para qualquer PC",
    description:
      "Fundo preto sólido, tema escuro, menu clássico, barra de tarefas limpa, bloqueio de telemetria/Copilot/anúncios e os utilitários essenciais.",
    badge: "Recomendado",
    isBuiltin: true,
    tweaks: [
      "solid_black_wallpaper",
      "dark_mode",
      "classic_context_menu",
      "disable_widgets",
      "hide_taskbar_search",
      "hide_task_view",
      "hide_taskbar_chat",
      "taskbar_end_task",
      "show_file_extensions",
      "explorer_open_this_pc",
      "disable_lockscreen_ads",
      "optimize_visual_effects_keep_fonts",
      "disable_telemetry",
      "disable_copilot",
      "disable_recall",
      "disable_bing_search",
      "disable_advertising_id",
      "disable_consumer_features_ads",
      "disable_feedback",
      "disable_tailored_experiences",
      "debloat_edge_telemetry",
      "enable_game_mode",
      "disable_gamedvr",
      "disable_delivery_opt_p2p",
      "disable_auto_reboot_updates",
      "disable_fast_startup",
      "enable_long_paths",
    ],
    bloatware: [
      "bloat_copilot",
      "bloat_cortana",
      "bloat_bing_news",
      "bloat_bing_weather",
      "bloat_bing_search",
      "bloat_bing_finance",
      "bloat_getstarted",
      "bloat_gethelp",
      "bloat_feedback",
      "bloat_solitaire",
      "bloat_clipchamp",
      "bloat_oem_games",
      "bloat_social_oem",
      "bloat_mixed_reality",
      "bloat_office_hub",
      "bloat_power_automate",
      "bloat_dev_home",
      "bloat_maps",
      "bloat_people",
      "bloat_family",
      "bloat_skype",
      "bloat_teams_consumer",
    ],
    apps: [
      "7zip.7zip",
      "AntibodySoftware.WizTree",
      "voidtools.Everything",
      "Microsoft.PowerToys",
      "Notepad++.Notepad++",
      "Brave.Brave",
      "VideoLAN.VLC",
      "SumatraPDF.SumatraPDF",
      "Microsoft.VCRedist.2015+.x64",
    ],
  },
  {
    id: "gamer_low_latency",
    name: "Gamer / Baixa Latência",
    tagline: "Foco em FPS e estabilidade",
    description:
      "Desempenho Máximo, HAGS, otimizações para jogos em janela, GameDVR OFF, aceleração do mouse OFF, sem Sticky Keys, sem throttling de rede e runtimes.",
    badge: "Performance",
    isBuiltin: true,
    tweaks: [
      "solid_black_wallpaper",
      "dark_mode",
      "disable_transparency",
      "optimize_visual_effects_keep_fonts",
      "disable_widgets",
      "hide_taskbar_chat",
      "disable_telemetry",
      "disable_copilot",
      "disable_bing_search",
      "disable_consumer_features_ads",
      "debloat_edge_telemetry",
      "ultimate_performance_plan",
      "disable_usb_pcie_powersave",
      "enable_game_mode",
      "disable_gamedvr",
      "enable_hags",
      "enable_windowed_game_opt",
      "disable_mouse_acceleration",
      "disable_sticky_filter_keys",
      "optimize_network_multimedia_priority",
      "disable_background_apps",
      "disable_delivery_opt_p2p",
      "disable_auto_reboot_updates",
      "disable_fast_startup",
      "safe_services_manual",
      "disable_ntfs_last_access",
    ],
    bloatware: [
      "bloat_copilot",
      "bloat_cortana",
      "bloat_bing_news",
      "bloat_bing_weather",
      "bloat_bing_search",
      "bloat_getstarted",
      "bloat_feedback",
      "bloat_solitaire",
      "bloat_clipchamp",
      "bloat_oem_games",
      "bloat_social_oem",
      "bloat_mixed_reality",
      "bloat_power_automate",
      "bloat_family",
      "bloat_skype",
      "bloat_teams_consumer",
    ],
    apps: [
      "7zip.7zip",
      "Discord.Discord",
      "Valve.Steam",
      "Guru3D.Afterburner",
      "REALiX.HWiNFO",
      "Microsoft.VCRedist.2015+.x64",
      "Microsoft.VCRedist.2015+.x86",
      "Microsoft.DirectX",
    ],
  },
  {
    id: "max_privacy",
    name: "Privacidade Máxima",
    tagline: "Zero telemetria e IA",
    description:
      "Ativa todos os bloqueios de privacidade, rastreamento, Bing, Recall, Copilot, localização, histórico de atividades, Edge e DNS Cloudflare.",
    badge: "Privacidade",
    isBuiltin: true,
    tweaks: [
      "solid_black_wallpaper",
      "dark_mode",
      "disable_lockscreen_ads",
      "disable_widgets",
      "disable_telemetry",
      "disable_copilot",
      "disable_recall",
      "disable_bing_search",
      "disable_advertising_id",
      "disable_consumer_features_ads",
      "disable_activity_history",
      "disable_feedback",
      "disable_app_launch_tracking",
      "disable_wer",
      "disable_location",
      "disable_tailored_experiences",
      "disable_remote_assistance",
      "debloat_edge_telemetry",
      "disable_clipboard_cloud_sync",
      "disable_input_personalization",
      "disable_delivery_opt_p2p",
      "set_cloudflare_dns",
    ],
    bloatware: [
      "bloat_copilot",
      "bloat_cortana",
      "bloat_bing_news",
      "bloat_bing_weather",
      "bloat_bing_search",
      "bloat_bing_finance",
      "bloat_getstarted",
      "bloat_gethelp",
      "bloat_feedback",
      "bloat_solitaire",
      "bloat_oem_games",
      "bloat_social_oem",
      "bloat_office_hub",
      "bloat_family",
      "bloat_quick_assist",
      "bloat_skype",
      "bloat_teams_consumer",
      "bloat_phone_link",
    ],
    apps: [
      "LibreWolf.LibreWolf",
      "Bitwarden.Bitwarden",
      "Cloudflare.Warp",
      "7zip.7zip",
      "SumatraPDF.SumatraPDF",
    ],
  },
  {
    id: "dev_creator",
    name: "Dev & Criador 3D",
    tagline: "Produtividade técnica",
    description:
      "Caminhos longos (>260 chars), arquivos ocultos e extensões visíveis, caminho completo na barra, Finalizar tarefa, menu clássico e stack dev/3D.",
    badge: "Produtividade",
    isBuiltin: true,
    tweaks: [
      "solid_black_wallpaper",
      "dark_mode",
      "classic_context_menu",
      "taskbar_end_task",
      "show_clock_seconds",
      "show_file_extensions",
      "show_hidden_files",
      "explorer_open_this_pc",
      "explorer_compact_mode",
      "show_full_path_titlebar",
      "disable_widgets",
      "hide_taskbar_chat",
      "disable_telemetry",
      "disable_copilot",
      "disable_recall",
      "disable_bing_search",
      "disable_consumer_features_ads",
      "debloat_edge_telemetry",
      "enable_long_paths",
      "disable_fast_startup",
      "disable_auto_reboot_updates",
      "disable_delivery_opt_p2p",
      "disable_ntfs_last_access",
    ],
    bloatware: [
      "bloat_copilot",
      "bloat_cortana",
      "bloat_bing_news",
      "bloat_bing_search",
      "bloat_getstarted",
      "bloat_feedback",
      "bloat_solitaire",
      "bloat_oem_games",
      "bloat_social_oem",
      "bloat_power_automate",
      "bloat_dev_home",
      "bloat_family",
    ],
    apps: [
      "Microsoft.VisualStudioCode",
      "Git.Git",
      "Microsoft.WindowsTerminal",
      "Python.Python.3.12",
      "OpenJS.NodeJS.LTS",
      "BlenderFoundation.Blender",
      "Gyan.FFmpeg",
      "AntibodySoftware.WizTree",
      "voidtools.Everything",
      "Microsoft.PowerToys",
      "7zip.7zip",
      "OBSProject.OBSStudio",
    ],
  },
  {
    id: "minimal_aggressive",
    name: "Minimalista Total",
    tagline: "Visual preto e zero distração",
    description:
      "Configuração ultra-enxuta: desktop preto absoluto, barra esquerda mínima sem ícones extras, sem animações, sem bloatware e sem serviços supérfluos.",
    badge: "Avançado",
    isBuiltin: true,
    tweaks: [
      "solid_black_wallpaper",
      "dark_mode",
      "disable_transparency",
      "classic_context_menu",
      "optimize_visual_effects_keep_fonts",
      "disable_lockscreen_ads",
      "taskbar_left",
      "hide_taskbar_search",
      "hide_task_view",
      "disable_widgets",
      "hide_taskbar_chat",
      "taskbar_end_task",
      "show_file_extensions",
      "show_hidden_files",
      "explorer_open_this_pc",
      "disable_recent_files",
      "explorer_compact_mode",
      "disable_snap_assist",
      "disable_telemetry",
      "disable_copilot",
      "disable_recall",
      "disable_bing_search",
      "disable_advertising_id",
      "disable_consumer_features_ads",
      "disable_activity_history",
      "disable_feedback",
      "disable_app_launch_tracking",
      "disable_wer",
      "disable_tailored_experiences",
      "debloat_edge_telemetry",
      "disable_clipboard_cloud_sync",
      "disable_input_personalization",
      "disable_background_apps",
      "disable_delivery_opt_p2p",
      "disable_auto_reboot_updates",
      "disable_fast_startup",
      "disable_hibernation",
      "disable_sysmain_ssd",
      "safe_services_manual",
      "disable_ntfs_last_access",
      "enable_long_paths",
    ],
    bloatware: [
      "bloat_copilot",
      "bloat_cortana",
      "bloat_bing_news",
      "bloat_bing_weather",
      "bloat_bing_search",
      "bloat_bing_finance",
      "bloat_getstarted",
      "bloat_gethelp",
      "bloat_feedback",
      "bloat_solitaire",
      "bloat_clipchamp",
      "bloat_zune_video",
      "bloat_zune_music",
      "bloat_oem_games",
      "bloat_social_oem",
      "bloat_mixed_reality",
      "bloat_office_hub",
      "bloat_power_automate",
      "bloat_dev_home",
      "bloat_maps",
      "bloat_people",
      "bloat_todos",
      "bloat_sticky_notes",
      "bloat_alarms",
      "bloat_sound_recorder",
      "bloat_family",
      "bloat_quick_assist",
      "bloat_skype",
      "bloat_teams_consumer",
      "bloat_outlook_new",
      "bloat_phone_link",
    ],
    apps: [
      "7zip.7zip",
      "voidtools.Everything",
      "AntibodySoftware.WizTree",
      "Notepad++.Notepad++",
      "SumatraPDF.SumatraPDF",
    ],
  },
];

export function generateStandaloneScript(opts: {
  tweakIds: string[];
  bloatIds: string[];
  appIds: string[];
  customAppMap: Record<string, string>;
  createRestorePoint: boolean;
  restartExplorer: boolean;
}): string {
  const now = new Date().toLocaleString("pt-BR");
  const lines: string[] = [
    "# ==============================================================================",
    "# WinForge — Script Autônomo de Otimização, Debloat e Instalação",
    `# Gerado em: ${now}`,
    "# Execute no PowerShell como Administrador.",
    "# ==============================================================================",
    "",
    "$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)",
    "if (-not $isAdmin) {",
    "    Write-Host 'Reexecutando como Administrador...' -ForegroundColor Yellow",
    "    Start-Process powershell.exe -Verb RunAs -ArgumentList \"-NoExit -ExecutionPolicy Bypass -File `\"$PSCommandPath`\"\"",
    "    exit",
    "}",
    "",
    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8",
    "$ErrorActionPreference = 'Continue'",
    "",
  ];

  if (opts.createRestorePoint) {
    lines.push(
      "Write-Host '>>> Criando Ponto de Restauração...' -ForegroundColor Cyan",
      "Enable-ComputerRestore -Drive 'C:\\' -ErrorAction SilentlyContinue",
      "$srKey = 'HKLM:\\Software\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore'",
      "Set-ItemProperty -Path $srKey -Name 'SystemRestorePointCreationFrequency' -Value 0 -Type DWord -Force",
      "Checkpoint-Computer -Description 'WinForge Script Backup' -RestorePointType 'MODIFY_SETTINGS' -ErrorAction SilentlyContinue",
      ""
    );
  }

  if (opts.tweakIds.length > 0) {
    lines.push("# ------------------------------------------------------------------------------");
    lines.push(`# AJUSTES DO WINDOWS (${opts.tweakIds.length})`);
    lines.push("# ------------------------------------------------------------------------------");
    for (const id of opts.tweakIds) {
      const t = TWEAK_MAP.get(id);
      if (!t) continue;
      lines.push(`Write-Host '>>> ${t.name}' -ForegroundColor Cyan`);
      lines.push(t.applyScript);
      lines.push("");
    }
  }

  if (opts.bloatIds.length > 0) {
    lines.push("# ------------------------------------------------------------------------------");
    lines.push(`# DEBLOAT (${opts.bloatIds.length})`);
    lines.push("# ------------------------------------------------------------------------------");
    for (const id of opts.bloatIds) {
      const b = BLOAT_MAP.get(id);
      if (!b) continue;
      lines.push(`Write-Host '>>> Removendo: ${b.name}' -ForegroundColor Yellow`);
      lines.push(b.removeScript);
      lines.push("");
    }
  }

  if (opts.appIds.length > 0) {
    lines.push("# ------------------------------------------------------------------------------");
    lines.push(`# INSTALAÇÃO DE APLICATIVOS VIA WINGET (${opts.appIds.length})`);
    lines.push("# ------------------------------------------------------------------------------");
    for (const id of opts.appIds) {
      const name = APP_MAP.get(id)?.name ?? opts.customAppMap[id] ?? id;
      lines.push(`Write-Host '>>> Instalando: ${name} (${id})' -ForegroundColor Green`);
      lines.push(
        `winget install --id "${id}" -e --silent --accept-package-agreements --accept-source-agreements --disable-interactivity`
      );
      lines.push("");
    }
  }

  if (opts.restartExplorer) {
    lines.push(
      "Write-Host '>>> Reiniciando Windows Explorer...' -ForegroundColor Cyan",
      "Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue",
      "Start-Sleep -Milliseconds 600",
      "Start-Process explorer.exe",
      ""
    );
  }

  lines.push("Write-Host 'Concluído! Recomenda-se reiniciar o PC se houver ajustes de sistema.' -ForegroundColor Green");
  return lines.join("\r\n");
}
