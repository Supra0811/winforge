import { CheckCircle2, Download, Package, Plus, Star, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { APP_CATEGORY_LABELS, BACKUP_APP_IDS } from "../data/apps";
import type { AppCategory, AppItem } from "../types";

interface AppsPageProps {
  apps: AppItem[];
  customApps: AppItem[];
  selectedIds: Set<string>;
  installedAppIds: Set<string>;
  searchQuery: string;
  running: boolean;
  onToggleSelect: (id: string) => void;
  onSelectMany: (ids: string[]) => void;
  onDeselectMany: (ids: string[]) => void;
  onAddCustomApp: (id: string, name: string) => void;
  onRemoveCustomApp: (id: string) => void;
  onInstallOne: (app: AppItem) => void;
}

const CATEGORIES: Array<{ id: "all" | AppCategory; label: string }> = [
  { id: "all", label: "Todos" },
  ...(Object.entries(APP_CATEGORY_LABELS) as Array<[AppCategory, string]>).map(([id, label]) => ({
    id,
    label,
  })),
];

function AppIcon({ icon, name }: { icon?: string; name: string }) {
  const [failed, setFailed] = useState(false);

  if (!icon || failed) {
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#262B38] bg-[#0E1014] text-[#8F98AD]">
        <Package className="h-4 w-4" />
      </div>
    );
  }

  return (
    <img
      src={icon}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-8 w-8 shrink-0 rounded-md border border-[#262B38] bg-[#0E1014] object-contain p-1"
    />
  );
}

export function AppsPage({
  apps,
  customApps,
  selectedIds,
  installedAppIds,
  searchQuery,
  running,
  onToggleSelect,
  onSelectMany,
  onDeselectMany,
  onAddCustomApp,
  onRemoveCustomApp,
  onInstallOne,
}: AppsPageProps) {
  const [activeCategory, setActiveCategory] = useState<"all" | AppCategory>("all");
  const [newId, setNewId] = useState("");
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const allApps = useMemo(() => [...customApps, ...apps], [customApps, apps]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allApps.filter((a) => {
      if (activeCategory === "backup") {
        if (a.category !== "backup" && !BACKUP_APP_IDS.has(a.id)) return false;
      } else if (activeCategory !== "all" && a.category !== activeCategory) {
        return false;
      }
      if (q) {
        return (
          a.name.toLowerCase().includes(q) ||
          a.id.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allApps, activeCategory, searchQuery]);

  const popularIds = useMemo(
    () => apps.filter((a) => a.popular).map((a) => a.id),
    [apps]
  );

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const id = newId.trim();
    if (!id || id.includes(" ")) {
      setAddError("Informe um ID Winget válido sem espaços (ex.: Mozilla.Firefox).");
      return;
    }
    if (allApps.some((a) => a.id.toLowerCase() === id.toLowerCase())) {
      setAddError("Este pacote já está na lista.");
      return;
    }
    onAddCustomApp(id, newName.trim() || id);
    setNewId("");
    setNewName("");
    setAddError(null);
  }

  return (
    <div className="space-y-5">
      {/* Category tabs + batch actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  active
                    ? "border-[#3B82F6]/50 bg-[#3B82F6]/15 text-[#93C5FD]"
                    : "border-[#262B38] bg-[#151820] text-[#8F98AD] hover:border-[#3B445B] hover:text-[#EEF1F6]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectMany(popularIds)}
            className="rounded-md border border-[#262B38] bg-[#151820] px-3 py-1.5 text-[12px] font-medium text-[#CBD2E0] hover:border-[#3B82F6]/50 hover:text-[#EEF1F6]"
          >
            Selecionar populares ({popularIds.length})
          </button>
          <button
            type="button"
            onClick={() => onDeselectMany(allApps.map((a) => a.id))}
            className="rounded-md border border-[#262B38] px-3 py-1.5 text-[12px] font-medium text-[#8F98AD] hover:bg-[#1C202B] hover:text-[#EEF1F6]"
          >
            Limpar apps
          </button>
        </div>
      </div>

      {/* Add custom Winget ID */}
      <form
        onSubmit={handleAdd}
        className="flex flex-wrap items-end gap-2.5 rounded-lg border border-[#262B38] bg-[#151820] p-3.5"
      >
        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-[11.5px] font-medium text-[#8F98AD]">
            Adicionar ID personalizado do Winget
          </label>
          <input
            type="text"
            value={newId}
            onChange={(e) => {
              setNewId(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder="Ex.: BlenderFoundation.Blender ou VideoLAN.VLC"
            className="h-8 w-full rounded-md border border-[#262B38] bg-[#0E1014] px-2.5 font-mono text-[12px] text-[#EEF1F6] placeholder-[#5A6275] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>
        <div className="w-[180px]">
          <label className="mb-1 block text-[11.5px] font-medium text-[#8F98AD]">
            Nome de exibição (opcional)
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Meu App"
            className="h-8 w-full rounded-md border border-[#262B38] bg-[#0E1014] px-2.5 text-[12px] text-[#EEF1F6] placeholder-[#5A6275] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="flex h-8 items-center gap-1.5 rounded-md bg-[#1C202B] px-3 text-[12px] font-medium text-[#EEF1F6] border border-[#343C4F] transition-colors hover:border-[#3B82F6]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Adicionar</span>
        </button>
        {addError && <div className="w-full text-[11.5px] text-[#FCA5A5]">{addError}</div>}
      </form>

      {/* Apps list */}
      <div className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
        <div className="flex items-center justify-between border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
          <h2 className="text-[13px] font-semibold text-[#EEF1F6]">
            {activeCategory === "all"
              ? "Catálogo completo Winget"
              : APP_CATEGORY_LABELS[activeCategory]}
          </h2>
          <span className="text-[11.5px] text-[#8F98AD] tabular-nums">
            {filtered.length} aplicativos
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center text-[13px] text-[#8F98AD]">
            Nenhum aplicativo corresponde à busca.
          </div>
        ) : (
          <div className="grid divide-y divide-[#262B38] xl:grid-cols-2 xl:divide-x">
            {filtered.map((app) => {
              const selected = selectedIds.has(app.id);
              const installed = installedAppIds.has(app.id);

              return (
                <div
                  key={app.id}
                  className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                    selected ? "bg-[#3B82F6]/[0.07]" : "hover:bg-[#1C202B]/70"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleSelect(app.id)}
                    aria-label={`Selecionar ${app.name}`}
                    className="mt-2 h-4 w-4 shrink-0 cursor-pointer accent-[#3B82F6]"
                  />

                  <AppIcon icon={app.icon} name={app.name} />

                  <div
                    className="min-w-0 flex-1 cursor-pointer"
                    onClick={() => onToggleSelect(app.id)}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13.5px] font-medium text-[#EEF1F6]">{app.name}</span>
                      {app.popular && (
                        <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
                      )}
                      {installed && (
                        <span className="inline-flex items-center gap-1 rounded border border-[#22C55E]/30 bg-[#22C55E]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#86EFAC]">
                          <CheckCircle2 className="h-3 w-3" />
                          Instalado
                        </span>
                      )}
                      {app.custom && (
                        <span className="rounded border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-1.5 py-0.5 text-[10.5px] text-[#93C5FD]">
                          Customizado
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#8F98AD]">{app.description}</p>
                    <div className="mt-1 font-mono text-[11px] text-[#6E778B]">{app.id}</div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => onInstallOne(app)}
                      title={`Instalar ${app.name} via Winget`}
                      className="flex h-7 items-center gap-1 rounded border border-[#262B38] bg-[#1C202B] px-2 text-[11.5px] font-medium text-[#CBD2E0] transition-colors hover:border-[#3B82F6] hover:text-[#EEF1F6] disabled:opacity-40"
                    >
                      <Download className="h-3 w-3" />
                      <span>Instalar</span>
                    </button>
                    {app.custom && (
                      <button
                        type="button"
                        onClick={() => onRemoveCustomApp(app.id)}
                        title="Remover da lista"
                        className="flex h-7 items-center justify-center rounded border border-[#262B38] px-2 text-[#8F98AD] hover:border-[#EF4444]/60 hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
