# WinForge

**WinForge** é um aplicativo desktop nativo para **Windows 10 e Windows 11** construído com **Tauri 2 (Rust) + React 19 + TypeScript + Tailwind CSS v4** para remover bloatware, otimizar desempenho e privacidade, aplicar configurações automáticas (como fundo preto sólido `#000000`) e instalar aplicativos em lote via **Winget**.

---

## Download (Release)

Baixe a versão compilada diretamente na aba **[Releases](../../releases/latest)**:

- **`WinForge_1.1.0_x64-setup.exe`** — Instalador Windows (NSIS, Português-BR)
- **`winforge.exe`** — Executável portátil standalone

---

## Funcionalidades

### 1. Visão Geral & Perfis Automáticos (1 clique)
- Diagnóstico em tempo real do PC: versão/build do Windows, CPU, RAM, GPU, espaço livre em `C:`, plano de energia ativo, status de Administrador e versão do Winget.
- **5 perfis prontos:**
  - *Setup Limpo & Essencial*
  - *Gamer / Baixa Latência*
  - *Privacidade Máxima*
  - *Dev & Criador 3D*
  - *Minimalista Total*
- **Manutenção rápida:** Criar Ponto de Restauração, Reiniciar Explorer, Limpar Temporários (`%TEMP%` e `Windows\Temp`), Flush DNS, Esvaziar Lixeira, `sfc /scannow` e `DISM /RestoreHealth`.

### 2. Aparência e Explorador (20 ajustes)
- **Fundo de tela preto sólido (`#000000`)** aplicado instantaneamente via registro + `SystemParametersInfo` + `SetSysColors` (sem precisar reiniciar).
- Modo escuro total, desativar transparência, menu de contexto clássico (Windows 10), barra de tarefas à esquerda, ocultar Pesquisa/Widgets/Task View/Chat, segundos no relógio, *Finalizar tarefa* na barra, extensões de arquivo, arquivos ocultos, abrir em *Este Computador*, modo compacto, caminho completo na barra de título e animações leves mantendo fontes nítidas (ClearType).

### 3. Privacidade, Telemetria e IA (16 ajustes)
- Desativar Telemetria + `DiagTrack`, Windows Copilot, Windows Recall, pesquisa web (Bing) no menu Iniciar, ID de publicidade, apps patrocinados (`ContentDeliveryManager`), histórico de atividades, solicitações de feedback, WER, localização global, experiências personalizadas, assistência remota, telemetria/segundo plano do Edge, sincronização na nuvem da área de transferência e personalização de digitação.

### 4. Desempenho, Jogos e Sistema (19 ajustes)
- Plano **Desempenho Máximo** (`powercfg`), desativar economia de energia USB/PCIe, Modo Jogo, GameDVR OFF, HAGS ON, otimizações para jogos em janela, aceleração do mouse OFF (1:1), Teclas de Aderência/Filtro OFF, `NetworkThrottlingIndex` + `SystemResponsiveness` + prioridade `Games`, apps em segundo plano OFF, P2P do Windows Update OFF, reinício automático após update OFF, `LongPathsEnabled`, Inicialização Rápida OFF, Hibernação OFF, SysMain/Superfetch (SSD), serviços seguros para Manual, DNS Cloudflare (`1.1.1.1`) e NTFS Last Access.

### 5. Debloat (33 pacotes AppX / Provisioned)
- Detecção automática do que está instalado no PC.
- Categorias: IA/Bing/Notícias, Jogos/Entretenimento, Produtividade Redundante, Comunicação e **Opcional (Avançado)** com avisos explícitos de segurança para **Suíte Xbox** e **OneDrive**.

### 6. Instalador de Aplicativos via Winget (67 apps em 7 categorias)
- Essenciais e Utilitários, Navegadores, Comunicação e Produtividade, Mídia e Entretenimento, Jogos e Monitoramento, Desenvolvimento e 3D, Runtimes e Rede.
- Detecção de apps já instalados (`winget list`) e campo para adicionar qualquer ID Winget personalizado.

### 7. Atualizador Automático de Drivers
- Pesquisa e instala automaticamente **todos os drivers disponíveis online** via API nativa do **Windows Update Agent (WUA)** (`Microsoft.Update.Session`) — sem depender de programas de terceiros.
- Diagnóstico local de dispositivos com problema/sem driver (`Win32_PnPEntity`) e inventário completo de drivers instalados (`Win32_PnPSignedDriver`) com filtro por classe.
- Detecção inteligente de utilitários oficiais do fabricante via Winget (`Intel.IntelDriverAndSupportAssistant`, `Dell.CommandUpdate`, `Lenovo.SystemUpdate`).
- Opção de criar Ponto de Restauração antes da instalação e liberação temporária caso uma política do Windows esteja bloqueando drivers via Windows Update.

### 8. Segurança, Transparência e Exportação `.ps1`
- Botão `</>` em todos os ajustes e itens de debloat para inspecionar o comando PowerShell exato de aplicação e reversão antes de rodar.
- Opção **Ponto de restauração antes** na barra inferior.
- Botão **Reverter** para desfazer ajustes selecionados.
- **Console ao vivo** com streaming de stdout/stderr e cancelamento.
- **Exportar `.ps1`** (UTF-8 com BOM) para rodar em outros PCs recém-formatados.

---

## Windows recém-instalado

Em computadores com o Windows recém-instalado, o **Instalador de Aplicativo** (`Microsoft.DesktopAppInstaller`, que fornece o `winget.exe`) costuma vir em uma versão antiga ou sem dependências registradas, podendo falhar com erro `-1073741819` (`0xC0000005`).

Antes de instalar aplicativos, o WinForge executa automaticamente a etapa **Preparar Winget** (que precisa de internet e pode demorar na primeira execução):

1. Re-registro do pacote `Microsoft.DesktopAppInstaller_8wekyb3d8bbwe`.
2. Reparo oficial via `Repair-WinGetPackageManager` (módulo `Microsoft.WinGet.Client` da PowerShell Gallery).
3. Download das dependências x64 e do `Microsoft.DesktopAppInstaller` diretamente da release oficial `microsoft/winget-cli` no GitHub.

Você também pode disparar esse processo manualmente pelo botão **Reparar / atualizar Winget** na aba **Visão Geral** (Manutenção rápida).

---

## Documentação Adicional

- [Arquitetura do Sistema (`docs/ARCHITECTURE.md`)](docs/ARCHITECTURE.md)
- [Catálogo Completo de Ajustes, Debloat e Apps (`docs/CATALOG.md`)](docs/CATALOG.md)

---

## Como compilar do código-fonte

### Pré-requisitos
- **Node.js** 20+
- **Rust** (stable, `cargo` + `rustc`)
- **Microsoft Edge WebView2** (já incluso no Windows 11)
- **Visual Studio Build Tools** (C++ desktop workload)

### Comandos

```powershell
npm install
npm run build
npm run app:build
```

Para desenvolvimento com hot-reload:

```powershell
npm run app:dev
```
