import {
  Bookmark,
  Cpu,
  Gauge,
  LayoutDashboard,
  PackagePlus,
  Palette,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";
import type { NavTab, SystemInfo } from "../types";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  systemInfo: SystemInfo | null;
  counts: {
    appearance: number;
    privacy: number;
    performance: number;
    debloat: number;
    apps: number;
    drivers: number;
  };
  running: boolean;
  onCreateRestorePoint: () => void;
  onRestartExplorer: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
  countKey?: keyof SidebarProps["counts"];
}> = [
  { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
  { id: "appearance", label: "Aparência e Explorer", icon: Palette, countKey: "appearance" },
  { id: "privacy", label: "Privacidade e IA", icon: ShieldCheck, countKey: "privacy" },
  { id: "performance", label: "Desempenho e Jogos", icon: Gauge, countKey: "performance" },
  { id: "debloat", label: "Debloat (AppX)", icon: Trash2, countKey: "debloat" },
  { id: "apps", label: "Instalar Apps", icon: PackagePlus, countKey: "apps" },
  { id: "drivers", label: "Drivers", icon: Cpu, countKey: "drivers" },
  { id: "profiles", label: "Perfis e Exportar", icon: Bookmark },
  { id: "console", label: "Console", icon: Terminal },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  systemInfo,
  counts,
  running,
  onCreateRestorePoint,
  onRestartExplorer,
}: SidebarProps) {
  return (
    <aside className="flex w-[248px] shrink-0 flex-col border-r border-[#262B38] bg-[#151820]">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-[#262B38] px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/12">
          <svg
            viewBox="0 0 24 24"
            className="h-4.5 w-4.5"
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 7l7 6 7-6" stroke="#60A5FA" />
            <path d="M5 12.5l7 6 7-6" />
          </svg>
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-tight text-[#EEF1F6]">WinForge</div>
          <div className="text-[11px] text-[#8F98AD]">Otimização Windows</div>
        </div>
      </div>

      {/* Compact PC summary */}
      <div className="border-b border-[#262B38] px-4 py-3">
        <div className="truncate text-[12px] font-medium text-[#EEF1F6]">
          {systemInfo ? `${systemInfo.os_name} ${systemInfo.os_version}` : "Carregando PC..."}
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-[#8F98AD] tabular-nums">
          <span>{systemInfo ? `${systemInfo.ram_total_gb} GB RAM` : "—"}</span>
          <span>
            {systemInfo ? `C: ${systemInfo.disk_c_free_gb.toFixed(0)} GB livres` : "—"}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              systemInfo?.is_admin ? "bg-[#22C55E]" : "bg-[#F59E0B]"
            }`}
          />
          <span className={systemInfo?.is_admin ? "text-[#86EFAC]" : "text-[#FCD34D]"}>
            {systemInfo?.is_admin ? "Modo Administrador" : "Usuário padrão"}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        <div className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count = item.countKey ? counts[item.countKey] : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#1C202B] text-[#EEF1F6] shadow-[inset_2px_0_0_#3B82F6]"
                    : "text-[#9AA3B5] hover:bg-[#1C202B]/60 hover:text-[#EEF1F6]"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? "text-[#3B82F6]" : "text-[#6E778B]"}`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span className="ml-2 rounded bg-[#3B82F6]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#60A5FA] tabular-nums">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick safety tools */}
      <div className="space-y-1.5 border-t border-[#262B38] p-3">
        <button
          type="button"
          disabled={running}
          onClick={onCreateRestorePoint}
          className="flex w-full items-center gap-2 rounded-md border border-[#262B38] bg-[#1C202B] px-3 py-2 text-[12px] font-medium text-[#EEF1F6] transition-colors hover:border-[#3B445B] hover:bg-[#232836] disabled:opacity-50"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
          <span>Ponto de restauração</span>
        </button>
        <button
          type="button"
          disabled={running}
          onClick={onRestartExplorer}
          className="flex w-full items-center gap-2 rounded-md border border-[#262B38] bg-transparent px-3 py-2 text-[12px] font-medium text-[#9AA3B5] transition-colors hover:border-[#3B445B] hover:bg-[#1C202B] hover:text-[#EEF1F6] disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Reiniciar Explorer</span>
        </button>
      </div>
    </aside>
  );
}
