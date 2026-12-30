import {
  ArrowRight,
  Cpu,
  HardDrive,
  MemoryStick,
  Monitor,
  PackagePlus,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react";
import type { NavTab, PresetProfile, SystemInfo } from "../types";

interface OverviewPageProps {
  systemInfo: SystemInfo | null;
  presets: PresetProfile[];
  activeTweakCount: number;
  totalTweakCount: number;
  installedBloatCount: number;
  installedAppsCount: number;
  running: boolean;
  onLoadPreset: (preset: PresetProfile, runNow: boolean) => void;
  onRunMaintenance: (actionId: string) => void;
  onCreateRestorePoint: () => void;
  onRestartExplorer: () => void;
  onNavigate: (tab: NavTab) => void;
}

export function OverviewPage({
  systemInfo,
  presets,
  activeTweakCount,
  totalTweakCount,
  installedBloatCount,
  installedAppsCount,
  running,
  onLoadPreset,
  onRunMaintenance,
  onCreateRestorePoint,
  onRestartExplorer,
  onNavigate,
}: OverviewPageProps) {
  const ramUsedPct =
    systemInfo && systemInfo.ram_total_gb > 0
      ? Math.round(((systemInfo.ram_total_gb - systemInfo.ram_free_gb) / systemInfo.ram_total_gb) * 100)
      : 0;
  const diskUsedPct =
    systemInfo && systemInfo.disk_c_total_gb > 0
      ? Math.round(
          ((systemInfo.disk_c_total_gb - systemInfo.disk_c_free_gb) / systemInfo.disk_c_total_gb) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Live system summary strip */}
      <section className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
        <div className="grid divide-y divide-[#262B38] md:grid-cols-4 md:divide-x md:divide-y-0">
          <div className="p-4">
            <div className="flex items-center gap-2 text-[12px] text-[#8F98AD]">
              <Cpu className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Processador</span>
            </div>
            <div className="mt-1.5 truncate text-[13px] font-medium text-[#EEF1F6]" title={systemInfo?.cpu_name}>
              {systemInfo?.cpu_name ?? "Lendo hardware..."}
            </div>
            <div className="mt-1 truncate text-[11.5px] text-[#8F98AD]">
              Energia: {systemInfo?.power_plan ?? "—"}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-2 text-[12px] text-[#8F98AD]">
              <MemoryStick className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Memória RAM</span>
            </div>
            <div className="mt-1.5 text-[13px] font-medium text-[#EEF1F6] tabular-nums">
              {systemInfo
                ? `${(systemInfo.ram_total_gb - systemInfo.ram_free_gb).toFixed(1)} / ${systemInfo.ram_total_gb} GB`
                : "—"}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0E1014]">
              <div
                className="h-full rounded-full bg-[#3B82F6] transition-all"
                style={{ width: `${ramUsedPct}%` }}
              />
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-2 text-[12px] text-[#8F98AD]">
              <HardDrive className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Unidade C:</span>
            </div>
            <div className="mt-1.5 text-[13px] font-medium text-[#EEF1F6] tabular-nums">
              {systemInfo
                ? `${systemInfo.disk_c_free_gb.toFixed(1)} GB livres de ${systemInfo.disk_c_total_gb.toFixed(0)} GB`
                : "—"}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0E1014]">
              <div
                className={`h-full rounded-full transition-all ${
                  diskUsedPct > 88 ? "bg-[#EF4444]" : "bg-[#22C55E]"
                }`}
                style={{ width: `${diskUsedPct}%` }}
              />
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-2 text-[12px] text-[#8F98AD]">
              <Monitor className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Vídeo e Winget</span>
            </div>
            <div className="mt-1.5 truncate text-[13px] font-medium text-[#EEF1F6]" title={systemInfo?.gpu_name}>
              {systemInfo?.gpu_name ?? "—"}
            </div>
            <div className="mt-1 text-[11.5px] text-[#8F98AD]">
              {systemInfo?.winget_available
                ? `Winget ${systemInfo.winget_version || "disponível"}`
                : "Winget não detectado"}
            </div>
          </div>
        </div>

        <div className="grid divide-y divide-[#262B38] border-t border-[#262B38] bg-[#12151C] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <button
            type="button"
            onClick={() => onNavigate("appearance")}
            className="flex items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-[#1C202B]"
          >
            <div>
              <div className="text-[11.5px] text-[#8F98AD]">Ajustes já ativos no PC</div>
              <div className="text-[14px] font-semibold text-[#EEF1F6] tabular-nums">
                {activeTweakCount} de {totalTweakCount}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#6E778B]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("debloat")}
            className="flex items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-[#1C202B]"
          >
            <div>
              <div className="text-[11.5px] text-[#8F98AD]">Bloatware detectado</div>
              <div className="text-[14px] font-semibold text-[#EEF1F6] tabular-nums">
                {installedBloatCount} pacotes
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#6E778B]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("apps")}
            className="flex items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-[#1C202B]"
          >
            <div>
              <div className="text-[11.5px] text-[#8F98AD]">Apps do catálogo já instalados</div>
              <div className="text-[14px] font-semibold text-[#EEF1F6] tabular-nums">
                {installedAppsCount} apps
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#6E778B]" />
          </button>
        </div>
      </section>

      {/* Automated one-click presets */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#EEF1F6]">
              Perfis automáticos (1 clique)
            </h2>
            <p className="text-[12.5px] text-[#8F98AD]">
              Carregue uma configuração completa para revisar item por item, ou aplique direto com ponto de restauração.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("profiles")}
            className="text-[12px] font-medium text-[#60A5FA] hover:text-[#93C5FD]"
          >
            Gerenciar perfis salvos
          </button>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="flex flex-col justify-between rounded-lg border border-[#262B38] bg-[#151820] p-4 transition-colors hover:border-[#343C4F]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[14px] font-semibold text-[#EEF1F6]">{preset.name}</h3>
                    <div className="text-[11.5px] text-[#8F98AD]">{preset.tagline}</div>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                      preset.id === "essential_clean"
                        ? "border-[#3B82F6]/35 bg-[#3B82F6]/12 text-[#93C5FD]"
                        : preset.id === "minimal_aggressive"
                          ? "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FCD34D]"
                          : "border-[#262B38] bg-[#1C202B] text-[#CBD2E0]"
                    }`}
                  >
                    {preset.badge}
                  </span>
                </div>
                <p className="mt-2.5 text-[12.3px] leading-relaxed text-[#9AA3B5]">
                  {preset.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#262B38] pt-3">
                <div className="flex items-center gap-3 text-[11.5px] text-[#8F98AD] tabular-nums">
                  <span>{preset.tweaks.length} ajustes</span>
                  <span>{preset.bloatware.length} debloat</span>
                  <span>{preset.apps.length} apps</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadPreset(preset, false)}
                    className="rounded-md border border-[#262B38] bg-[#1C202B] px-2.5 py-1.5 text-[12px] font-medium text-[#EEF1F6] transition-colors hover:border-[#3B445B] hover:bg-[#242937]"
                  >
                    Carregar seleção
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => onLoadPreset(preset, true)}
                    className="flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-2.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-50"
                  >
                    <Play className="h-3 w-3" />
                    <span>Aplicar agora</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick maintenance */}
      <section className="space-y-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#EEF1F6]">Manutenção rápida</h2>
          <p className="text-[12.5px] text-[#8F98AD]">
            Ações diretas de limpeza, rede, recuperação e reparo do Windows.
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
          <div className="grid divide-y divide-[#262B38] sm:grid-cols-2 sm:divide-x lg:grid-cols-3">
            {[
              {
                id: "restore",
                title: "Criar Ponto de Restauração",
                desc: "Backup de segurança antes de otimizações",
                icon: ShieldCheck,
                action: onCreateRestorePoint,
              },
              {
                id: "repair_winget",
                title: "Reparar / atualizar Winget",
                desc: "Necessário em Windows recém-instalado antes de instalar apps",
                icon: PackagePlus,
                action: () => onRunMaintenance("repair_winget"),
              },
              {
                id: "drivers",
                title: "Atualizar drivers",
                desc: "Pesquisa e instala todos os drivers online automaticamente",
                icon: Cpu,
                action: () => onNavigate("drivers"),
              },
              {
                id: "explorer",
                title: "Reiniciar Explorer",
                desc: "Aplica mudanças na barra e menu de contexto",
                icon: RefreshCw,
                action: onRestartExplorer,
              },
              {
                id: "clean_temp",
                title: "Limpar arquivos temporários",
                desc: "Remove caches em %TEMP% e Windows\\Temp",
                icon: Sparkles,
                action: () => onRunMaintenance("clean_temp"),
              },
              {
                id: "flush_dns",
                title: "Limpar cache DNS",
                desc: "Corrige sites lentos ou rotas antigas",
                icon: Wifi,
                action: () => onRunMaintenance("flush_dns"),
              },
              {
                id: "clear_recycle",
                title: "Esvaziar Lixeira",
                desc: "Remove arquivos descartados de todas as unidades",
                icon: Trash2,
                action: () => onRunMaintenance("clear_recycle"),
              },
              {
                id: "sfc_scan",
                title: "Reparar arquivos (SFC)",
                desc: "Executa sfc /scannow no sistema (Admin)",
                icon: Wrench,
                action: () => onRunMaintenance("sfc_scan"),
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={running}
                  onClick={item.action}
                  className="flex items-start gap-3 p-4 text-left transition-colors hover:bg-[#1C202B] disabled:opacity-50"
                >
                  <div className="mt-0.5 rounded-md border border-[#262B38] bg-[#0E1014] p-2">
                    <Icon className="h-4 w-4 text-[#60A5FA]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#EEF1F6]">{item.title}</div>
                    <div className="mt-0.5 text-[11.5px] text-[#8F98AD]">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between border-t border-[#262B38] bg-[#12151C] px-4 py-2.5">
            <div className="flex items-center gap-2 text-[12px] text-[#8F98AD]">
              <Zap className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Reparo profundo da imagem do Windows (DISM /RestoreHealth)</span>
            </div>
            <button
              type="button"
              disabled={running}
              onClick={() => onRunMaintenance("dism_health")}
              className="rounded border border-[#262B38] bg-[#1C202B] px-2.5 py-1 text-[11.5px] font-medium text-[#CBD2E0] hover:border-[#3B82F6] hover:text-[#EEF1F6] disabled:opacity-40"
            >
              Executar DISM
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
