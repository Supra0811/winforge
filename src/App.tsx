import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActionDock } from "./components/ActionDock";
import { AppsPage } from "./components/AppsPage";
import { ConsoleView } from "./components/ConsoleDrawer";
import { DebloatPage } from "./components/DebloatPage";
import { DriversPage } from "./components/DriversPage";
import { OverviewPage } from "./components/OverviewPage";
import { ProfilesPage } from "./components/ProfilesPage";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { TweaksPage } from "./components/TweaksPage";
import { APPS, APP_MAP } from "./data/apps";
import { BLOATWARE, BLOAT_MAP } from "./data/bloatware";
import { BUILTIN_PRESETS, generateStandaloneScript } from "./data/presets";
import { TWEAKS, TWEAK_MAP } from "./data/tweaks";
import {
  apiCancelExecution,
  apiCreateRestorePoint,
  apiDeleteProfile,
  apiExecuteQueue,
  apiExportPs1,
  apiGetSystemInfo,
  apiInstallDriverUpdates,
  apiListProfiles,
  apiRelaunchAsAdmin,
  apiRestartExplorer,
  apiRunMaintenance,
  apiSaveProfile,
  apiScanBloatware,
  apiScanDriverUpdates,
  apiScanHardwareDrivers,
  apiScanInstalledApps,
  apiScanTweakStates,
  subscribeRunnerEvents,
} from "./lib/tauri";
import type {
  AppItem,
  BloatwareItem,
  DriverUpdateItem,
  DriverUpdateScanResult,
  ExecutionTask,
  HardwareDriverReport,
  LogEntry,
  NavTab,
  PresetProfile,
  SavedProfile,
  SystemInfo,
  TaskStatusEvent,
  TweakItem,
  VendorRecommendation,
} from "./types";

interface Toast {
  id: number;
  kind: "ok" | "warn" | "error";
  message: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [scanning, setScanning] = useState(false);

  const [tweakStates, setTweakStates] = useState<Record<string, boolean>>({});
  const [bloatInstalled, setBloatInstalled] = useState<Record<string, boolean>>({});
  const [installedAppIds, setInstalledAppIds] = useState<Set<string>>(new Set());

  const [selectedTweaks, setSelectedTweaks] = useState<Set<string>>(
    () => new Set(["solid_black_wallpaper", "dark_mode", "classic_context_menu"])
  );
  const [selectedBloat, setSelectedBloat] = useState<Set<string>>(new Set());
  const [selectedApps, setSelectedApps] = useState<Set<string>>(new Set());
  const [customApps, setCustomApps] = useState<AppItem[]>([]);

  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [createRestorePoint, setCreateRestorePoint] = useState(true);
  const [restartExplorer, setRestartExplorer] = useState(true);

  const [hardwareReport, setHardwareReport] = useState<HardwareDriverReport | null>(null);
  const [loadingHardware, setLoadingHardware] = useState(false);
  const [driverScan, setDriverScan] = useState<DriverUpdateScanResult | null>(null);
  const [scanningDrivers, setScanningDrivers] = useState(false);
  const [selectedDriverIds, setSelectedDriverIds] = useState<Set<string>>(new Set());

  const [running, setRunning] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [taskStatuses, setTaskStatuses] = useState<Record<string, TaskStatusEvent>>({});
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const logSeq = useRef(1);
  const toastSeq = useRef(1);

  const pushLog = useCallback((entry: Omit<LogEntry, "id">) => {
    const id = logSeq.current++;
    setLogs((prev) => {
      const next = [...prev, { ...entry, id }];
      return next.length > 1200 ? next.slice(-1200) : next;
    });
  }, []);

  const notify = useCallback((kind: Toast["kind"], message: string) => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const runFullScan = useCallback(async () => {
    setScanning(true);
    try {
      const [info, tStates, bStates] = await Promise.all([
        apiGetSystemInfo(),
        apiScanTweakStates(TWEAKS.map((t) => ({ id: t.id, check_script: t.checkScript }))),
        apiScanBloatware(
          BLOATWARE.map((b) => ({
            id: b.id,
            patterns: b.patterns,
            check_type: b.checkType,
          }))
        ),
      ]);
      setSystemInfo(info);
      setTweakStates(tStates);
      setBloatInstalled(bStates);

      if (info.winget_available) {
        apiScanInstalledApps(APPS.map((a) => a.id))
          .then((ids) => setInstalledAppIds(new Set(ids)))
          .catch(() => {});
      }
    } catch (err) {
      notify("error", `Erro ao escanear o sistema: ${String(err)}`);
    } finally {
      setScanning(false);
    }
  }, [notify]);

  const loadHardwareDrivers = useCallback(async () => {
    setLoadingHardware(true);
    try {
      const report = await apiScanHardwareDrivers();
      setHardwareReport(report);
    } catch (err) {
      notify("error", `Erro ao ler drivers locais: ${String(err)}`);
    } finally {
      setLoadingHardware(false);
    }
  }, [notify]);

  const handleScanDriversOnline = useCallback(async () => {
    setScanningDrivers(true);
    try {
      const res = await apiScanDriverUpdates();
      setDriverScan(res);
      setSelectedDriverIds(new Set(res.updates.map((u) => u.update_id)));
      if (res.updates.length === 0) {
        notify("ok", "Todos os drivers já estão atualizados.");
      } else {
        notify("ok", `${res.updates.length} atualização(ões) de driver encontrada(s).`);
      }
    } catch (err) {
      notify("error", String(err));
      pushLog({
        timestamp: new Date().toLocaleTimeString("pt-BR"),
        level: "error",
        message: String(err),
      });
      setConsoleOpen(true);
    } finally {
      setScanningDrivers(false);
    }
  }, [notify, pushLog]);

  const runDriverInstall = useCallback(
    async (updateIds: string[] | null) => {
      setConsoleOpen(true);
      try {
        await apiInstallDriverUpdates({
          update_ids: updateIds,
          create_restore_point: createRestorePoint,
        });
      } catch (err) {
        notify("error", String(err));
        pushLog({
          timestamp: new Date().toLocaleTimeString("pt-BR"),
          level: "error",
          message: String(err),
        });
      }
    },
    [createRestorePoint, notify, pushLog]
  );

  const handleInstallVendorTool = useCallback(
    (tool: VendorRecommendation) => {
      const task: ExecutionTask = {
        id: `app:${tool.winget_id}`,
        label: `Instalar: ${tool.name}`,
        kind: "app_install",
        winget_id: tool.winget_id,
        requires_admin: false,
      };
      void (async () => {
        setConsoleOpen(true);
        try {
          await apiExecuteQueue({
            tasks: [task],
            create_restore_point: false,
            restart_explorer: false,
          });
        } catch (err) {
          notify("error", String(err));
        }
      })();
    },
    [notify]
  );

  useEffect(() => {
    void runFullScan();
    apiListProfiles()
      .then(setSavedProfiles)
      .catch(() => {});
  }, [runFullScan]);

  useEffect(() => {
    if (activeTab === "drivers" && !hardwareReport && !loadingHardware) {
      void loadHardwareDrivers();
    }
  }, [activeTab, hardwareReport, loadingHardware, loadHardwareDrivers]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    subscribeRunnerEvents({
      onStart: (total) => {
        setRunning(true);
        setConsoleOpen(true);
        setTaskStatuses({});
        setProgress({ done: 0, total });
      },
      onLog: (entry) => pushLog(entry),
      onTaskStatus: (ev) => {
        setTaskStatuses((prev) => {
          const next = { ...prev, [ev.task_id]: ev };
          const doneCount = Object.values(next).filter(
            (t) => t.status === "done" || t.status === "error" || t.status === "cancelled"
          ).length;
          setProgress({ done: doneCount, total: ev.total });
          return next;
        });
      },
      onFinished: (ev) => {
        setRunning(false);
        setProgress({ done: ev.total, total: ev.total });
        if (ev.cancelled) {
          notify("warn", `Fila interrompida (${ev.succeeded} concluídas).`);
        } else if (ev.failed > 0) {
          notify("warn", `Concluído com ${ev.failed} alerta(s). Confira o Console.`);
        } else {
          notify("ok", `Tudo pronto! ${ev.succeeded} etapa(s) concluída(s) com sucesso.`);
        }
        void runFullScan();
      },
    }).then((unlisten) => {
      cleanup = unlisten;
    });
    return () => {
      cleanup?.();
    };
  }, [pushLog, notify, runFullScan]);

  const customAppMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const a of customApps) map[a.id] = a.name;
    return map;
  }, [customApps]);

  const counts = useMemo(() => {
    let appearance = 0;
    let privacy = 0;
    let performance = 0;
    for (const id of selectedTweaks) {
      const t = TWEAK_MAP.get(id);
      if (t?.category === "appearance") appearance++;
      else if (t?.category === "privacy") privacy++;
      else if (t?.category === "performance") performance++;
    }
    return {
      appearance,
      privacy,
      performance,
      debloat: selectedBloat.size,
      apps: selectedApps.size,
      drivers:
        (driverScan ? driverScan.updates.length : 0) +
        (hardwareReport ? hardwareReport.problem_devices.length : 0),
    };
  }, [selectedTweaks, selectedBloat, selectedApps, driverScan, hardwareReport]);

  const appearanceTweaks = useMemo(() => TWEAKS.filter((t) => t.category === "appearance"), []);
  const privacyTweaks = useMemo(() => TWEAKS.filter((t) => t.category === "privacy"), []);
  const performanceTweaks = useMemo(() => TWEAKS.filter((t) => t.category === "performance"), []);

  const toggleSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addMany = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, ids: string[]) => {
    setter((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.add(id);
      return next;
    });
  };

  const removeMany = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, ids: string[]) => {
    setter((prev) => {
      const next = new Set(prev);
      for (const id of ids) next.delete(id);
      return next;
    });
  };

  const buildTasks = useCallback(
    (tweakIds: string[], bloatIds: string[], appIds: string[], mode: "apply" | "revert") => {
      const tasks: ExecutionTask[] = [];
      for (const id of tweakIds) {
        const t = TWEAK_MAP.get(id);
        if (!t) continue;
        tasks.push({
          id: `tweak:${mode}:${t.id}`,
          label: mode === "apply" ? t.name : `Reverter: ${t.name}`,
          kind: mode === "apply" ? "tweak_apply" : "tweak_revert",
          script: mode === "apply" ? t.applyScript : t.revertScript,
          requires_admin: t.requiresAdmin,
        });
      }
      if (mode === "apply") {
        for (const id of bloatIds) {
          const b = BLOAT_MAP.get(id);
          if (!b) continue;
          tasks.push({
            id: `bloat:${b.id}`,
            label: `Remover: ${b.name}`,
            kind: "debloat_remove",
            script: b.removeScript,
            requires_admin: true,
          });
        }
        for (const id of appIds) {
          const label = APP_MAP.get(id)?.name ?? customAppMap[id] ?? id;
          tasks.push({
            id: `app:${id}`,
            label: `Instalar: ${label}`,
            kind: "app_install",
            winget_id: id,
            requires_admin: false,
          });
        }
      }
      return tasks;
    },
    [customAppMap]
  );

  const runTasks = useCallback(
    async (tasks: ExecutionTask[], withRestore: boolean, withExplorer: boolean) => {
      if (tasks.length === 0) return;
      setConsoleOpen(true);
      try {
        await apiExecuteQueue({
          tasks,
          create_restore_point: withRestore,
          restart_explorer: withExplorer,
        });
      } catch (err) {
        notify("error", String(err));
        pushLog({
          timestamp: new Date().toLocaleTimeString("pt-BR"),
          level: "error",
          message: String(err),
        });
      }
    },
    [notify, pushLog]
  );

  const handleLoadPreset = (preset: PresetProfile, runNow: boolean) => {
    setSelectedTweaks(new Set(preset.tweaks));
    setSelectedBloat(new Set(preset.bloatware));
    setSelectedApps(new Set(preset.apps));
    notify("ok", `Perfil "${preset.name}" carregado na fila.`);
    if (runNow) {
      const tasks = buildTasks(preset.tweaks, preset.bloatware, preset.apps, "apply");
      void runTasks(tasks, createRestorePoint, restartExplorer);
    }
  };

  const handleExecuteQueue = () => {
    const tasks = buildTasks(
      Array.from(selectedTweaks),
      Array.from(selectedBloat),
      Array.from(selectedApps),
      "apply"
    );
    void runTasks(tasks, createRestorePoint, restartExplorer);
  };

  const handleRevertSelected = () => {
    const tasks = buildTasks(Array.from(selectedTweaks), [], [], "revert");
    void runTasks(tasks, false, restartExplorer);
  };

  const handleApplyOneTweak = (t: TweakItem) => {
    void runTasks(buildTasks([t.id], [], [], "apply"), false, Boolean(t.needsExplorerRestart));
  };

  const handleRevertOneTweak = (t: TweakItem) => {
    void runTasks(buildTasks([t.id], [], [], "revert"), false, Boolean(t.needsExplorerRestart));
  };

  const handleRemoveOneBloat = (b: BloatwareItem) => {
    void runTasks(buildTasks([], [b.id], [], "apply"), false, false);
  };

  const handleInstallOneApp = (a: AppItem) => {
    void runTasks(buildTasks([], [], [a.id], "apply"), false, false);
  };

  const handleCreateRestorePoint = async () => {
    try {
      notify("ok", "Criando Ponto de Restauração...");
      const msg = await apiCreateRestorePoint();
      notify("ok", "Ponto de Restauração criado.");
      pushLog({
        timestamp: new Date().toLocaleTimeString("pt-BR"),
        level: "ok",
        message: msg,
      });
    } catch (err) {
      notify("error", String(err));
      pushLog({
        timestamp: new Date().toLocaleTimeString("pt-BR"),
        level: "error",
        message: String(err),
      });
      setConsoleOpen(true);
    }
  };

  const handleRestartExplorer = async () => {
    try {
      const msg = await apiRestartExplorer();
      notify("ok", msg);
    } catch (err) {
      notify("error", String(err));
    }
  };

  const handleRunMaintenance = async (actionId: string) => {
    setConsoleOpen(true);
    setRunning(true);
    try {
      const msg = await apiRunMaintenance(actionId);
      notify("ok", msg);
    } catch (err) {
      notify("error", String(err));
    } finally {
      setRunning(false);
    }
  };

  const handleElevate = async () => {
    try {
      await apiRelaunchAsAdmin();
    } catch (err) {
      notify("warn", String(err));
    }
  };

  const handleExportPs1 = async (filename = "WinForge_Setup.ps1", customContent?: string) => {
    const content =
      customContent ??
      generateStandaloneScript({
        tweakIds: Array.from(selectedTweaks),
        bloatIds: Array.from(selectedBloat),
        appIds: Array.from(selectedApps),
        customAppMap,
        createRestorePoint,
        restartExplorer,
      });
    try {
      const savedPath = await apiExportPs1(filename, content);
      notify("ok", `Script exportado: ${savedPath}`);
    } catch (err) {
      notify("error", String(err));
    }
  };

  const handleSaveProfile = async (name: string, description: string) => {
    const profile: SavedProfile = {
      id: `${Date.now()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      name,
      description,
      created_at: new Date().toISOString(),
      tweaks: Array.from(selectedTweaks),
      bloatware: Array.from(selectedBloat),
      apps: Array.from(selectedApps),
    };
    try {
      await apiSaveProfile(profile);
      setSavedProfiles((prev) => [profile, ...prev]);
      notify("ok", `Perfil "${name}" salvo.`);
    } catch (err) {
      notify("error", String(err));
    }
  };

  const handleDeleteProfile = async (id: string) => {
    try {
      await apiDeleteProfile(id);
      setSavedProfiles((prev) => prev.filter((p) => p.id !== id));
      notify("ok", "Perfil removido.");
    } catch (err) {
      notify("error", String(err));
    }
  };

  const activeTweakCount = useMemo(
    () => TWEAKS.filter((t) => tweakStates[t.id] === true).length,
    [tweakStates]
  );
  const installedBloatCount = useMemo(
    () => BLOATWARE.filter((b) => bloatInstalled[b.id] === true).length,
    [bloatInstalled]
  );

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0E1014] text-[#EEF1F6]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSearchQuery("");
        }}
        systemInfo={systemInfo}
        counts={counts}
        running={running}
        onCreateRestorePoint={() => void handleCreateRestorePoint()}
        onRestartExplorer={() => void handleRestartExplorer()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          systemInfo={systemInfo}
          scanning={scanning}
          onRescan={() => void runFullScan()}
          onElevate={() => void handleElevate()}
        />

        <main className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {activeTab === "overview" && (
            <OverviewPage
              systemInfo={systemInfo}
              presets={BUILTIN_PRESETS}
              activeTweakCount={activeTweakCount}
              totalTweakCount={TWEAKS.length}
              installedBloatCount={installedBloatCount}
              installedAppsCount={installedAppIds.size}
              running={running}
              onLoadPreset={handleLoadPreset}
              onRunMaintenance={(id) => void handleRunMaintenance(id)}
              onCreateRestorePoint={() => void handleCreateRestorePoint()}
              onRestartExplorer={() => void handleRestartExplorer()}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === "appearance" && (
            <TweaksPage
              category="appearance"
              tweaks={appearanceTweaks}
              selectedIds={selectedTweaks}
              tweakStates={tweakStates}
              searchQuery={searchQuery}
              running={running}
              onToggleSelect={(id) => toggleSet(setSelectedTweaks, id)}
              onSelectMany={(ids) => addMany(setSelectedTweaks, ids)}
              onDeselectMany={(ids) => removeMany(setSelectedTweaks, ids)}
              onApplyOne={handleApplyOneTweak}
              onRevertOne={handleRevertOneTweak}
            />
          )}

          {activeTab === "privacy" && (
            <TweaksPage
              category="privacy"
              tweaks={privacyTweaks}
              selectedIds={selectedTweaks}
              tweakStates={tweakStates}
              searchQuery={searchQuery}
              running={running}
              onToggleSelect={(id) => toggleSet(setSelectedTweaks, id)}
              onSelectMany={(ids) => addMany(setSelectedTweaks, ids)}
              onDeselectMany={(ids) => removeMany(setSelectedTweaks, ids)}
              onApplyOne={handleApplyOneTweak}
              onRevertOne={handleRevertOneTweak}
            />
          )}

          {activeTab === "performance" && (
            <TweaksPage
              category="performance"
              tweaks={performanceTweaks}
              selectedIds={selectedTweaks}
              tweakStates={tweakStates}
              searchQuery={searchQuery}
              running={running}
              onToggleSelect={(id) => toggleSet(setSelectedTweaks, id)}
              onSelectMany={(ids) => addMany(setSelectedTweaks, ids)}
              onDeselectMany={(ids) => removeMany(setSelectedTweaks, ids)}
              onApplyOne={handleApplyOneTweak}
              onRevertOne={handleRevertOneTweak}
            />
          )}

          {activeTab === "debloat" && (
            <DebloatPage
              items={BLOATWARE}
              selectedIds={selectedBloat}
              installedMap={bloatInstalled}
              searchQuery={searchQuery}
              running={running}
              onToggleSelect={(id) => toggleSet(setSelectedBloat, id)}
              onSelectMany={(ids) => addMany(setSelectedBloat, ids)}
              onDeselectMany={(ids) => removeMany(setSelectedBloat, ids)}
              onRemoveOne={handleRemoveOneBloat}
            />
          )}

          {activeTab === "apps" && (
            <AppsPage
              apps={APPS}
              customApps={customApps}
              selectedIds={selectedApps}
              installedAppIds={installedAppIds}
              searchQuery={searchQuery}
              running={running}
              onToggleSelect={(id) => toggleSet(setSelectedApps, id)}
              onSelectMany={(ids) => addMany(setSelectedApps, ids)}
              onDeselectMany={(ids) => removeMany(setSelectedApps, ids)}
              onAddCustomApp={(id, name) => {
                setCustomApps((prev) => [
                  {
                    id,
                    name,
                    description: "Pacote Winget adicionado manualmente.",
                    category: "utilities",
                    custom: true,
                  },
                  ...prev,
                ]);
                addMany(setSelectedApps, [id]);
                notify("ok", `${name} adicionado e selecionado.`);
              }}
              onRemoveCustomApp={(id) => {
                setCustomApps((prev) => prev.filter((a) => a.id !== id));
                removeMany(setSelectedApps, [id]);
              }}
              onInstallOne={handleInstallOneApp}
            />
          )}

          {activeTab === "drivers" && (
            <DriversPage
              systemInfo={systemInfo}
              hardwareReport={hardwareReport}
              loadingHardware={loadingHardware}
              driverScan={driverScan}
              scanningDrivers={scanningDrivers}
              selectedDriverIds={selectedDriverIds}
              searchQuery={searchQuery}
              running={running}
              onElevate={() => void handleElevate()}
              onRefreshHardware={() => void loadHardwareDrivers()}
              onScanOnline={() => void handleScanDriversOnline()}
              onAutoUpdateAll={() => void runDriverInstall(null)}
              onInstallSelected={() => void runDriverInstall(Array.from(selectedDriverIds))}
              onInstallOne={(item: DriverUpdateItem) => void runDriverInstall([item.update_id])}
              onToggleSelectDriver={(id) => toggleSet(setSelectedDriverIds, id)}
              onSelectAllDrivers={(ids) => setSelectedDriverIds(new Set(ids))}
              onClearSelectedDrivers={() => setSelectedDriverIds(new Set())}
              onInstallVendorTool={handleInstallVendorTool}
            />
          )}

          {activeTab === "profiles" && (
            <ProfilesPage
              savedProfiles={savedProfiles}
              selectedTweakIds={Array.from(selectedTweaks)}
              selectedBloatIds={Array.from(selectedBloat)}
              selectedAppIds={Array.from(selectedApps)}
              customAppMap={customAppMap}
              createRestorePoint={createRestorePoint}
              restartExplorer={restartExplorer}
              onSaveProfile={(n, d) => void handleSaveProfile(n, d)}
              onLoadSavedProfile={(prof) => {
                setSelectedTweaks(new Set(prof.tweaks));
                setSelectedBloat(new Set(prof.bloatware));
                setSelectedApps(new Set(prof.apps));
                notify("ok", `Perfil "${prof.name}" carregado.`);
              }}
              onDeleteProfile={(id) => void handleDeleteProfile(id)}
              onExportScript={(fn, content) => void handleExportPs1(fn, content)}
            />
          )}

          {activeTab === "console" && (
            <ConsoleView
              logs={logs}
              taskStatuses={taskStatuses}
              running={running}
              fullPage
              onClearLogs={() => setLogs([])}
            />
          )}
        </main>

        {consoleOpen && activeTab !== "console" && (
          <ConsoleView
            logs={logs}
            taskStatuses={taskStatuses}
            running={running}
            onClearLogs={() => setLogs([])}
            onClose={() => setConsoleOpen(false)}
          />
        )}

        <ActionDock
          tweakCount={selectedTweaks.size}
          bloatCount={selectedBloat.size}
          appCount={selectedApps.size}
          createRestorePoint={createRestorePoint}
          restartExplorer={restartExplorer}
          running={running}
          progress={progress}
          consoleOpen={consoleOpen}
          onToggleRestorePoint={() => setCreateRestorePoint((v) => !v)}
          onToggleRestartExplorer={() => setRestartExplorer((v) => !v)}
          onToggleConsole={() => setConsoleOpen((v) => !v)}
          onExportPs1={() => void handleExportPs1()}
          onRevertSelected={handleRevertSelected}
          onExecute={handleExecuteQueue}
          onCancel={() => void apiCancelExecution()}
        />
      </div>

      {/* Subtle toast notifications */}
      <div className="pointer-events-none fixed bottom-20 right-5 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-md border px-3.5 py-2 text-[12.5px] font-medium shadow-lg backdrop-blur-sm ${
              t.kind === "ok"
                ? "border-[#22C55E]/35 bg-[#121D16]/95 text-[#86EFAC]"
                : t.kind === "warn"
                  ? "border-[#F59E0B]/35 bg-[#1E1A11]/95 text-[#FCD34D]"
                  : "border-[#EF4444]/35 bg-[#201214]/95 text-[#FCA5A5]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
