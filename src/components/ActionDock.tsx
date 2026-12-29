import {
  ChevronDown,
  ChevronUp,
  FileDown,
  Play,
  RotateCcw,
  Square,
  Terminal,
} from "lucide-react";

interface ActionDockProps {
  tweakCount: number;
  bloatCount: number;
  appCount: number;
  createRestorePoint: boolean;
  restartExplorer: boolean;
  running: boolean;
  progress: { done: number; total: number } | null;
  consoleOpen: boolean;
  onToggleRestorePoint: () => void;
  onToggleRestartExplorer: () => void;
  onToggleConsole: () => void;
  onExportPs1: () => void;
  onRevertSelected: () => void;
  onExecute: () => void;
  onCancel: () => void;
}

export function ActionDock({
  tweakCount,
  bloatCount,
  appCount,
  createRestorePoint,
  restartExplorer,
  running,
  progress,
  consoleOpen,
  onToggleRestorePoint,
  onToggleRestartExplorer,
  onToggleConsole,
  onExportPs1,
  onRevertSelected,
  onExecute,
  onCancel,
}: ActionDockProps) {
  const totalSelected = tweakCount + bloatCount + appCount;
  const pct =
    progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="shrink-0 border-t border-[#262B38] bg-[#151820]">
      {running && progress && (
        <div className="h-0.5 w-full bg-[#0E1014]">
          <div
            className="h-full bg-[#3B82F6] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        {/* Left: queue summary & safety checkboxes */}
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onToggleConsole}
            className="flex items-center gap-1.5 rounded-md border border-[#262B38] bg-[#0E1014] px-2.5 py-1.5 text-[12px] font-medium text-[#CBD2E0] hover:border-[#3B445B]"
          >
            <Terminal className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>Console</span>
            {consoleOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-[#6E778B]" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5 text-[#6E778B]" />
            )}
          </button>

          <div className="text-[12.5px] text-[#CBD2E0] tabular-nums">
            {running && progress ? (
              <span className="text-[#93C5FD]">
                Executando etapa {Math.min(progress.done + 1, progress.total)} de {progress.total}{" "}
                ({pct}%)
              </span>
            ) : totalSelected === 0 ? (
              <span className="text-[#8F98AD]">Nenhum item selecionado na fila</span>
            ) : (
              <span>
                <strong className="font-semibold text-[#EEF1F6]">{tweakCount}</strong> ajustes ·{" "}
                <strong className="font-semibold text-[#EEF1F6]">{bloatCount}</strong> debloat ·{" "}
                <strong className="font-semibold text-[#EEF1F6]">{appCount}</strong> apps
              </span>
            )}
          </div>

          <div className="hidden items-center gap-3 lg:flex">
            <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-[#8F98AD] hover:text-[#CBD2E0]">
              <input
                type="checkbox"
                checked={createRestorePoint}
                onChange={onToggleRestorePoint}
                className="h-3.5 w-3.5 accent-[#22C55E]"
              />
              <span>Ponto de restauração antes</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-[#8F98AD] hover:text-[#CBD2E0]">
              <input
                type="checkbox"
                checked={restartExplorer}
                onChange={onToggleRestartExplorer}
                className="h-3.5 w-3.5 accent-[#3B82F6]"
              />
              <span>Reiniciar Explorer</span>
            </label>
          </div>
        </div>

        {/* Right: action buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={totalSelected === 0}
            onClick={onExportPs1}
            className="flex h-8 items-center gap-1.5 rounded-md border border-[#262B38] bg-[#1C202B] px-3 text-[12px] font-medium text-[#CBD2E0] transition-colors hover:border-[#3B445B] hover:text-[#EEF1F6] disabled:opacity-40"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Exportar .ps1</span>
          </button>

          {tweakCount > 0 && !running && (
            <button
              type="button"
              onClick={onRevertSelected}
              title="Reverter os ajustes selecionados para o padrão do Windows"
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#262B38] bg-transparent px-3 text-[12px] font-medium text-[#FCD34D] transition-colors hover:border-[#F59E0B]/50 hover:bg-[#F59E0B]/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reverter ({tweakCount})</span>
            </button>
          )}

          {running ? (
            <button
              type="button"
              onClick={onCancel}
              className="flex h-8 items-center gap-1.5 rounded-md bg-[#EF4444] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#DC2626]"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Cancelar</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={totalSelected === 0}
              onClick={onExecute}
              className="flex h-8 items-center gap-1.5 rounded-md bg-[#3B82F6] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Aplicar fila ({totalSelected})</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
