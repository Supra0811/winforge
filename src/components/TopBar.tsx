import { RefreshCw, Search, ShieldAlert, ShieldCheck, X } from "lucide-react";
import type { NavTab, SystemInfo } from "../types";

interface TopBarProps {
  activeTab: NavTab;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  systemInfo: SystemInfo | null;
  scanning: boolean;
  onRescan: () => void;
  onElevate: () => void;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  overview: {
    title: "Visão geral do sistema",
    subtitle: "Diagnóstico em tempo real e perfis automáticos de configuração",
  },
  appearance: {
    title: "Aparência e Explorador",
    subtitle: "Fundo preto sólido, tema escuro, barra de tarefas limpa e produtividade",
  },
  privacy: {
    title: "Privacidade, telemetria e IA",
    subtitle: "Desative rastreamento, Copilot, Recall, Bing e sugestões automáticas",
  },
  performance: {
    title: "Desempenho, jogos e sistema",
    subtitle: "Energia, latência, GameDVR, HAGS, mouse, rede e serviços do Windows",
  },
  debloat: {
    title: "Debloat de pacotes AppX",
    subtitle: "Remova aplicativos pré-instalados e pacotes provisionados do sistema",
  },
  apps: {
    title: "Instalador de aplicativos",
    subtitle: "Instalação silenciosa em lote via Winget com pacotes verificados",
  },
  drivers: {
    title: "Atualizador automático de drivers",
    subtitle: "Pesquisa e instala todos os drivers disponíveis online pelo Windows Update",
  },
  profiles: {
    title: "Perfis salvos e script PowerShell",
    subtitle: "Salve suas combinações favoritas ou exporte um arquivo .ps1 autônomo",
  },
  console: {
    title: "Console de execução",
    subtitle: "Saída ao vivo do PowerShell, Winget e ações de manutenção",
  },
};

export function TopBar({
  activeTab,
  searchQuery,
  onSearchChange,
  systemInfo,
  scanning,
  onRescan,
  onElevate,
}: TopBarProps) {
  const meta = TAB_TITLES[activeTab];
  const showSearch = ["appearance", "privacy", "performance", "debloat", "apps", "drivers"].includes(
    activeTab
  );

  return (
    <header className="flex h-[68px] shrink-0 items-center justify-between gap-4 border-b border-[#262B38] bg-[#0E1014] px-6">
      <div className="min-w-0">
        <h1 className="truncate text-[18px] font-semibold tracking-tight text-[#EEF1F6]">
          {meta.title}
        </h1>
        <p className="truncate text-[12px] text-[#8F98AD]">{meta.subtitle}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {showSearch && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E778B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filtrar itens..."
              className="h-8 w-[220px] rounded-md border border-[#262B38] bg-[#151820] pl-8 pr-7 text-[12.5px] text-[#EEF1F6] placeholder-[#6E778B] transition-colors focus:border-[#3B82F6] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6E778B] hover:text-[#EEF1F6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onRescan}
          disabled={scanning}
          className="flex h-8 items-center gap-1.5 rounded-md border border-[#262B38] bg-[#151820] px-3 text-[12px] font-medium text-[#CBD2E0] transition-colors hover:border-[#3B445B] hover:bg-[#1C202B] disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${scanning ? "animate-spin text-[#3B82F6]" : ""}`} />
          <span>{scanning ? "Escaneando..." : "Reescanear"}</span>
        </button>

        {systemInfo?.is_admin ? (
          <div className="flex h-8 items-center gap-1.5 rounded-md border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 text-[12px] font-medium text-[#86EFAC]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onElevate}
            className="flex h-8 items-center gap-1.5 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-2.5 text-[12px] font-medium text-[#FCD34D] transition-colors hover:bg-[#F59E0B]/20"
            title="Reabrir o WinForge como Administrador para aplicar ajustes de sistema e serviços"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Elevar p/ Admin</span>
          </button>
        )}
      </div>
    </header>
  );
}
