import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  HardDrive,
  RefreshCw,
  Search,
  ShieldAlert,
  Wrench,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import type {
  DriverUpdateItem,
  DriverUpdateScanResult,
  HardwareDriverReport,
  SystemInfo,
  VendorRecommendation,
} from "../types";

interface DriversPageProps {
  systemInfo: SystemInfo | null;
  hardwareReport: HardwareDriverReport | null;
  loadingHardware: boolean;
  driverScan: DriverUpdateScanResult | null;
  scanningDrivers: boolean;
  selectedDriverIds: Set<string>;
  searchQuery: string;
  running: boolean;
  onElevate: () => void;
  onRefreshHardware: () => void;
  onScanOnline: () => void;
  onAutoUpdateAll: () => void;
  onInstallSelected: () => void;
  onInstallOne: (item: DriverUpdateItem) => void;
  onToggleSelectDriver: (id: string) => void;
  onSelectAllDrivers: (ids: string[]) => void;
  onClearSelectedDrivers: () => void;
  onInstallVendorTool: (tool: VendorRecommendation) => void;
}

const CLASS_FILTERS = [
  { id: "all", label: "Todos" },
  { id: "Display", label: "Vídeo" },
  { id: "Net", label: "Rede" },
  { id: "MEDIA", label: "Áudio" },
  { id: "Bluetooth", label: "Bluetooth" },
  { id: "System", label: "Sistema" },
  { id: "USB", label: "USB" },
];

export function DriversPage({
  systemInfo,
  hardwareReport,
  loadingHardware,
  driverScan,
  scanningDrivers,
  selectedDriverIds,
  searchQuery,
  running,
  onElevate,
  onRefreshHardware,
  onScanOnline,
  onAutoUpdateAll,
  onInstallSelected,
  onInstallOne,
  onToggleSelectDriver,
  onSelectAllDrivers,
  onClearSelectedDrivers,
  onInstallVendorTool,
}: DriversPageProps) {
  const [classFilter, setClassFilter] = useState("all");

  const filteredInstalled = useMemo(() => {
    const list = hardwareReport?.installed_drivers ?? [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((d) => {
      if (classFilter !== "all" && d.device_class.toLowerCase() !== classFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        return (
          d.device_name.toLowerCase().includes(q) ||
          d.manufacturer.toLowerCase().includes(q) ||
          d.device_class.toLowerCase().includes(q) ||
          d.driver_version.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [hardwareReport, classFilter, searchQuery]);

  const updates = driverScan?.updates ?? [];
  const problemDevices = hardwareReport?.problem_devices ?? [];
  const vendorTools = hardwareReport?.vendor_recommendations ?? [];
  const wuBlocked =
    Boolean(hardwareReport?.wu_drivers_blocked_by_policy) ||
    Boolean(driverScan?.wu_drivers_blocked_by_policy);

  return (
    <div className="space-y-5">
      {/* Main 1-click automation banner */}
      <section className="rounded-lg border border-[#262B38] bg-[#151820] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl">
            <div className="flex items-center gap-2">
              <Cpu className="h-4.5 w-4.5 text-[#3B82F6]" />
              <h2 className="text-[15px] font-semibold text-[#EEF1F6]">
                Atualizador automático de drivers
              </h2>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#9AA3B5]">
              Pesquisa online pelo catálogo oficial do Windows Update em qualquer PC (inclusive
              Windows recém-instalado), baixa e instala automaticamente todos os drivers
              pendentes — sem depender de programas de terceiros.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={running || scanningDrivers}
              onClick={onScanOnline}
              className="flex h-9 items-center gap-2 rounded-md border border-[#262B38] bg-[#1C202B] px-3.5 text-[12.5px] font-medium text-[#EEF1F6] transition-colors hover:border-[#3B445B] hover:bg-[#232836] disabled:opacity-50"
            >
              {scanningDrivers ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#3B82F6]" />
              ) : (
                <Search className="h-3.5 w-3.5 text-[#60A5FA]" />
              )}
              <span>{scanningDrivers ? "Pesquisando..." : "Pesquisar na internet"}</span>
            </button>

            <button
              type="button"
              disabled={running || scanningDrivers}
              onClick={onAutoUpdateAll}
              className="flex h-9 items-center gap-2 rounded-md bg-[#3B82F6] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#2563EB] disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5 fill-current" />
              <span>Pesquisar e atualizar tudo</span>
            </button>
          </div>
        </div>

        {scanningDrivers && (
          <div className="mt-4 flex items-center gap-2.5 rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/10 px-3.5 py-2.5 text-[12.5px] text-[#93C5FD]">
            <RefreshCw className="h-4 w-4 shrink-0 animate-spin" />
            <span>
              Consultando catálogo online do Windows Update — isso pode levar de 15 a 45 segundos...
            </span>
          </div>
        )}

        {!systemInfo?.is_admin && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-[12.5px] text-[#FCD34D]">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                A instalação automática de drivers exige privilégio de Administrador.
              </span>
            </div>
            <button
              type="button"
              onClick={onElevate}
              className="rounded border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-2.5 py-1 text-[11.5px] font-semibold text-[#FDE68A] hover:bg-[#F59E0B]/25"
            >
              Elevar p/ Admin
            </button>
          </div>
        )}

        {wuBlocked && (
          <div className="mt-3 flex items-start gap-2 rounded-md border border-[#3B82F6]/25 bg-[#3B82F6]/[0.07] px-3.5 py-2 text-[12px] text-[#93C5FD]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Uma política do Windows está bloqueando drivers via Windows Update. Ao clicar em
              atualizar, o WinForge libera temporariamente durante a instalação e restaura depois.
            </span>
          </div>
        )}

        {/* Quick stats strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#262B38] pt-4 sm:grid-cols-4">
          <div>
            <div className="text-[11px] text-[#8F98AD]">Serviço Windows Update</div>
            <div className="mt-0.5 text-[13px] font-medium text-[#EEF1F6]">
              {hardwareReport?.wu_service_status ?? "—"}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8F98AD]">Dispositivos com problema</div>
            <div
              className={`mt-0.5 text-[13px] font-semibold tabular-nums ${
                problemDevices.length > 0 ? "text-[#FCD34D]" : "text-[#86EFAC]"
              }`}
            >
              {loadingHardware ? "..." : problemDevices.length}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8F98AD]">Drivers instalados</div>
            <div className="mt-0.5 text-[13px] font-medium text-[#EEF1F6] tabular-nums">
              {loadingHardware ? "..." : hardwareReport?.installed_drivers.length ?? 0}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8F98AD]">Atualizações online</div>
            <div className="mt-0.5 text-[13px] font-medium text-[#EEF1F6] tabular-nums">
              {driverScan ? `${updates.length} encontrada(s)` : "Não pesquisado"}
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Online updates found */}
      {driverScan && (
        <section className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
            <div>
              <h3 className="text-[13px] font-semibold text-[#EEF1F6]">
                Atualizações disponíveis na internet ({updates.length})
              </h3>
              <div className="text-[11px] text-[#8F98AD]">
                Última pesquisa: {driverScan.checked_at}
              </div>
            </div>
            {updates.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectAllDrivers(updates.map((u) => u.update_id))}
                  className="rounded border border-[#262B38] bg-[#1C202B] px-2.5 py-1 text-[11.5px] font-medium text-[#CBD2E0] hover:border-[#3B445B]"
                >
                  Selecionar todos
                </button>
                {selectedDriverIds.size > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={onClearSelectedDrivers}
                      className="rounded border border-[#262B38] px-2.5 py-1 text-[11.5px] text-[#8F98AD] hover:text-[#EEF1F6]"
                    >
                      Limpar
                    </button>
                    <button
                      type="button"
                      disabled={running}
                      onClick={onInstallSelected}
                      className="flex items-center gap-1.5 rounded bg-[#3B82F6] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#2563EB] disabled:opacity-50"
                    >
                      <Download className="h-3 w-3" />
                      <span>Instalar selecionados ({selectedDriverIds.size})</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {updates.length === 0 ? (
            <div className="flex items-center gap-2.5 px-4 py-5 text-[13px] text-[#86EFAC]">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
              <span>Todos os drivers já estão atualizados pelo Windows Update.</span>
            </div>
          ) : (
            <div className="divide-y divide-[#262B38]">
              {updates.map((item) => {
                const selected = selectedDriverIds.has(item.update_id);
                return (
                  <div
                    key={item.update_id}
                    className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-[#1C202B]/70"
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onToggleSelectDriver(item.update_id)}
                      className="h-4 w-4 shrink-0 cursor-pointer accent-[#3B82F6]"
                    />
                    <div
                      className="min-w-0 flex-1 cursor-pointer"
                      onClick={() => onToggleSelectDriver(item.update_id)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[13px] font-medium text-[#EEF1F6]">
                          {item.title}
                        </span>
                        {item.is_mandatory ? (
                          <span className="rounded border border-[#3B82F6]/35 bg-[#3B82F6]/12 px-1.5 py-0.5 text-[10.5px] font-medium text-[#93C5FD]">
                            Recomendado
                          </span>
                        ) : (
                          <span className="rounded border border-[#262B38] bg-[#0E1014] px-1.5 py-0.5 text-[10.5px] text-[#8F98AD]">
                            Opcional
                          </span>
                        )}
                        {item.reboot_required && (
                          <span className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1.5 py-0.5 text-[10.5px] font-medium text-[#FCD34D]">
                            Reinício
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11.5px] text-[#8F98AD] tabular-nums">
                        <span>{item.manufacturer}</span>
                        <span>{item.driver_class}</span>
                        {item.driver_date && <span>{item.driver_date}</span>}
                        {item.size_mb > 0 && <span>{item.size_mb.toFixed(1)} MB</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => onInstallOne(item)}
                      className="flex h-7 shrink-0 items-center gap-1 rounded border border-[#262B38] bg-[#1C202B] px-2.5 text-[11.5px] font-medium text-[#EEF1F6] hover:border-[#3B82F6] hover:bg-[#3B82F6]/15 disabled:opacity-40"
                    >
                      <Download className="h-3 w-3" />
                      <span>Instalar</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Section 2: Devices with problems / missing drivers */}
      {problemDevices.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-[#F59E0B]/35 bg-[#151820]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/25 bg-[#1E1A11]/60 px-4 py-2.5">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#FCD34D]">
              <AlertTriangle className="h-4 w-4" />
              <span>Dispositivos com problema ou sem driver ({problemDevices.length})</span>
            </div>
            <button
              type="button"
              disabled={running}
              onClick={onAutoUpdateAll}
              className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-1 text-[11.5px] font-medium text-[#FDE68A] hover:bg-[#F59E0B]/25 disabled:opacity-50"
            >
              Corrigir automaticamente
            </button>
          </div>
          <div className="divide-y divide-[#262B38]">
            {problemDevices.map((dev, idx) => (
              <div key={`${dev.device_id}-${idx}`} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#EEF1F6]">{dev.name}</div>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-[#8F98AD]">
                    {dev.device_id || dev.device_class}
                  </div>
                </div>
                <span className="shrink-0 rounded border border-[#EF4444]/30 bg-[#EF4444]/10 px-2 py-0.5 text-[11px] font-medium text-[#FCA5A5]">
                  {dev.error_label} (cód. {dev.error_code})
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 3: Official vendor tools */}
      {vendorTools.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
          <div className="border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
            <h3 className="text-[13px] font-semibold text-[#EEF1F6]">
              Utilitários oficiais detectados para este PC
            </h3>
          </div>
          <div className="divide-y divide-[#262B38]">
            {vendorTools.map((tool) => (
              <div
                key={tool.winget_id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded border border-[#262B38] bg-[#0E1014] p-2">
                    <Wrench className="h-3.5 w-3.5 text-[#60A5FA]" />
                  </div>
                  <div>
                    <div className="text-[13px] font-medium text-[#EEF1F6]">{tool.name}</div>
                    <div className="mt-0.5 text-[11.5px] text-[#8F98AD]">{tool.reason}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => onInstallVendorTool(tool)}
                  className="flex h-7 items-center gap-1.5 rounded border border-[#262B38] bg-[#1C202B] px-2.5 text-[11.5px] font-medium text-[#EEF1F6] hover:border-[#3B82F6] hover:bg-[#3B82F6]/15 disabled:opacity-40"
                >
                  <Download className="h-3 w-3" />
                  <span>Instalar via Winget</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section 4: Local installed drivers inventory */}
      <section className="overflow-hidden rounded-lg border border-[#262B38] bg-[#151820]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262B38] bg-[#181C26] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[#60A5FA]" />
            <h3 className="text-[13px] font-semibold text-[#EEF1F6]">
              Drivers instalados neste PC ({filteredInstalled.length})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {CLASS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setClassFilter(f.id)}
                className={`rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                  classFilter === f.id
                    ? "bg-[#3B82F6]/20 text-[#93C5FD]"
                    : "text-[#8F98AD] hover:bg-[#1C202B] hover:text-[#EEF1F6]"
                }`}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              disabled={loadingHardware}
              onClick={onRefreshHardware}
              className="ml-1 flex items-center gap-1 rounded border border-[#262B38] px-2 py-1 text-[11px] text-[#CBD2E0] hover:border-[#3B445B] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${loadingHardware ? "animate-spin" : ""}`} />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-left text-[12px]">
            <thead className="sticky top-0 border-b border-[#262B38] bg-[#12151C] text-[11px] text-[#8F98AD]">
              <tr>
                <th className="px-4 py-2 font-medium">Dispositivo</th>
                <th className="px-3 py-2 font-medium">Classe</th>
                <th className="px-3 py-2 font-medium">Fabricante</th>
                <th className="px-3 py-2 font-medium">Versão</th>
                <th className="px-4 py-2 text-right font-medium">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262B38]">
              {loadingHardware ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#8F98AD]">
                    Lendo inventário de drivers...
                  </td>
                </tr>
              ) : filteredInstalled.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#8F98AD]">
                    Nenhum driver encontrado para o filtro atual.
                  </td>
                </tr>
              ) : (
                filteredInstalled.map((drv, idx) => (
                  <tr
                    key={`${drv.device_name}-${idx}`}
                    className="transition-colors hover:bg-[#1C202B]/60"
                  >
                    <td className="max-w-[320px] truncate px-4 py-2 font-medium text-[#EEF1F6]" title={drv.device_name}>
                      {drv.device_name}
                    </td>
                    <td className="px-3 py-2 text-[#9AA3B5]">{drv.device_class}</td>
                    <td className="max-w-[180px] truncate px-3 py-2 text-[#9AA3B5]" title={drv.manufacturer}>
                      {drv.manufacturer}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11.5px] text-[#CBD2E0]">
                      {drv.driver_version}
                    </td>
                    <td className="px-4 py-2 text-right text-[#8F98AD] tabular-nums">
                      {drv.driver_date || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
