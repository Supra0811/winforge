import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Play,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { RiskLevel, TweakCategory, TweakItem } from "../types";

interface TweaksPageProps {
  category: TweakCategory;
  tweaks: TweakItem[];
  selectedIds: Set<string>;
  tweakStates: Record<string, boolean>;
  searchQuery: string;
  running: boolean;
  onToggleSelect: (id: string) => void;
  onSelectMany: (ids: string[]) => void;
  onDeselectMany: (ids: string[]) => void;
  onApplyOne: (tweak: TweakItem) => void;
  onRevertOne: (tweak: TweakItem) => void;
}

const RISK_META: Record<RiskLevel, { label: string; cls: string }> = {
  safe: {
    label: "Seguro",
    cls: "border-[#22C55E]/25 bg-[#22C55E]/10 text-[#86EFAC]",
  },
  recommended: {
    label: "Recomendado",
    cls: "border-[#3B82F6]/30 bg-[#3B82F6]/12 text-[#93C5FD]",
  },
  advanced: {
    label: "Avançado",
    cls: "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FCD34D]",
  },
};

export function TweaksPage({
  tweaks,
  selectedIds,
  tweakStates,
  searchQuery,
  running,
  onToggleSelect,
  onSelectMany,
  onDeselectMany,
  onApplyOne,
  onRevertOne,
}: TweaksPageProps) {
  const [filterMode, setFilterMode] = useState<"all" | "selected" | "inactive" | "active">("all");
  const [expandedCodeId, setExpandedCodeId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tweaks.filter((t) => {
      if (q) {
        const hit =
          t.name.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.subcategory.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterMode === "selected") return selectedIds.has(t.id);
      if (filterMode === "active") return tweakStates[t.id] === true;
      if (filterMode === "inactive") return tweakStates[t.id] !== true;
      return true;
    });
  }, [tweaks, searchQuery, filterMode, selectedIds, tweakStates]);

  const grouped = useMemo(() => {
    const map = new Map<string, TweakItem[]>();
    for (const t of filtered) {
      const list = map.get(t.subcategory) ?? [];
      list.push(t);
      map.set(t.subcategory, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const categoryIds = useMemo(() => tweaks.map((t) => t.id), [tweaks]);
  const recommendedIds = useMemo(
    () => tweaks.filter((t) => t.risk !== "advanced").map((t) => t.id),
    [tweaks]
  );
  const activeCount = useMemo(
    () => tweaks.filter((t) => tweakStates[t.id] === true).length,
    [tweaks, tweakStates]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-md border border-[#262B38] bg-[#151820] p-1">
          {[
            { id: "all", label: `Todos (${tweaks.length})` },
            { id: "inactive", label: `Pendentes (${tweaks.length - activeCount})` },
            { id: "active", label: `Ativos (${activeCount})` },
            { id: "selected", label: "Na fila" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id as typeof filterMode)}
              className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors tabular-nums ${
                filterMode === f.id
                  ? "bg-[#1C202B] text-[#EEF1F6]"
                  : "text-[#8F98AD] hover:text-[#EEF1F6]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectMany(recommendedIds)}
            className="rounded-md border border-[#262B38] bg-[#151820] px-3 py-1.5 text-[12px] font-medium text-[#CBD2E0] transition-colors hover:border-[#3B82F6]/50 hover:text-[#EEF1F6]"
          >
            Selecionar seguros e recomendados
          </button>
          <button
            type="button"
            onClick={() => onDeselectMany(categoryIds)}
            className="rounded-md border border-[#262B38] bg-transparent px-3 py-1.5 text-[12px] font-medium text-[#8F98AD] transition-colors hover:bg-[#1C202B] hover:text-[#EEF1F6]"
          >
            Limpar aba
          </button>
        </div>
      </div>

      {/* Grouped lists */}
      {grouped.length === 0 ? (
        <div className="rounded-lg border border-[#262B38] bg-[#151820] px-6 py-10 text-center text-[13px] text-[#8F98AD]">
          Nenhum ajuste corresponde aos filtros atuais.
        </div>
      ) : (
        grouped.map(([subcat, items]) => (
          <section
            key={subcat}
            className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]"
          >
            <div className="flex items-center justify-between border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
              <h2 className="text-[13px] font-semibold text-[#EEF1F6]">{subcat}</h2>
              <span className="text-[11.5px] text-[#8F98AD] tabular-nums">
                {items.length} {items.length === 1 ? "ajuste" : "ajustes"}
              </span>
            </div>

            <div className="divide-y divide-[#262B38]">
              {items.map((tweak) => {
                const selected = selectedIds.has(tweak.id);
                const isApplied = tweakStates[tweak.id] === true;
                const risk = RISK_META[tweak.risk];
                const codeOpen = expandedCodeId === tweak.id;

                return (
                  <div
                    key={tweak.id}
                    className={`transition-colors ${
                      tweak.highlight
                        ? "bg-[#3B82F6]/[0.05] hover:bg-[#3B82F6]/[0.09]"
                        : "hover:bg-[#1C202B]/70"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 px-4 py-3">
                      {/* Switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={selected}
                        aria-label={`Selecionar ${tweak.name}`}
                        onClick={() => onToggleSelect(tweak.id)}
                        className={`mt-0.5 relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
                          selected
                            ? "border-[#3B82F6] bg-[#3B82F6]"
                            : "border-[#343B4D] bg-[#0E1014]"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                            selected ? "left-[18px]" : "left-0.5"
                          }`}
                        />
                      </button>

                      {/* Main text */}
                      <div
                        className="min-w-0 flex-1 cursor-pointer"
                        onClick={() => onToggleSelect(tweak.id)}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-medium text-[#EEF1F6]">
                            {tweak.name}
                          </span>
                          {tweak.id === "solid_black_wallpaper" && (
                            <span
                              className="inline-block h-3.5 w-3.5 rounded-sm border border-[#4B5563] bg-black"
                              title="Preto sólido #000000"
                            />
                          )}
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10.5px] font-medium ${risk.cls}`}
                          >
                            {risk.label}
                          </span>
                          {isApplied && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#22C55E]/30 bg-[#22C55E]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#86EFAC]">
                              <CheckCircle2 className="h-3 w-3" />
                              Ativo no PC
                            </span>
                          )}
                          {tweak.requiresAdmin && (
                            <span className="inline-flex items-center gap-1 text-[10.5px] text-[#8F98AD]">
                              <ShieldAlert className="h-3 w-3" />
                              Admin
                            </span>
                          )}
                          {tweak.needsReboot && (
                            <span className="text-[10.5px] text-[#FCD34D]">Requer reinício</span>
                          )}
                          {tweak.needsExplorerRestart && (
                            <span className="text-[10.5px] text-[#93C5FD]">
                              Reinicia Explorer
                            </span>
                          )}
                        </div>
                        <p className="mt-1 max-w-[76ch] text-[12.2px] leading-relaxed text-[#8F98AD]">
                          {tweak.description}
                        </p>
                      </div>

                      {/* Row actions */}
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setExpandedCodeId(codeOpen ? null : tweak.id)}
                          title="Inspecionar script PowerShell"
                          className={`flex h-7 items-center gap-1 rounded border px-2 text-[11.5px] transition-colors ${
                            codeOpen
                              ? "border-[#3B82F6]/50 bg-[#3B82F6]/15 text-[#93C5FD]"
                              : "border-[#262B38] text-[#8F98AD] hover:border-[#3B445B] hover:text-[#EEF1F6]"
                          }`}
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          {codeOpen ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={running}
                          onClick={() => onApplyOne(tweak)}
                          title="Aplicar somente este ajuste agora"
                          className="flex h-7 items-center gap-1 rounded border border-[#262B38] bg-[#1C202B] px-2 text-[11.5px] font-medium text-[#CBD2E0] transition-colors hover:border-[#3B82F6] hover:text-[#EEF1F6] disabled:opacity-40"
                        >
                          <Play className="h-3 w-3" />
                          <span>Aplicar</span>
                        </button>
                        <button
                          type="button"
                          disabled={running}
                          onClick={() => onRevertOne(tweak)}
                          title="Reverter para o padrão do Windows"
                          className="flex h-7 items-center justify-center rounded border border-[#262B38] px-2 text-[#8F98AD] transition-colors hover:border-[#F59E0B]/50 hover:text-[#FCD34D] disabled:opacity-40"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {codeOpen && (
                      <div className="border-t border-[#262B38] bg-[#0B0D11] px-4 py-3">
                        <div className="grid gap-3 lg:grid-cols-2">
                          <div>
                            <div className="mb-1.5 text-[11px] font-medium text-[#86EFAC]">
                              Comando de aplicação (PowerShell)
                            </div>
                            <pre className="max-h-48 overflow-auto rounded border border-[#262B38] bg-[#11141B] p-2.5 font-mono text-[11px] leading-relaxed text-[#CBD2E0]">
                              {tweak.applyScript}
                            </pre>
                          </div>
                          <div>
                            <div className="mb-1.5 text-[11px] font-medium text-[#FCD34D]">
                              Comando de reversão (PowerShell)
                            </div>
                            <pre className="max-h-48 overflow-auto rounded border border-[#262B38] bg-[#11141B] p-2.5 font-mono text-[11px] leading-relaxed text-[#CBD2E0]">
                              {tweak.revertScript}
                            </pre>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
