# Arquitetura — WinForge

O **WinForge** segue uma arquitetura desktop híbrida com **Tauri 2**:

- **Frontend (`src/`):** React 19 + TypeScript + Tailwind CSS v4 (Vite). Gerencia catálogos, seleção da fila de execução, filtros, perfis e renderização do console ao vivo.
- **Backend (`src-tauri/src/`):** Rust nativo responsável por executar PowerShell (`powershell.exe`) e `winget.exe` sem janelas visíveis (`CREATE_NO_WINDOW`), fazer streaming de logs linha a linha via eventos Tauri e gerenciar perfis locais.

---

## Estrutura de Módulos

| Camada | Arquivo | Responsabilidade |
|---|---|---|
| Rust | `src-tauri/src/ps.rs` | Codificação UTF-16LE Base64 (`-EncodedCommand`), execução síncrona (`run_ps_capture`) e streaming (`run_streaming`, `run_ps_streaming`) com suporte a cancelamento via `AtomicBool`. |
| Rust | `src-tauri/src/system.rs` | Diagnóstico de hardware/SO (`get_system_info`), elevação UAC (`relaunch_as_admin`), `create_restore_point`, `restart_explorer` e `run_maintenance_action`. |
| Rust | `src-tauri/src/scanner.rs` | Avaliação em lote do estado atual dos tweaks (`scan_tweak_states`), pacotes AppX instalados (`scan_installed_bloatware`) e apps via `winget list` (`scan_installed_apps`). |
| Rust | `src-tauri/src/runner.rs` | Executor sequencial da fila (`execute_queue`, `cancel_execution`), emitindo eventos `runner:start`, `runner:task-status`, `runner:log` e `runner:finished`. |
| Rust | `src-tauri/src/profiles.rs` | Persistência de perfis em `%APPDATA%\WinForge\profiles\*.json` e exportação de `.ps1` em UTF-8 com BOM na Área de Trabalho. |
| Rust | `src-tauri/src/winget.rs` | Script de diagnóstico/reparo em 3 estágios do Winget (`WINGET_PREPARE_SCRIPT`) e geradores `winget_install_script` / `winget_uninstall_script`. |
| Rust | `src-tauri/src/drivers.rs` | Inventário local de drivers (`scan_hardware_drivers`), pesquisa online via WUA COM API (`scan_driver_updates`) e instalação automática em streaming (`install_driver_updates`). |
| Frontend | `src/data/tweaks.ts` | 55 tweaks com `applyScript`, `revertScript` e `checkScript`. |
| Frontend | `src/data/bloatware.ts` | 33 itens de bloatware com padrões AppX e scripts de remoção. |
| Frontend | `src/data/apps.ts` | 67 aplicativos com IDs verificados do Winget. |
| Frontend | `src/data/presets.ts` | 5 perfis automáticos e gerador de script `.ps1` autônomo. |
| Frontend | `src/components/DriversPage.tsx` | Aba **Drivers** com atualização automática de 1 clique, dispositivos com problema, ferramentas oficiais e inventário local. |
| Frontend | `src/lib/tauri.ts` | Wrapper tipado para `invoke` e `listen` do Tauri 2 (com fallback de prévia web). |

---

## Fluxo de Execução

1. Ao iniciar, o frontend chama `get_system_info`, `scan_tweak_states`, `scan_installed_bloatware` e `scan_installed_apps` (todos somente leitura).
2. O usuário escolhe um perfil pronto ou marca ajustes/bloatware/apps manualmente.
3. Ao clicar em **Aplicar fila**, o frontend monta a lista de `ExecutionTask` e chama `execute_queue`.
4. O backend Rust executa em thread dedicada:
   - Opcionalmente cria um Ponto de Restauração (`Checkpoint-Computer`).
   - Se houver tarefas de app (`app_install` / `app_uninstall`), executa a etapa **Preparar Winget** (`WINGET_PREPARE_SCRIPT`) para validar ou reparar o Instalador de Aplicativo antes de rodar o `winget`.
   - Executa cada tarefa sequencialmente (`powershell.exe` para tweaks/debloat ou `winget.exe` via `Start-Process` para apps), transmitindo cada linha de saída para o **Console**.
   - Opcionalmente reinicia o `explorer.exe` ao final.
5. Ao concluir, o frontend dispara um novo scan para atualizar os indicadores `Ativo no PC` e `Instalado`.
