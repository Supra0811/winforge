import type { TweakItem } from "../types";

export const TWEAKS: TweakItem[] = [
  // =========================================================================
  // APARÊNCIA & EXPLORER (20 tweaks)
  // =========================================================================
  {
    id: "solid_black_wallpaper",
    name: "Fundo de tela preto sólido (#000000)",
    description:
      "Remove a imagem de papel de parede, define a cor sólida preta pura no desktop (ótimo para OLED e foco visual) e aplica na hora sem reiniciar.",
    category: "appearance",
    subcategory: "Visual e Tema",
    risk: "safe",
    requiresAdmin: false,
    highlight: true,
    applyScript: `$ErrorActionPreference = 'Stop'
$desktopKey = 'HKCU:\\Control Panel\\Desktop'
$colorsKey = 'HKCU:\\Control Panel\\Colors'
$explorerKey = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Wallpapers'
if (-not (Test-Path $explorerKey)) { New-Item -Path $explorerKey -Force | Out-Null }
Set-ItemProperty -Path $desktopKey -Name 'WallPaper' -Value '' -Force
Set-ItemProperty -Path $colorsKey -Name 'Background' -Value '0 0 0' -Force
Set-ItemProperty -Path $explorerKey -Name 'BackgroundType' -Value 1 -Type DWord -Force
Remove-ItemProperty -Path $desktopKey -Name 'TranscodedImageCache' -ErrorAction SilentlyContinue
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinForgeWallpaper {
    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
    [DllImport("user32.dll")]
    public static extern bool SetSysColors(int cElements, int[] lpaElements, int[] lpaRgbValues);
}
"@ -ErrorAction SilentlyContinue
[WinForgeWallpaper]::SystemParametersInfo(20, 0, "", 3) | Out-Null
[WinForgeWallpaper]::SetSysColors(1, @(1), @(0)) | Out-Null
Write-Output 'Fundo preto sólido (#000000) aplicado imediatamente.'`,
    revertScript: `$explorerKey = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Wallpapers'
if (-not (Test-Path $explorerKey)) { New-Item -Path $explorerKey -Force | Out-Null }
Set-ItemProperty -Path $explorerKey -Name 'BackgroundType' -Value 0 -Type DWord -Force
$defaultImg = 'C:\\Windows\\Web\\Wallpaper\\Windows\\img0.jpg'
if (-not (Test-Path $defaultImg)) { $defaultImg = 'C:\\Windows\\Web\\Wallpaper\\Windows\\img19.jpg' }
if (Test-Path $defaultImg) {
    Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'WallPaper' -Value $defaultImg -Force
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinForgeWallpaperRevert {
    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
"@ -ErrorAction SilentlyContinue
    [WinForgeWallpaperRevert]::SystemParametersInfo(20, 0, $defaultImg, 3) | Out-Null
}
Write-Output 'Papel de parede padrão restaurado.'`,
    checkScript: `$wp = (Get-ItemProperty 'HKCU:\\Control Panel\\Desktop' -Name 'WallPaper' -ErrorAction SilentlyContinue).WallPaper
$bg = (Get-ItemProperty 'HKCU:\\Control Panel\\Colors' -Name 'Background' -ErrorAction SilentlyContinue).Background
($wp -eq '' -or $null -eq $wp) -and ($bg -eq '0 0 0')`,
  },
  {
    id: "dark_mode",
    name: "Ativar Modo Escuro no sistema e aplicativos",
    description:
      "Ativa o tema escuro tanto para o Windows (barra de tarefas, menus, Configurações) quanto para aplicativos compatíveis.",
    category: "appearance",
    subcategory: "Visual e Tema",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'AppsUseLightTheme' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'SystemUsesLightTheme' -Value 0 -Type DWord -Force
Write-Output 'Modo Escuro ativado.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'AppsUseLightTheme' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'SystemUsesLightTheme' -Value 1 -Type DWord -Force
Write-Output 'Modo Claro restaurado.'`,
    checkScript: `$p = Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize' -ErrorAction SilentlyContinue
$p.AppsUseLightTheme -eq 0 -and $p.SystemUsesLightTheme -eq 0`,
  },
  {
    id: "disable_transparency",
    name: "Desativar efeitos de transparência (Mica/Acrylic)",
    description:
      "Remove a transparência da barra de tarefas, menu Iniciar e janelas, deixando o visual mais sólido e reduzindo uso de GPU.",
    category: "appearance",
    subcategory: "Visual e Tema",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'EnableTransparency' -Value 0 -Type DWord -Force
Write-Output 'Transparência desativada.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize'
Set-ItemProperty -Path $p -Name 'EnableTransparency' -Value 1 -Type DWord -Force
Write-Output 'Transparência reativada.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize' -Name 'EnableTransparency' -ErrorAction SilentlyContinue).EnableTransparency -eq 0`,
  },
  {
    id: "classic_context_menu",
    name: "Menu de contexto clássico (estilo Windows 10)",
    description:
      "Remove a tela resumida \"Mostrar mais opções\" ao clicar com o botão direito no Windows 11, exibindo todas as opções diretamente.",
    category: "appearance",
    subcategory: "Visual e Tema",
    risk: "recommended",
    requiresAdmin: false,
    needsExplorerRestart: true,
    applyScript: `$p = 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name '(default)' -Value '' -Force
Write-Output 'Menu de contexto clássico configurado.'`,
    revertScript: `$p = 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}'
if (Test-Path $p) { Remove-Item -Path $p -Recurse -Force }
Write-Output 'Menu de contexto moderno do Windows 11 restaurado.'`,
    checkScript: `Test-Path 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32'`,
  },
  {
    id: "optimize_visual_effects_keep_fonts",
    name: "Animações leves mantendo fontes nítidas (ClearType)",
    description:
      "Desativa animações desnecessárias de janelas e sombras pesadas para resposta instantânea, mas preserva suavização de fontes e miniaturas.",
    category: "appearance",
    subcategory: "Visual e Tema",
    risk: "recommended",
    requiresAdmin: false,
    needsExplorerRestart: true,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'UserPreferencesMask' -Value ([byte[]](0x90,0x12,0x03,0x80,0x10,0x00,0x00,0x00)) -Type Binary -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'MenuShowDelay' -Value '0' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop\\WindowMetrics' -Name 'MinAnimate' -Value '0' -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarAnimations' -Value 0 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ListviewAlphaSelect' -Value 0 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'IconsOnly' -Value 0 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'FontSmoothing' -Value '2' -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\DWM' -Name 'EnableAeroPeek' -Value 0 -Type DWord -Force
Write-Output 'Efeitos visuais otimizados (fontes nítidas preservadas).'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'MenuShowDelay' -Value '400' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop\\WindowMetrics' -Name 'MinAnimate' -Value '1' -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarAnimations' -Value 1 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ListviewAlphaSelect' -Value 1 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\DWM' -Name 'EnableAeroPeek' -Value 1 -Type DWord -Force
Write-Output 'Animações visuais padrão restauradas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Control Panel\\Desktop' -Name 'MenuShowDelay' -ErrorAction SilentlyContinue).MenuShowDelay -eq '0' -and (Get-ItemProperty 'HKCU:\\Control Panel\\Desktop\\WindowMetrics' -Name 'MinAnimate' -ErrorAction SilentlyContinue).MinAnimate -eq '0'`,
  },
  {
    id: "disable_lockscreen_ads",
    name: "Desativar dicas e anúncios na Tela de Bloqueio",
    description:
      "Remove curiosidades, sugestões e banners promocionais exibidos na tela de bloqueio do Windows.",
    category: "appearance",
    subcategory: "Visual e Tema",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'RotatingLockScreenOverlayEnabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'SubscribedContent-338387Enabled' -Value 0 -Type DWord -Force
Write-Output 'Dicas da tela de bloqueio desativadas.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
Set-ItemProperty -Path $p -Name 'RotatingLockScreenOverlayEnabled' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'SubscribedContent-338387Enabled' -Value 1 -Type DWord -Force
Write-Output 'Dicas da tela de bloqueio reativadas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager' -Name 'RotatingLockScreenOverlayEnabled' -ErrorAction SilentlyContinue).RotatingLockScreenOverlayEnabled -eq 0`,
  },
  {
    id: "taskbar_left",
    name: "Alinhar barra de tarefas à esquerda",
    description:
      "Move o botão Iniciar e os ícones da barra de tarefas do centro para o canto esquerdo (padrão clássico).",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarAl' -Value 0 -Type DWord -Force
Write-Output 'Barra de tarefas alinhada à esquerda.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarAl' -Value 1 -Type DWord -Force
Write-Output 'Barra de tarefas centralizada.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarAl' -ErrorAction SilentlyContinue).TaskbarAl -eq 0`,
  },
  {
    id: "hide_taskbar_search",
    name: "Ocultar caixa de pesquisa da barra de tarefas",
    description:
      "Libera espaço na barra de tarefas ocultando a barra/ícone de pesquisa (a busca continua funcionando ao apertar a tecla Windows).",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'SearchboxTaskbarMode' -Value 0 -Type DWord -Force
Write-Output 'Pesquisa ocultada da barra de tarefas.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search'
Set-ItemProperty -Path $p -Name 'SearchboxTaskbarMode' -Value 2 -Type DWord -Force
Write-Output 'Pesquisa restaurada na barra de tarefas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Name 'SearchboxTaskbarMode' -ErrorAction SilentlyContinue).SearchboxTaskbarMode -eq 0`,
  },
  {
    id: "hide_task_view",
    name: "Ocultar botão Visão de Tarefas",
    description:
      "Remove o botão de múltiplas áreas de trabalho da barra de tarefas (atalho Win+Tab continua ativo).",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowTaskViewButton' -Value 0 -Type DWord -Force
Write-Output 'Botão Visão de Tarefas ocultado.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowTaskViewButton' -Value 1 -Type DWord -Force
Write-Output 'Botão Visão de Tarefas exibido.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowTaskViewButton' -ErrorAction SilentlyContinue).ShowTaskViewButton -eq 0`,
  },
  {
    id: "disable_widgets",
    name: "Desativar e ocultar Widgets / Notícias",
    description:
      "Remove o painel de Widgets e Notícias da barra de tarefas e bloqueia o serviço de feeds em segundo plano.",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarDa' -Value 0 -Type DWord -Force
$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Dsh'
if (-not (Test-Path $pol)) { New-Item -Path $pol -Force | Out-Null }
Set-ItemProperty -Path $pol -Name 'AllowNewsAndInterests' -Value 0 -Type DWord -Force
Write-Output 'Widgets e Notícias desativados.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarDa' -Value 1 -Type DWord -Force
$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Dsh'
if (Test-Path $pol) { Remove-ItemProperty -Path $pol -Name 'AllowNewsAndInterests' -ErrorAction SilentlyContinue }
Write-Output 'Widgets reativados.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarDa' -ErrorAction SilentlyContinue).TaskbarDa -eq 0 -or (Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Dsh' -Name 'AllowNewsAndInterests' -ErrorAction SilentlyContinue).AllowNewsAndInterests -eq 0`,
  },
  {
    id: "hide_taskbar_chat",
    name: "Ocultar ícone de Chat (Teams pessoal)",
    description:
      "Remove o ícone de Chat / Microsoft Teams da barra de tarefas.",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarMn' -Value 0 -Type DWord -Force
Write-Output 'Ícone de Chat ocultado.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarMn' -Value 1 -Type DWord -Force
Write-Output 'Ícone de Chat restaurado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'TaskbarMn' -ErrorAction SilentlyContinue).TaskbarMn -eq 0`,
  },
  {
    id: "show_clock_seconds",
    name: "Mostrar segundos no relógio da barra",
    description:
      "Exibe os segundos diretamente no relógio do canto inferior direito (HH:mm:ss).",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowSecondsInSystemClock' -Value 1 -Type DWord -Force
Write-Output 'Segundos ativados no relógio.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowSecondsInSystemClock' -Value 0 -Type DWord -Force
Write-Output 'Segundos desativados no relógio.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowSecondsInSystemClock' -ErrorAction SilentlyContinue).ShowSecondsInSystemClock -eq 1`,
  },
  {
    id: "taskbar_end_task",
    name: "Ativar opção \"Finalizar tarefa\" na barra",
    description:
      "Adiciona o botão \"Finalizar tarefa\" ao clicar com o botão direito em qualquer app na barra de tarefas (sem abrir o Gerenciador).",
    category: "appearance",
    subcategory: "Barra de Tarefas",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'TaskbarEndTask' -Value 1 -Type DWord -Force
Write-Output 'Finalizar tarefa habilitado na barra de tarefas.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings'
if (Test-Path $p) { Set-ItemProperty -Path $p -Name 'TaskbarEndTask' -Value 0 -Type DWord -Force }
Write-Output 'Finalizar tarefa desabilitado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings' -Name 'TaskbarEndTask' -ErrorAction SilentlyContinue).TaskbarEndTask -eq 1`,
  },
  {
    id: "show_file_extensions",
    name: "Mostrar extensões de arquivo (.exe, .pdf, .zip)",
    description:
      "Exibe sempre a extensão real dos arquivos no Explorador, essencial para produtividade e segurança contra arquivos falsos.",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -Value 0 -Type DWord -Force
Write-Output 'Extensões de arquivo visíveis.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -Value 1 -Type DWord -Force
Write-Output 'Extensões de arquivo ocultadas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -ErrorAction SilentlyContinue).HideFileExt -eq 0`,
  },
  {
    id: "show_hidden_files",
    name: "Mostrar arquivos e pastas ocultos",
    description:
      "Exibe pastas de sistema e configuração como AppData diretamente no Explorador de Arquivos.",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'Hidden' -Value 1 -Type DWord -Force
Write-Output 'Arquivos ocultos visíveis.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'Hidden' -Value 2 -Type DWord -Force
Write-Output 'Arquivos ocultos escondidos.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'Hidden' -ErrorAction SilentlyContinue).Hidden -eq 1`,
  },
  {
    id: "explorer_open_this_pc",
    name: "Abrir o Explorador em \"Este Computador\"",
    description:
      "Faz o Win+E abrir diretamente na tela de discos e pastas em vez de \"Início\" / Acesso Rápido.",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'LaunchTo' -Value 1 -Type DWord -Force
Write-Output 'Explorador configurado para abrir em Este Computador.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'LaunchTo' -Value 2 -Type DWord -Force
Write-Output 'Explorador restaurado para abrir em Início.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'LaunchTo' -ErrorAction SilentlyContinue).LaunchTo -eq 1`,
  },
  {
    id: "disable_recent_files",
    name: "Ocultar arquivos e pastas recentes no Início",
    description:
      "Impede o Explorador de listar automaticamente arquivos usados recentemente e pastas frequentes.",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer'
Set-ItemProperty -Path $p -Name 'ShowRecent' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'ShowFrequent' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'ShowCloudFilesInQuickAccess' -Value 0 -Type DWord -Force
Write-Output 'Recentes e frequentes ocultados.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer'
Set-ItemProperty -Path $p -Name 'ShowRecent' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'ShowFrequent' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'ShowCloudFilesInQuickAccess' -Value 1 -Type DWord -Force
Write-Output 'Recentes e frequentes restaurados.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer' -Name 'ShowRecent' -ErrorAction SilentlyContinue).ShowRecent -eq 0`,
  },
  {
    id: "explorer_compact_mode",
    name: "Ativar modo compacto no Explorador",
    description:
      "Reduz o espaçamento vertical entre arquivos e pastas, mostrando muito mais itens por tela.",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'UseCompactMode' -Value 1 -Type DWord -Force
Write-Output 'Modo compacto ativado.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'UseCompactMode' -Value 0 -Type DWord -Force
Write-Output 'Espaçamento padrão restaurado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'UseCompactMode' -ErrorAction SilentlyContinue).UseCompactMode -eq 1`,
  },
  {
    id: "show_full_path_titlebar",
    name: "Mostrar caminho completo na barra de título",
    description:
      "Exibe o endereço completo da pasta (ex.: C:\\Users\\Nome\\Documentos) na barra de título do Explorador.",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\CabinetState'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'FullPath' -Value 1 -Type DWord -Force
Write-Output 'Caminho completo habilitado na barra de título.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\CabinetState'
if (Test-Path $p) { Set-ItemProperty -Path $p -Name 'FullPath' -Value 0 -Type DWord -Force }
Write-Output 'Caminho completo desabilitado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\CabinetState' -Name 'FullPath' -ErrorAction SilentlyContinue).FullPath -eq 1`,
  },
  {
    id: "disable_snap_assist",
    name: "Desativar menu de Snap Assist ao arrastar janelas",
    description:
      "Impede o popup automático de layouts de tela no topo ao arrastar janelas (Win+Setas continua funcionando).",
    category: "appearance",
    subcategory: "Explorador de Arquivos",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'EnableSnapBar' -Value 0 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'EnableSnapAssistFlyout' -Value 0 -Type DWord -Force
Write-Output 'Popup de Snap Assist desativado.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'EnableSnapBar' -Value 1 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'EnableSnapAssistFlyout' -Value 1 -Type DWord -Force
Write-Output 'Popup de Snap Assist reativado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'EnableSnapBar' -ErrorAction SilentlyContinue).EnableSnapBar -eq 0`,
  },

  // =========================================================================
  // PRIVACIDADE, TELEMETRIA & IA (16 tweaks)
  // =========================================================================
  {
    id: "disable_telemetry",
    name: "Desativar Telemetria e serviço DiagTrack",
    description:
      "Reduz a coleta de dados de diagnóstico ao mínimo permitido e desativa os serviços DiagTrack e dmwappushservice.",
    category: "privacy",
    subcategory: "Telemetria e Dados",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'AllowTelemetry' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'DoNotShowFeedbackNotifications' -Value 1 -Type DWord -Force
foreach ($svc in @('DiagTrack', 'dmwappushservice')) {
    if (Get-Service -Name $svc -ErrorAction SilentlyContinue) {
        Stop-Service -Name $svc -Force -ErrorAction SilentlyContinue
        Set-Service -Name $svc -StartupType Disabled -ErrorAction SilentlyContinue
    }
}
Write-Output 'Telemetria e serviço DiagTrack desativados.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'AllowTelemetry' -ErrorAction SilentlyContinue }
if (Get-Service -Name 'DiagTrack' -ErrorAction SilentlyContinue) {
    Set-Service -Name 'DiagTrack' -StartupType Automatic -ErrorAction SilentlyContinue
    Start-Service -Name 'DiagTrack' -ErrorAction SilentlyContinue
}
Write-Output 'Telemetria restaurada para padrão.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Name 'AllowTelemetry' -ErrorAction SilentlyContinue).AllowTelemetry -eq 0`,
  },
  {
    id: "disable_copilot",
    name: "Desativar Windows Copilot",
    description:
      "Bloqueia o Copilot via política do sistema e do usuário e oculta o botão da barra de tarefas.",
    category: "privacy",
    subcategory: "Recursos de IA",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `foreach ($root in @('HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot', 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot')) {
    if (-not (Test-Path $root)) { New-Item -Path $root -Force | Out-Null }
    Set-ItemProperty -Path $root -Name 'TurnOffWindowsCopilot' -Value 1 -Type DWord -Force
}
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowCopilotButton' -Value 0 -Type DWord -Force
Write-Output 'Windows Copilot desativado.'`,
    revertScript: `foreach ($root in @('HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot', 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot')) {
    if (Test-Path $root) { Remove-ItemProperty -Path $root -Name 'TurnOffWindowsCopilot' -ErrorAction SilentlyContinue }
}
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowCopilotButton' -Value 1 -Type DWord -Force
Write-Output 'Windows Copilot reativado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot' -Name 'TurnOffWindowsCopilot' -ErrorAction SilentlyContinue).TurnOffWindowsCopilot -eq 1 -or (Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot' -Name 'TurnOffWindowsCopilot' -ErrorAction SilentlyContinue).TurnOffWindowsCopilot -eq 1`,
  },
  {
    id: "disable_recall",
    name: "Bloquear Windows Recall (capturas de IA)",
    description:
      "Impede o Windows Recall de salvar snapshots da tela via política de registro e desabilita o recurso opcional se presente.",
    category: "privacy",
    subcategory: "Recursos de IA",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `foreach ($root in @('HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI', 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsAI')) {
    if (-not (Test-Path $root)) { New-Item -Path $root -Force | Out-Null }
    Set-ItemProperty -Path $root -Name 'AllowRecallEnablement' -Value 0 -Type DWord -Force
    Set-ItemProperty -Path $root -Name 'DisableAIDataAnalysis' -Value 1 -Type DWord -Force
}
Disable-WindowsOptionalFeature -Online -FeatureName 'Recall' -NoRestart -ErrorAction SilentlyContinue | Out-Null
Write-Output 'Windows Recall bloqueado.'`,
    revertScript: `foreach ($root in @('HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI', 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsAI')) {
    if (Test-Path $root) {
        Remove-ItemProperty -Path $root -Name 'AllowRecallEnablement' -ErrorAction SilentlyContinue
        Remove-ItemProperty -Path $root -Name 'DisableAIDataAnalysis' -ErrorAction SilentlyContinue
    }
}
Write-Output 'Política de bloqueio do Recall removida.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI' -Name 'AllowRecallEnablement' -ErrorAction SilentlyContinue).AllowRecallEnablement -eq 0`,
  },
  {
    id: "disable_bing_search",
    name: "Desativar pesquisa web (Bing) no menu Iniciar",
    description:
      "Torna a busca do menu Iniciar instantânea e 100% local, sem enviar o que você digita para o Bing.",
    category: "privacy",
    subcategory: "Telemetria e Dados",
    risk: "safe",
    requiresAdmin: false,
    needsExplorerRestart: true,
    applyScript: `$p = 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'DisableSearchBoxSuggestions' -Value 1 -Type DWord -Force
$s = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search'
if (-not (Test-Path $s)) { New-Item -Path $s -Force | Out-Null }
Set-ItemProperty -Path $s -Name 'BingSearchEnabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $s -Name 'CortanaConsent' -Value 0 -Type DWord -Force
Write-Output 'Pesquisa Bing no Iniciar desativada.'`,
    revertScript: `$p = 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'DisableSearchBoxSuggestions' -ErrorAction SilentlyContinue }
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Name 'BingSearchEnabled' -Value 1 -Type DWord -Force
Write-Output 'Pesquisa Bing restaurada.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Name 'DisableSearchBoxSuggestions' -ErrorAction SilentlyContinue).DisableSearchBoxSuggestions -eq 1`,
  },
  {
    id: "disable_advertising_id",
    name: "Desativar ID de publicidade",
    description:
      "Impede que aplicativos usem um identificador único do seu PC para exibir anúncios direcionados.",
    category: "privacy",
    subcategory: "Anúncios e Sugestões",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'Enabled' -Value 0 -Type DWord -Force
Write-Output 'ID de publicidade desativado.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo'
Set-ItemProperty -Path $p -Name 'Enabled' -Value 1 -Type DWord -Force
Write-Output 'ID de publicidade reativado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo' -Name 'Enabled' -ErrorAction SilentlyContinue).Enabled -eq 0`,
  },
  {
    id: "disable_consumer_features_ads",
    name: "Bloquear apps patrocinados e sugestões automáticas",
    description:
      "Evita que o Windows instale jogos/apps patrocinados silenciosamente e remove sugestões do menu Iniciar e Configurações.",
    category: "privacy",
    subcategory: "Anúncios e Sugestões",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$cdm = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
if (-not (Test-Path $cdm)) { New-Item -Path $cdm -Force | Out-Null }
foreach ($k in @(
    'SilentInstalledAppsEnabled', 'SystemPaneSuggestionsEnabled',
    'SoftLandingEnabled', 'OemPreInstalledAppsEnabled',
    'PreInstalledAppsEnabled', 'PreInstalledAppsEverEnabled',
    'ContentDeliveryAllowed', 'SubscribedContent-338388Enabled',
    'SubscribedContent-338389Enabled', 'SubscribedContent-338393Enabled',
    'SubscribedContent-353694Enabled', 'SubscribedContent-353696Enabled',
    'SubscribedContent-310093Enabled'
)) {
    Set-ItemProperty -Path $cdm -Name $k -Value 0 -Type DWord -Force
}
$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\CloudContent'
if (-not (Test-Path $pol)) { New-Item -Path $pol -Force | Out-Null }
Set-ItemProperty -Path $pol -Name 'DisableWindowsConsumerFeatures' -Value 1 -Type DWord -Force
Write-Output 'Apps patrocinados e sugestões bloqueados.'`,
    revertScript: `$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\CloudContent'
if (Test-Path $pol) { Remove-ItemProperty -Path $pol -Name 'DisableWindowsConsumerFeatures' -ErrorAction SilentlyContinue }
$cdm = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
Set-ItemProperty -Path $cdm -Name 'SilentInstalledAppsEnabled' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $cdm -Name 'SystemPaneSuggestionsEnabled' -Value 1 -Type DWord -Force
Write-Output 'Sugestões restauradas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager' -Name 'SilentInstalledAppsEnabled' -ErrorAction SilentlyContinue).SilentInstalledAppsEnabled -eq 0`,
  },
  {
    id: "disable_activity_history",
    name: "Desativar Histórico de Atividades",
    description:
      "Impede o Windows de registrar e enviar para a nuvem o histórico de aplicativos e arquivos abertos.",
    category: "privacy",
    subcategory: "Telemetria e Dados",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'EnableActivityFeed' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'PublishUserActivities' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'UploadUserActivities' -Value 0 -Type DWord -Force
Write-Output 'Histórico de atividades desativado.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System'
if (Test-Path $p) {
    Remove-ItemProperty -Path $p -Name 'EnableActivityFeed' -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path $p -Name 'PublishUserActivities' -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path $p -Name 'UploadUserActivities' -ErrorAction SilentlyContinue
}
Write-Output 'Histórico de atividades restaurado.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' -Name 'PublishUserActivities' -ErrorAction SilentlyContinue).PublishUserActivities -eq 0`,
  },
  {
    id: "disable_feedback",
    name: "Desativar solicitações de feedback da Microsoft",
    description:
      "Silencia popups pedindo avaliação do Windows.",
    category: "privacy",
    subcategory: "Anúncios e Sugestões",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Siuf\\Rules'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'NumberOfSIUFInPeriod' -Value 0 -Type DWord -Force
Remove-ItemProperty -Path $p -Name 'PeriodInNanoSeconds' -ErrorAction SilentlyContinue
Write-Output 'Solicitações de feedback desativadas.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Siuf\\Rules'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'NumberOfSIUFInPeriod' -ErrorAction SilentlyContinue }
Write-Output 'Solicitações de feedback restauradas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Siuf\\Rules' -Name 'NumberOfSIUFInPeriod' -ErrorAction SilentlyContinue).NumberOfSIUFInPeriod -eq 0`,
  },
  {
    id: "disable_app_launch_tracking",
    name: "Desativar rastreamento de abertura de apps",
    description:
      "Impede o Windows de monitorar quais programas você mais abre para montar sugestões no menu Iniciar.",
    category: "privacy",
    subcategory: "Telemetria e Dados",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced'
Set-ItemProperty -Path $p -Name 'Start_TrackProgs' -Value 0 -Type DWord -Force
Write-Output 'Rastreamento de abertura de apps desativado.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced'
Set-ItemProperty -Path $p -Name 'Start_TrackProgs' -Value 1 -Type DWord -Force
Write-Output 'Rastreamento restaurado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'Start_TrackProgs' -ErrorAction SilentlyContinue).Start_TrackProgs -eq 0`,
  },
  {
    id: "disable_wer",
    name: "Desativar Relatório de Erros do Windows (WER)",
    description:
      "Impede o envio automático de relatórios de travamento e despejos de memória para a Microsoft.",
    category: "privacy",
    subcategory: "Telemetria e Dados",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Error Reporting'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'Disabled' -Value 1 -Type DWord -Force
Write-Output 'Relatório de Erros desativado.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Error Reporting'
if (Test-Path $p) { Set-ItemProperty -Path $p -Name 'Disabled' -Value 0 -Type DWord -Force }
Write-Output 'Relatório de Erros reativado.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\Windows Error Reporting' -Name 'Disabled' -ErrorAction SilentlyContinue).Disabled -eq 1`,
  },
  {
    id: "disable_location",
    name: "Desativar serviço de localização global",
    description:
      "Bloqueia o acesso de apps e do sistema à sua localização geográfica.",
    category: "privacy",
    subcategory: "Permissões",
    risk: "advanced",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\LocationAndSensors'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'DisableLocation' -Value 1 -Type DWord -Force
Write-Output 'Localização global desativada.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\LocationAndSensors'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'DisableLocation' -ErrorAction SilentlyContinue }
Write-Output 'Localização global restaurada.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\LocationAndSensors' -Name 'DisableLocation' -ErrorAction SilentlyContinue).DisableLocation -eq 1`,
  },
  {
    id: "disable_tailored_experiences",
    name: "Desativar experiências personalizadas",
    description:
      "Impede que dados de diagnóstico sejam usados para personalizar dicas, anúncios e recomendações.",
    category: "privacy",
    subcategory: "Anúncios e Sugestões",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Privacy'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'TailoredExperiencesWithDiagnosticDataEnabled' -Value 0 -Type DWord -Force
Write-Output 'Experiências personalizadas desativadas.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Privacy'
Set-ItemProperty -Path $p -Name 'TailoredExperiencesWithDiagnosticDataEnabled' -Value 1 -Type DWord -Force
Write-Output 'Experiências personalizadas reativadas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Privacy' -Name 'TailoredExperiencesWithDiagnosticDataEnabled' -ErrorAction SilentlyContinue).TailoredExperiencesWithDiagnosticDataEnabled -eq 0`,
  },
  {
    id: "disable_remote_assistance",
    name: "Desativar Assistência Remota do Windows",
    description:
      "Fecha a superfície de ataque de convites de assistência remota não utilizados.",
    category: "privacy",
    subcategory: "Permissões",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Remote Assistance' -Name 'fAllowToGetHelp' -Value 0 -Type DWord -Force
Write-Output 'Assistência remota desativada.'`,
    revertScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Remote Assistance' -Name 'fAllowToGetHelp' -Value 1 -Type DWord -Force
Write-Output 'Assistência remota reativada.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Remote Assistance' -Name 'fAllowToGetHelp' -ErrorAction SilentlyContinue).fAllowToGetHelp -eq 0`,
  },
  {
    id: "debloat_edge_telemetry",
    name: "Reduzir telemetria, Copilot e segundo plano do Edge",
    description:
      "Impede o Microsoft Edge de rodar em segundo plano, desativa pré-inicialização (Startup Boost) e oculta recomendações/Copilot no navegador.",
    category: "privacy",
    subcategory: "Telemetria e Dados",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'StartupBoostEnabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'BackgroundModeEnabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'HubsSidebarEnabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'MetricsReportingEnabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'DiagnosticData' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'NewTabPageContentEnabled' -Value 0 -Type DWord -Force
Write-Output 'Telemetria e modo segundo plano do Edge desativados.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge'
if (Test-Path $p) {
    foreach ($n in @('StartupBoostEnabled','BackgroundModeEnabled','HubsSidebarEnabled','MetricsReportingEnabled','DiagnosticData','NewTabPageContentEnabled')) {
        Remove-ItemProperty -Path $p -Name $n -ErrorAction SilentlyContinue
    }
}
Write-Output 'Configurações padrão do Edge restauradas.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' -Name 'BackgroundModeEnabled' -ErrorAction SilentlyContinue).BackgroundModeEnabled -eq 0`,
  },
  {
    id: "disable_clipboard_cloud_sync",
    name: "Bloquear sincronização na nuvem da Área de Transferência",
    description:
      "Mantém o que você copia (Ctrl+C) apenas no seu PC local, mantendo o histórico local Win+V disponível.",
    category: "privacy",
    subcategory: "Permissões",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'AllowCrossDeviceClipboard' -Value 0 -Type DWord -Force
Write-Output 'Sincronização em nuvem da área de transferência bloqueada.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'AllowCrossDeviceClipboard' -ErrorAction SilentlyContinue }
Write-Output 'Sincronização em nuvem restaurada.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' -Name 'AllowCrossDeviceClipboard' -ErrorAction SilentlyContinue).AllowCrossDeviceClipboard -eq 0`,
  },
  {
    id: "disable_input_personalization",
    name: "Desativar personalização de digitação e tinta",
    description:
      "Impede o Windows de enviar padrões de digitação e voz para melhorar dicionários online.",
    category: "privacy",
    subcategory: "Permissões",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\InputPersonalization'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'RestrictImplicitInkCollection' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'RestrictImplicitTextCollection' -Value 1 -Type DWord -Force
$t = 'HKCU:\\Software\\Microsoft\\InputPersonalization\\TrainedDataStore'
if (-not (Test-Path $t)) { New-Item -Path $t -Force | Out-Null }
Set-ItemProperty -Path $t -Name 'HarvestContacts' -Value 0 -Type DWord -Force
Write-Output 'Coleta de digitação e tinta desativada.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\InputPersonalization'
Set-ItemProperty -Path $p -Name 'RestrictImplicitInkCollection' -Value 0 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'RestrictImplicitTextCollection' -Value 0 -Type DWord -Force
Write-Output 'Personalização de digitação restaurada.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\InputPersonalization' -Name 'RestrictImplicitTextCollection' -ErrorAction SilentlyContinue).RestrictImplicitTextCollection -eq 1`,
  },

  // =========================================================================
  // DESEMPENHO, JOGOS & SISTEMA (19 tweaks)
  // =========================================================================
  {
    id: "ultimate_performance_plan",
    name: "Ativar plano de energia Desempenho Máximo",
    description:
      "Desbloqueia e ativa o plano Ultimate Performance da Microsoft para resposta máxima de CPU sem micro-pausas (ideal para desktop).",
    category: "performance",
    subcategory: "Energia e CPU",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$existing = powercfg /list | Select-String -Pattern 'e9a42b02-d5df-448d-aa00-03f14749eb61|Desempenho Máximo|Ultimate Performance'
if (-not $existing) {
    $out = powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 2>&1 | Out-String
} else {
    $out = $existing | Select-Object -First 1 | Out-String
}
if ($out -match '([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})') {
    $guid = $Matches[1]
    powercfg /setactive $guid
    Write-Output "Plano Desempenho Máximo ativado ($guid)."
} else {
    powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
    Write-Output 'Plano Alto Desempenho ativado (fallback).'
}`,
    revertScript: `powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
Write-Output 'Plano Equilibrado restaurado.'`,
    checkScript: `$s = (powercfg /getactivescheme 2>$null) | Out-String
$s -match 'Ultimate|Desempenho M|Alto Desempenho|High performance|e9a42b02|8c5e7fda'`,
  },
  {
    id: "disable_usb_pcie_powersave",
    name: "Desativar economia de energia USB e PCIe",
    description:
      "Impede suspensão seletiva de portas USB e Link State Power Management no PCIe, evitando lag ou desconexão de periféricos/GPU.",
    category: "performance",
    subcategory: "Energia e CPU",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `powercfg /SETACVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
powercfg /SETACVALUEINDEX SCHEME_CURRENT 501a4d13-42af-4429-9fd1-a8218c268e20 ee12f906-d277-404b-b6da-e5fa1a576df5 0
powercfg /SETACTIVE SCHEME_CURRENT
Write-Output 'Economia de energia USB e PCIe desativada na tomada.'`,
    revertScript: `powercfg /SETACVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 1
powercfg /SETACVALUEINDEX SCHEME_CURRENT 501a4d13-42af-4429-9fd1-a8218c268e20 ee12f906-d277-404b-b6da-e5fa1a576df5 1
powercfg /SETACTIVE SCHEME_CURRENT
Write-Output 'Economia de energia USB e PCIe restaurada.'`,
    checkScript: `$q = (powercfg /query SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 2>$null) | Out-String
$q -match 'AC Power Setting Index:\s*0x00000000' -or $q -match 'corrente alternada:\s*0x00000000'`,
  },
  {
    id: "enable_game_mode",
    name: "Ativar Modo Jogo do Windows",
    description:
      "Prioriza recursos de CPU/GPU para jogos em foco e impede atualizações/reinícios enquanto você joga.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\GameBar'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'AllowAutoGameMode' -Value 1 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'AutoGameModeEnabled' -Value 1 -Type DWord -Force
Write-Output 'Modo Jogo ativado.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\GameBar'
Set-ItemProperty -Path $p -Name 'AutoGameModeEnabled' -Value 0 -Type DWord -Force
Write-Output 'Modo Jogo desativado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\GameBar' -Name 'AutoGameModeEnabled' -ErrorAction SilentlyContinue).AutoGameModeEnabled -eq 1`,
  },
  {
    id: "disable_gamedvr",
    name: "Desativar gravação em segundo plano (GameDVR)",
    description:
      "Elimina o buffer contínuo de gravação do Xbox Game Bar que consome CPU, GPU e disco durante jogos.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$gc = 'HKCU:\\System\\GameConfigStore'
if (-not (Test-Path $gc)) { New-Item -Path $gc -Force | Out-Null }
Set-ItemProperty -Path $gc -Name 'GameDVR_Enabled' -Value 0 -Type DWord -Force
$gd = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR'
if (-not (Test-Path $gd)) { New-Item -Path $gd -Force | Out-Null }
Set-ItemProperty -Path $gd -Name 'AppCaptureEnabled' -Value 0 -Type DWord -Force
$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR'
if (-not (Test-Path $pol)) { New-Item -Path $pol -Force | Out-Null }
Set-ItemProperty -Path $pol -Name 'AllowGameDVR' -Value 0 -Type DWord -Force
Write-Output 'GameDVR em segundo plano desativado.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -Value 1 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\GameDVR' -Name 'AppCaptureEnabled' -Value 1 -Type DWord -Force
$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR'
if (Test-Path $pol) { Remove-ItemProperty -Path $pol -Name 'AllowGameDVR' -ErrorAction SilentlyContinue }
Write-Output 'GameDVR reativado.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\System\\GameConfigStore' -Name 'GameDVR_Enabled' -ErrorAction SilentlyContinue).GameDVR_Enabled -eq 0`,
  },
  {
    id: "enable_hags",
    name: "Ativar HAGS (Agendamento de GPU por Hardware)",
    description:
      "Permite que a placa de vídeo gerencie sua própria fila de VRAM (obrigatório para DLSS Frame Generation). Requer reinício.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "recommended",
    requiresAdmin: true,
    needsReboot: true,
    applyScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' -Name 'HwSchMode' -Value 2 -Type DWord -Force
Write-Output 'HAGS ativado (reinicie o PC para aplicar).'`,
    revertScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' -Name 'HwSchMode' -Value 1 -Type DWord -Force
Write-Output 'HAGS desativado (reinicie o PC para aplicar).'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' -Name 'HwSchMode' -ErrorAction SilentlyContinue).HwSchMode -eq 2`,
  },
  {
    id: "enable_windowed_game_opt",
    name: "Ativar otimizações para jogos em janela",
    description:
      "Habilita Flip Model moderno para jogos DX10/DX11 em modo janela/sem bordas, reduzindo latência e liberando Auto HDR/VRR.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\DirectX\\UserGpuPreferences'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
$cur = (Get-ItemProperty -Path $p -Name 'DirectXUserGlobalSettings' -ErrorAction SilentlyContinue).DirectXUserGlobalSettings
if ([string]::IsNullOrEmpty($cur)) {
    $val = 'SwapEffectUpgradeEnable=1;'
} elseif ($cur -match 'SwapEffectUpgradeEnable=') {
    $val = $cur -replace 'SwapEffectUpgradeEnable=\\d+', 'SwapEffectUpgradeEnable=1'
} else {
    $val = "$cur;SwapEffectUpgradeEnable=1;" -replace ';;+', ';'
}
Set-ItemProperty -Path $p -Name 'DirectXUserGlobalSettings' -Value $val -Force
Write-Output 'Otimizações para jogos em janela ativadas.'`,
    revertScript: `$p = 'HKCU:\\Software\\Microsoft\\DirectX\\UserGpuPreferences'
$cur = (Get-ItemProperty -Path $p -Name 'DirectXUserGlobalSettings' -ErrorAction SilentlyContinue).DirectXUserGlobalSettings
if ($cur -match 'SwapEffectUpgradeEnable=') {
    $val = $cur -replace 'SwapEffectUpgradeEnable=\\d+', 'SwapEffectUpgradeEnable=0'
    Set-ItemProperty -Path $p -Name 'DirectXUserGlobalSettings' -Value $val -Force
}
Write-Output 'Otimizações para jogos em janela desativadas.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\DirectX\\UserGpuPreferences' -Name 'DirectXUserGlobalSettings' -ErrorAction SilentlyContinue).DirectXUserGlobalSettings -match 'SwapEffectUpgradeEnable=1'`,
  },
  {
    id: "disable_mouse_acceleration",
    name: "Desativar aceleração do mouse (1:1 preciso)",
    description:
      "Desmarca \"Aprimorar precisão do ponteiro\" para resposta linear e previsível em jogos FPS e trabalhos de precisão.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseSpeed' -Value '0' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold1' -Value '0' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold2' -Value '0' -Force
Write-Output 'Aceleração do mouse desativada (faça logoff/reinicie se necessário).'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseSpeed' -Value '1' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold1' -Value '6' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Mouse' -Name 'MouseThreshold2' -Value '10' -Force
Write-Output 'Aceleração do mouse restaurada.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Control Panel\\Mouse' -Name 'MouseSpeed' -ErrorAction SilentlyContinue).MouseSpeed -eq '0'`,
  },
  {
    id: "disable_sticky_filter_keys",
    name: "Desativar atalho de Teclas de Aderência e Filtro",
    description:
      "Impede o popup incômodo ao apertar Shift 5 vezes durante jogos ou trabalho.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "safe",
    requiresAdmin: false,
    applyScript: `Set-ItemProperty -Path 'HKCU:\\Control Panel\\Accessibility\\StickyKeys' -Name 'Flags' -Value '506' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Accessibility\\Keyboard Response' -Name 'Flags' -Value '122' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Accessibility\\ToggleKeys' -Name 'Flags' -Value '58' -Force
Write-Output 'Atalhos de Teclas de Aderência/Filtro/Alternância desativados.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Control Panel\\Accessibility\\StickyKeys' -Name 'Flags' -Value '510' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Accessibility\\Keyboard Response' -Name 'Flags' -Value '126' -Force
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Accessibility\\ToggleKeys' -Name 'Flags' -Value '62' -Force
Write-Output 'Atalhos de acessibilidade restaurados.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Control Panel\\Accessibility\\StickyKeys' -Name 'Flags' -ErrorAction SilentlyContinue).Flags -eq '506'`,
  },
  {
    id: "optimize_network_multimedia_priority",
    name: "Otimizar rede e prioridade multimídia / Jogos",
    description:
      "Define NetworkThrottlingIndex = FFFFFFFF, SystemResponsiveness = 10 e eleva prioridade de GPU/CPU na tarefa Games.",
    category: "performance",
    subcategory: "Jogos e Latência",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile'
Set-ItemProperty -Path $p -Name 'NetworkThrottlingIndex' -Value 0xffffffff -Type DWord -Force
Set-ItemProperty -Path $p -Name 'SystemResponsiveness' -Value 10 -Type DWord -Force
$g = "$p\\Tasks\\Games"
if (-not (Test-Path $g)) { New-Item -Path $g -Force | Out-Null }
Set-ItemProperty -Path $g -Name 'GPU Priority' -Value 8 -Type DWord -Force
Set-ItemProperty -Path $g -Name 'Priority' -Value 6 -Type DWord -Force
Set-ItemProperty -Path $g -Name 'Scheduling Category' -Value 'High' -Force
Write-Output 'Throttling de rede desativado e prioridade de jogos ajustada.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile'
Set-ItemProperty -Path $p -Name 'NetworkThrottlingIndex' -Value 10 -Type DWord -Force
Set-ItemProperty -Path $p -Name 'SystemResponsiveness' -Value 20 -Type DWord -Force
$g = "$p\\Tasks\\Games"
if (Test-Path $g) {
    Set-ItemProperty -Path $g -Name 'GPU Priority' -Value 8 -Type DWord -Force
    Set-ItemProperty -Path $g -Name 'Priority' -Value 2 -Type DWord -Force
    Set-ItemProperty -Path $g -Name 'Scheduling Category' -Value 'Medium' -Force
}
Write-Output 'Configurações padrão de SystemProfile restauradas.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' -Name 'SystemResponsiveness' -ErrorAction SilentlyContinue).SystemResponsiveness -le 10`,
  },
  {
    id: "disable_background_apps",
    name: "Desativar apps UWP em segundo plano",
    description:
      "Impede aplicativos da Microsoft Store de consumir RAM e CPU quando fechados.",
    category: "performance",
    subcategory: "Sistema e Serviços",
    risk: "recommended",
    requiresAdmin: false,
    applyScript: `$p = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'GlobalUserDisabled' -Value 1 -Type DWord -Force
$s = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search'
if (-not (Test-Path $s)) { New-Item -Path $s -Force | Out-Null }
Set-ItemProperty -Path $s -Name 'BackgroundAppGlobalToggle' -Value 0 -Type DWord -Force
Write-Output 'Apps em segundo plano desativados.'`,
    revertScript: `Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' -Name 'GlobalUserDisabled' -Value 0 -Type DWord -Force
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' -Name 'BackgroundAppGlobalToggle' -Value 1 -Type DWord -Force
Write-Output 'Apps em segundo plano restaurados.'`,
    checkScript: `(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' -Name 'GlobalUserDisabled' -ErrorAction SilentlyContinue).GlobalUserDisabled -eq 1`,
  },
  {
    id: "disable_delivery_opt_p2p",
    name: "Desativar envio P2P do Windows Update",
    description:
      "Impede que seu PC envie atualizações do Windows para outros computadores pela internet (poupa upload e disco).",
    category: "performance",
    subcategory: "Rede e Atualizações",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'DODownloadMode' -Value 0 -Type DWord -Force
Write-Output 'Envio P2P do Windows Update desativado.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'DODownloadMode' -ErrorAction SilentlyContinue }
Write-Output 'Otimização de Entrega restaurada.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization' -Name 'DODownloadMode' -ErrorAction SilentlyContinue).DODownloadMode -eq 0`,
  },
  {
    id: "disable_auto_reboot_updates",
    name: "Bloquear reinício automático após Windows Update",
    description:
      "Evita que o computador reinicie sozinho enquanto você estiver logado após baixar atualizações.",
    category: "performance",
    subcategory: "Rede e Atualizações",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU'
if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }
Set-ItemProperty -Path $p -Name 'NoAutoRebootWithLoggedOnUsers' -Value 1 -Type DWord -Force
Write-Output 'Reinício automático bloqueado com usuário conectado.'`,
    revertScript: `$p = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU'
if (Test-Path $p) { Remove-ItemProperty -Path $p -Name 'NoAutoRebootWithLoggedOnUsers' -ErrorAction SilentlyContinue }
Write-Output 'Comportamento padrão de reinício restaurado.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsUpdate\\AU' -Name 'NoAutoRebootWithLoggedOnUsers' -ErrorAction SilentlyContinue).NoAutoRebootWithLoggedOnUsers -eq 1`,
  },
  {
    id: "enable_long_paths",
    name: "Habilitar caminhos longos (>260 caracteres)",
    description:
      "Remove o limite antigo de 260 caracteres para caminhos de arquivos (essencial para projetos Node, Python, Git e IA).",
    category: "performance",
    subcategory: "Sistema e Serviços",
    risk: "safe",
    requiresAdmin: true,
    applyScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\FileSystem' -Name 'LongPathsEnabled' -Value 1 -Type DWord -Force
Write-Output 'Suporte a caminhos longos habilitado.'`,
    revertScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\FileSystem' -Name 'LongPathsEnabled' -Value 0 -Type DWord -Force
Write-Output 'Suporte a caminhos longos desabilitado.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\FileSystem' -Name 'LongPathsEnabled' -ErrorAction SilentlyContinue).LongPathsEnabled -eq 1`,
  },
  {
    id: "disable_fast_startup",
    name: "Desativar Inicialização Rápida (Fast Startup)",
    description:
      "Faz o \"Desligar\" ser um desligamento real e limpo, evitando bugs de driver e cache preso. Em SSD o boot continua super rápido.",
    category: "performance",
    subcategory: "Energia e CPU",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled' -Value 0 -Type DWord -Force
Write-Output 'Inicialização Rápida desativada.'`,
    revertScript: `Set-ItemProperty -Path 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled' -Value 1 -Type DWord -Force
Write-Output 'Inicialização Rápida reativada.'`,
    checkScript: `(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power' -Name 'HiberbootEnabled' -ErrorAction SilentlyContinue).HiberbootEnabled -eq 0`,
  },
  {
    id: "disable_hibernation",
    name: "Desativar Hibernação (liberar espaço do hiberfil.sys)",
    description:
      "Desativa a hibernação e remove C:\\hiberfil.sys, liberando vários GB de espaço no SSD. Evite em notebooks que usam hibernação.",
    category: "performance",
    subcategory: "Energia e CPU",
    risk: "advanced",
    requiresAdmin: true,
    applyScript: `powercfg /hibernate off
Write-Output 'Hibernação desativada e hiberfil.sys removido.'`,
    revertScript: `powercfg /hibernate on
Write-Output 'Hibernação reativada.'`,
    checkScript: `-not (Test-Path 'C:\\hiberfil.sys')`,
  },
  {
    id: "disable_sysmain_ssd",
    name: "Desativar SysMain / Superfetch (recomendado para SSD)",
    description:
      "Reduz leituras e escritas desnecessárias em segundo plano em computadores com SSD rápido.",
    category: "performance",
    subcategory: "Sistema e Serviços",
    risk: "advanced",
    requiresAdmin: true,
    applyScript: `if (Get-Service -Name 'SysMain' -ErrorAction SilentlyContinue) {
    Stop-Service -Name 'SysMain' -Force -ErrorAction SilentlyContinue
    Set-Service -Name 'SysMain' -StartupType Disabled -ErrorAction SilentlyContinue
    Write-Output 'SysMain desativado.'
}`,
    revertScript: `if (Get-Service -Name 'SysMain' -ErrorAction SilentlyContinue) {
    Set-Service -Name 'SysMain' -StartupType Automatic -ErrorAction SilentlyContinue
    Start-Service -Name 'SysMain' -ErrorAction SilentlyContinue
    Write-Output 'SysMain restaurado.'
}`,
    checkScript: `$s = Get-Service -Name 'SysMain' -ErrorAction SilentlyContinue; $null -ne $s -and $s.StartType -eq 'Disabled'`,
  },
  {
    id: "safe_services_manual",
    name: "Ajustar serviços desnecessários para Manual",
    description:
      "Muda serviços raramente usados (MapsBroker, Fax, RetailDemo, WerSvc, WalletService, TrkWks) de Automático para Manual.",
    category: "performance",
    subcategory: "Sistema e Serviços",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `$svcs = @('MapsBroker','Fax','RetailDemo','WerSvc','WalletService','TrkWks','XblAuthManager','wisvc')
foreach ($name in $svcs) {
    $svc = Get-Service -Name $name -ErrorAction SilentlyContinue
    if ($svc) {
        Set-Service -Name $name -StartupType Manual -ErrorAction SilentlyContinue
        Write-Output "Manual: $name"
    }
}`,
    revertScript: `$svcs = @('TrkWks')
foreach ($name in $svcs) {
    if (Get-Service -Name $name -ErrorAction SilentlyContinue) {
        Set-Service -Name $name -StartupType Automatic -ErrorAction SilentlyContinue
    }
}
Write-Output 'Serviços principais restaurados para Automático.'`,
    checkScript: `$m = Get-Service -Name 'MapsBroker' -ErrorAction SilentlyContinue; $t = Get-Service -Name 'TrkWks' -ErrorAction SilentlyContinue; ($null -eq $m -or $m.StartType -ne 'Automatic') -and ($null -ne $t -and $t.StartType -eq 'Manual')`,
  },
  {
    id: "set_cloudflare_dns",
    name: "Configurar DNS rápido Cloudflare (1.1.1.1 / 1.0.0.1)",
    description:
      "Aplica o DNS Cloudflare com fallback 1.0.0.1 nos adaptadores de rede ativos (Wi-Fi/Ethernet) para resolução mais rápida.",
    category: "performance",
    subcategory: "Rede e Atualizações",
    risk: "advanced",
    requiresAdmin: true,
    applyScript: `$adapters = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' -and $_.Virtual -eq $false }
foreach ($a in $adapters) {
    Set-DnsClientServerAddress -InterfaceIndex $a.ifIndex -ServerAddresses @('1.1.1.1','1.0.0.1') -ErrorAction SilentlyContinue
    Write-Output "DNS Cloudflare aplicado em: $($a.Name)"
}
ipconfig /flushdns | Out-Null`,
    revertScript: `$adapters = Get-NetAdapter | Where-Object { $_.Status -eq 'Up' -and $_.Virtual -eq $false }
foreach ($a in $adapters) {
    Set-DnsClientServerAddress -InterfaceIndex $a.ifIndex -ResetServerAddresses -ErrorAction SilentlyContinue
    Write-Output "DNS restaurado para DHCP em: $($a.Name)"
}
ipconfig /flushdns | Out-Null`,
    checkScript: `$dns = Get-DnsClientServerAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.ServerAddresses -contains '1.1.1.1' }; $null -ne $dns`,
  },
  {
    id: "disable_ntfs_last_access",
    name: "Reduzir gravações de Last Access no NTFS",
    description:
      "Desativa a atualização constante da data de último acesso em arquivos no disco, reduzindo I/O em SSDs.",
    category: "performance",
    subcategory: "Sistema e Serviços",
    risk: "recommended",
    requiresAdmin: true,
    applyScript: `fsutil behavior set disablelastaccess 1 | Out-Null
Write-Output 'Last Access NTFS desativado.'`,
    revertScript: `fsutil behavior set disablelastaccess 2 | Out-Null
Write-Output 'Last Access NTFS restaurado para gerenciado pelo sistema.'`,
    checkScript: `$out = (fsutil behavior query disablelastaccess 2>$null) | Out-String; $out -match '=\s*1\b'`,
  },
];

export const TWEAK_MAP = new Map(TWEAKS.map((t) => [t.id, t]));
