import { AlertTriangle, ChevronDown, ChevronRight, Code2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { BLOAT_CATEGORY_LABELS } from "../data/bloatware";
import type { BloatCategory, BloatwareItem } from "../types";

interface DebloatPageProps {
  items: BloatwareItem[];
  selectedIds: Set<string>;
  installedMap: Record<string, boolean>;
  searchQuery: string;
  running: boolean;
  onToggleSelect: (id: string) => void;
  onSelectMany: (ids: string[]) => void;
  onDeselectMany: (ids: string[]) => void;
  onRemoveOne: (item: BloatwareItem) => void;
}

export function DebloatPage({
  items,
  selectedIds,
  installedMap,
  searchQuery,
  running,
  onToggleSelect,
  onSelectMany,
  onDeselectMany,
  onRemoveOne,
}: DebloatPageProps) {
  const [onlyInstalled, setOnlyInstalled] = useState(false);
  const [expandedCodeId, setExpandedCodeId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (onlyInstalled && !installedMap[item.id]) return false;
      if (q) {
        const hit =
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.patterns.some((p) => p.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [items, onlyInstalled, installedMap, searchQuery]);

  const grouped = useMemo(() => {
    const order: BloatCategory[] = [
      "ai_bing",
      "games_entertainment",
      "productivity",
      "communication",
      "system_optional",
    ];
    const map = new Map<BloatCategory, BloatwareItem[]>();
    for (const c of order) map.set(c, []);
    for (const item of filtered) {
      map.get(item.category)?.push(item);
    }
    return Array.from(map.entries()).filter(([, list]) => list.length > 0);
  }, [filtered]);

  const safeInstalledIds = useMemo(
    () => items.filter((i) => i.risk === "safe" && installedMap[i.id]).map((i) => i.id),
    [items, installedMap]
  );

  const totalInstalled = useMemo(
    () => items.filter((i) => installedMap[i.id]).length,
    [items, installedMap]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#262B38] bg-[#151820] px-3 py-1.5 text-[12.5px] text-[#CBD2E0]">
          <input
            type="checkbox"
            checked={onlyInstalled}
            onChange={(e) => setOnlyInstalled(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#3B82F6]"
          />
          <span>
            Mostrar apenas instalados neste PC{" "}
            <span className="text-[#8F98AD] tabular-nums">({totalInstalled})</span>
          </span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectMany(safeInstalledIds)}
            className="rounded-md border border-[#262B38] bg-[#151820] px-3 py-1.5 text-[12px] font-medium text-[#CBD2E0] transition-colors hover:border-[#3B82F6]/50 hover:text-[#EEF1F6]"
          >
            Selecionar seguros instalados ({safeInstalledIds.length})
          </button>
          <button
            type="button"
            onClick={() => onDeselectMany(items.map((i) => i.id))}
            className="rounded-md border border-[#262B38] bg-transparent px-3 py-1.5 text-[12px] font-medium text-[#8F98AD] transition-colors hover:bg-[#1C202B] hover:text-[#EEF1F6]"
          >
            Limpar seleção
          </button>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-lg border border-[#262B38] bg-[#151820] px-6 py-10 text-center text-[13px] text-[#8F98AD]">
          Nenhum pacote de bloatware encontrado para o filtro atual.
        </div>
      ) : (
        grouped.map(([category, list]) => (
          <section
            key={category}
            className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]"
          >
            <div className="flex items-center justify-between border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
              <h2 className="text-[13px] font-semibold text-[#EEF1F6]">
                {BLOAT_CATEGORY_LABELS[category]}
              </h2>
              <span className="text-[11.5px] text-[#8F98AD] tabular-nums">
                {list.filter((i) => installedMap[i.id]).length} instalados / {list.length}
              </span>
            </div>

            <div className="divide-y divide-[#262B38]">
              {list.map((item) => {
                const selected = selectedIds.has(item.id);
                const installed = installedMap[item.id] === true;
                const codeOpen = expandedCodeId === item.id;

                return (
                  <div key={item.id} className="transition-colors hover:bg-[#1C202B]/70">
                    <div className="flex items-start gap-3.5 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => onToggleSelect(item.id)}
                        aria-label={`Marcar ${item.name} para remoção`}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#EF4444]"
                      />

                      <div
                        className="min-w-0 flex-1 cursor-pointer"
                        onClick={() => onToggleSelect(item.id)}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-medium text-[#EEF1F6]">
                            {item.name}
                          </span>
                          {installed ? (
                            <span className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#FCD34D]">
                              Instalado
                            </span>
                          ) : (
                            <span className="rounded border border-[#262B38] bg-[#0E1014] px-1.5 py-0.5 text-[10.5px] text-[#6E778B]">
                              Não detectado
                            </span>
                          )}
                          {item.risk === "advanced" && (
                            <span className="rounded border border-[#EF4444]/30 bg-[#EF4444]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#FCA5A5]">
                              Cuidado
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12.2px] text-[#8F98AD]">{item.description}</p>
                        {item.warning && (
                          <div className="mt-1.5 flex items-start gap-1.5 rounded border border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] px-2.5 py-1.5 text-[11.5px] text-[#FCD34D]">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{item.warning}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setExpandedCodeId(codeOpen ? null : item.id)}
                          title="Ver comando de remoção"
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
                          onClick={() => onRemoveOne(item)}
                          title="Remover este pacote agora"
                          className="flex h-7 items-center gap-1 rounded border border-[#262B38] bg-[#1C202B] px-2 text-[11.5px] font-medium text-[#FCA5A5] transition-colors hover:border-[#EF4444]/60 hover:bg-[#EF4444]/15 disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Remover</span>
                        </button>
                      </div>
                    </div>

                    {codeOpen && (
                      <div className="border-t border-[#262B38] bg-[#0B0D11] px-4 py-3">
                        <div className="mb-1.5 text-[11px] font-medium text-[#FCA5A5]">
                          Comando PowerShell de remoção (Remove-AppxPackage + Provisioned)
                        </div>
                        <pre className="max-h-48 overflow-auto rounded border border-[#262B38] bg-[#11141B] p-2.5 font-mono text-[11px] leading-relaxed text-[#CBD2E0]">
                          {item.removeScript}
                        </pre>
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
