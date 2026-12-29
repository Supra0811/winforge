import { CheckCircle2, Copy, Loader2, Trash2, X, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { LogEntry, TaskStatusEvent } from "../types";

interface ConsoleViewProps {
  logs: LogEntry[];
  taskStatuses: Record<string, TaskStatusEvent>;
  running: boolean;
  fullPage?: boolean;
  onClearLogs: () => void;
  onClose?: () => void;
}

const LEVEL_COLOR: Record<LogEntry["level"], string> = {
  info: "text-[#CBD2E0]",
  ok: "text-[#86EFAC]",
  warn: "text-[#FCD34D]",
  error: "text-[#FCA5A5]",
  cmd: "text-[#60A5FA]",
};

export function ConsoleView({
  logs,
  taskStatuses,
  running,
  fullPage = false,
  onClearLogs,
  onClose,
}: ConsoleViewProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs.length]);

  const tasks = Object.values(taskStatuses).sort((a, b) => a.index - b.index);

  async function handleCopy() {
    const text = logs.map((l) => `[${l.timestamp}] ${l.message}`).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div
      className={`flex flex-col bg-[#0B0D11] ${
        fullPage ? "h-full rounded-lg border border-[#262B38]" : "h-[260px] border-t border-[#262B38]"
      }`}
    >
      <div className="flex items-center justify-between border-b border-[#262B38] bg-[#12151C] px-4 py-2">
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#EEF1F6]">
          {running && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3B82F6]" />}
          <span>Saída ao vivo (PowerShell / Winget)</span>
          <span className="text-[11px] text-[#6E778B] tabular-nums">{logs.length} linhas</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-6 items-center gap-1 rounded border border-[#262B38] px-2 text-[11px] text-[#9AA3B5] hover:text-[#EEF1F6]"
          >
            <Copy className="h-3 w-3" />
            <span>{copied ? "Copiado" : "Copiar"}</span>
          </button>
          <button
            type="button"
            onClick={onClearLogs}
            className="flex h-6 items-center gap-1 rounded border border-[#262B38] px-2 text-[11px] text-[#9AA3B5] hover:text-[#EEF1F6]"
          >
            <Trash2 className="h-3 w-3" />
            <span>Limpar</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-6 items-center justify-center rounded border border-[#262B38] px-1.5 text-[#9AA3B5] hover:text-[#EEF1F6]"
              title="Recolher console"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_290px]">
        {/* Terminal output */}
        <div className="overflow-auto p-3 font-mono text-[11.5px] leading-relaxed">
          {logs.length === 0 ? (
            <div className="text-[#6E778B]">
              Aguardando comandos. Selecione ajustes, pacotes de debloat ou aplicativos e clique em
              &quot;Aplicar fila&quot;.
            </div>
          ) : (
            logs.map((line) => (
              <div key={line.id} className="flex gap-2.5 whitespace-pre-wrap break-words">
                <span className="shrink-0 select-none text-[#5A6275] tabular-nums">
                  {line.timestamp}
                </span>
                <span className={LEVEL_COLOR[line.level]}>{line.message}</span>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Task tracker */}
        {tasks.length > 0 && (
          <div className="hidden overflow-auto border-l border-[#262B38] bg-[#101319] p-2.5 lg:block">
            <div className="mb-2 px-1 text-[11px] font-medium text-[#8F98AD]">
              Etapas da fila ({tasks.filter((t) => t.status === "done").length}/{tasks.length})
            </div>
            <div className="space-y-1">
              {tasks.map((t) => (
                <div
                  key={`${t.index}-${t.task_id}`}
                  className="flex items-start gap-2 rounded px-1.5 py-1 text-[11.5px]"
                >
                  {t.status === "done" && (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                  )}
                  {t.status === "running" && (
                    <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#3B82F6]" />
                  )}
                  {(t.status === "error" || t.status === "cancelled") && (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-[#CBD2E0]">{t.label}</div>
                    {t.message && <div className="text-[10.5px] text-[#8F98AD]">{t.message}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
