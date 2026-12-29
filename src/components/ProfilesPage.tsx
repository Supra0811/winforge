import { BookmarkPlus, Copy, FileDown, FolderOpen, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { generateStandaloneScript } from "../data/presets";
import type { SavedProfile } from "../types";

interface ProfilesPageProps {
  savedProfiles: SavedProfile[];
  selectedTweakIds: string[];
  selectedBloatIds: string[];
  selectedAppIds: string[];
  customAppMap: Record<string, string>;
  createRestorePoint: boolean;
  restartExplorer: boolean;
  onSaveProfile: (name: string, description: string) => void;
  onLoadSavedProfile: (profile: SavedProfile) => void;
  onDeleteProfile: (id: string) => void;
  onExportScript: (filename: string, content: string) => void;
}

export function ProfilesPage({
  savedProfiles,
  selectedTweakIds,
  selectedBloatIds,
  selectedAppIds,
  customAppMap,
  createRestorePoint,
  restartExplorer,
  onSaveProfile,
  onLoadSavedProfile,
  onDeleteProfile,
  onExportScript,
}: ProfilesPageProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scriptName, setScriptName] = useState("WinForge_Setup.ps1");
  const [copied, setCopied] = useState(false);

  const previewScript = useMemo(
    () =>
      generateStandaloneScript({
        tweakIds: selectedTweakIds,
        bloatIds: selectedBloatIds,
        appIds: selectedAppIds,
        customAppMap,
        createRestorePoint,
        restartExplorer,
      }),
    [
      selectedTweakIds,
      selectedBloatIds,
      selectedAppIds,
      customAppMap,
      createRestorePoint,
      restartExplorer,
    ]
  );

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveProfile(name.trim(), description.trim());
    setName("");
    setDescription("");
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(previewScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-6">
      {/* Save current selection */}
      <section className="rounded-lg border border-[#262B38] bg-[#151820] p-4">
        <h2 className="text-[14px] font-semibold text-[#EEF1F6]">
          Salvar seleção atual como perfil
        </h2>
        <p className="mt-0.5 text-[12px] text-[#8F98AD] tabular-nums">
          Atualmente marcados: {selectedTweakIds.length} ajustes, {selectedBloatIds.length} debloat e{" "}
          {selectedAppIds.length} aplicativos.
        </p>

        <form onSubmit={handleSave} className="mt-3 flex flex-wrap items-end gap-2.5">
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-[11.5px] text-[#8F98AD]">Nome do perfil</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Meu PC Principal"
              className="h-9 w-full rounded-md border border-[#262B38] bg-[#0E1014] px-3 text-[12.5px] text-[#EEF1F6] placeholder-[#5A6275] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <div className="min-w-[240px] flex-[1.5]">
            <label className="mb-1 block text-[11.5px] text-[#8F98AD]">Descrição (opcional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Configuração pós-formatação com fundo preto e apps dev"
              className="h-9 w-full rounded-md border border-[#262B38] bg-[#0E1014] px-3 text-[12.5px] text-[#EEF1F6] placeholder-[#5A6275] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!name.trim()}
            className="flex h-9 items-center gap-1.5 rounded-md bg-[#3B82F6] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-40"
          >
            <BookmarkPlus className="h-4 w-4" />
            <span>Salvar perfil</span>
          </button>
        </form>
      </section>

      {/* Saved profiles list */}
      <section className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
        <div className="flex items-center justify-between border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
          <h2 className="text-[13px] font-semibold text-[#EEF1F6]">Perfis salvos neste PC</h2>
          <span className="text-[11.5px] text-[#8F98AD] tabular-nums">
            {savedProfiles.length} salvos
          </span>
        </div>

        {savedProfiles.length === 0 ? (
          <div className="px-4 py-8 text-center text-[12.5px] text-[#8F98AD]">
            Você ainda não salvou perfis personalizados. Os perfis são gravados em{" "}
            <span className="font-mono text-[#CBD2E0]">%APPDATA%\WinForge\profiles</span>.
          </div>
        ) : (
          <div className="divide-y divide-[#262B38]">
            {savedProfiles.map((prof) => (
              <div
                key={prof.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#1C202B]/70"
              >
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium text-[#EEF1F6]">{prof.name}</div>
                  <div className="text-[12px] text-[#8F98AD]">
                    {prof.description || "Sem descrição"} ·{" "}
                    <span className="tabular-nums">
                      {prof.tweaks.length} ajustes, {prof.bloatware.length} debloat,{" "}
                      {prof.apps.length} apps
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadSavedProfile(prof)}
                    className="flex h-8 items-center gap-1.5 rounded-md border border-[#262B38] bg-[#1C202B] px-3 text-[12px] font-medium text-[#EEF1F6] hover:border-[#3B82F6]"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>Carregar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(prof.id)}
                    className="flex h-8 items-center justify-center rounded-md border border-[#262B38] px-2.5 text-[#8F98AD] hover:border-[#EF4444]/60 hover:text-[#FCA5A5]"
                    title="Excluir perfil"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PowerShell script exporter */}
      <section className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
          <div>
            <h2 className="text-[13px] font-semibold text-[#EEF1F6]">
              Exportar script PowerShell autônomo (.ps1)
            </h2>
            <p className="text-[11.5px] text-[#8F98AD]">
              Útil para rodar em outros computadores recém-formatados sem precisar abrir o app.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={scriptName}
              onChange={(e) => setScriptName(e.target.value)}
              className="h-8 w-[190px] rounded-md border border-[#262B38] bg-[#0E1014] px-2.5 font-mono text-[12px] text-[#EEF1F6] focus:border-[#3B82F6] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="flex h-8 items-center gap-1.5 rounded-md border border-[#262B38] bg-[#1C202B] px-2.5 text-[12px] font-medium text-[#CBD2E0] hover:border-[#3B445B]"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "Copiado" : "Copiar"}</span>
            </button>
            <button
              type="button"
              onClick={() => onExportScript(scriptName, previewScript)}
              className="flex h-8 items-center gap-1.5 rounded-md bg-[#3B82F6] px-3 text-[12px] font-medium text-white hover:bg-[#2563EB]"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Salvar na Área de Trabalho</span>
            </button>
          </div>
        </div>
        <pre className="max-h-[360px] overflow-auto bg-[#0B0D11] p-4 font-mono text-[11.5px] leading-relaxed text-[#CBD2E0]">
          {previewScript}
        </pre>
      </section>
    </div>
  );
}
