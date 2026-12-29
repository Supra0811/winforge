import type { BloatCategory, BloatwareItem } from "../types";

export const BLOAT_CATEGORY_LABELS: Record<BloatCategory, string> = {
  ai_bing: "IA, Bing e Notícias",
  games_entertainment: "Jogos e Entretenimento",
  productivity: "Produtividade Redundante",
  communication: "Comunicação",
  system_optional: "Opcional (Avançado)",
};

function makeAppxRemoveScript(patterns: string[], label: string): string {
  const list = patterns.map((p) => `'${p}'`).join(", ");
  return `$patterns = @(${list})
$removed = 0
foreach ($pat in $patterns) {
    Get-AppxPackage -AllUsers -Name $pat -ErrorAction SilentlyContinue | ForEach-Object {
        Write-Output "Removendo pacote: $($_.Name)"
        Remove-AppxPackage -Package $_.PackageFullName -AllUsers -ErrorAction SilentlyContinue
        Remove-AppxPackage -Package $_.PackageFullName -ErrorAction SilentlyContinue
        $removed++
    }
    Get-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like $pat } | ForEach-Object {
        Write-Output "Removendo provisionado: $($_.DisplayName)"
        Remove-AppxProvisionedPackage -Online -PackageName $_.PackageName -ErrorAction SilentlyContinue | Out-Null
    }
}
if ($removed -eq 0) {
    Write-Output '${label}: nenhum pacote instalado encontrado.'
} else {
    Write-Output "${label}: $removed pacote(s) removido(s)."
}`;
}

export const BLOATWARE: BloatwareItem[] = [
  // IA, Bing e Notícias
  {
    id: "bloat_copilot",
    name: "Microsoft Copilot",
    description: "Aplicativo oficial do assistente Copilot pré-instalado no Windows 11.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.Copilot*", "*Copilot*"],
    removeScript: makeAppxRemoveScript(["*Copilot*"], "Copilot"),
  },
  {
    id: "bloat_cortana",
    name: "Cortana",
    description: "Assistente de voz descontinuada pela Microsoft.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.549981C3F5F10"],
    removeScript: makeAppxRemoveScript(["Microsoft.549981C3F5F10"], "Cortana"),
  },
  {
    id: "bloat_bing_news",
    name: "Microsoft News (Bing News)",
    description: "Leitor de notícias da Microsoft com feeds e anúncios.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.BingNews"],
    removeScript: makeAppxRemoveScript(["Microsoft.BingNews*"], "Bing News"),
  },
  {
    id: "bloat_bing_weather",
    name: "Clima (Bing Weather)",
    description: "App de previsão do tempo pré-instalado.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.BingWeather"],
    removeScript: makeAppxRemoveScript(["Microsoft.BingWeather*"], "Clima"),
  },
  {
    id: "bloat_bing_search",
    name: "Microsoft Bing Search",
    description: "Extensão de pesquisa web Bing integrada à barra/Iniciar.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.BingSearch"],
    removeScript: makeAppxRemoveScript(["Microsoft.BingSearch*"], "Bing Search"),
  },
  {
    id: "bloat_bing_finance",
    name: "Microsoft Dinheiro / Esportes",
    description: "Apps legados de finanças e esportes do MSN/Bing.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.BingFinance", "Microsoft.BingSports", "Microsoft.BingTranslator"],
    removeScript: makeAppxRemoveScript(
      ["Microsoft.BingFinance*", "Microsoft.BingSports*", "Microsoft.BingTranslator*"],
      "Bing Finance/Sports"
    ),
  },
  {
    id: "bloat_getstarted",
    name: "Dicas (Get Started)",
    description: "Tour introdutório e sugestões do Windows.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.Getstarted"],
    removeScript: makeAppxRemoveScript(["Microsoft.Getstarted*"], "Dicas"),
  },
  {
    id: "bloat_gethelp",
    name: "Obter Ajuda (Get Help)",
    description: "Central de suporte guiado da Microsoft.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.GetHelp"],
    removeScript: makeAppxRemoveScript(["Microsoft.GetHelp*"], "Obter Ajuda"),
  },
  {
    id: "bloat_feedback",
    name: "Hub de Feedback",
    description: "Aplicativo para envio de feedback e logs à Microsoft.",
    category: "ai_bing",
    risk: "safe",
    patterns: ["Microsoft.WindowsFeedbackHub"],
    removeScript: makeAppxRemoveScript(["Microsoft.WindowsFeedbackHub*"], "Hub de Feedback"),
  },

  // Jogos e Entretenimento
  {
    id: "bloat_solitaire",
    name: "Microsoft Solitaire Collection",
    description: "Pacote de jogos de paciência com anúncios.",
    category: "games_entertainment",
    risk: "safe",
    patterns: ["Microsoft.MicrosoftSolitaireCollection"],
    removeScript: makeAppxRemoveScript(
      ["Microsoft.MicrosoftSolitaireCollection*"],
      "Solitaire Collection"
    ),
  },
  {
    id: "bloat_clipchamp",
    name: "Clipchamp",
    description: "Editor de vídeo baseado em nuvem pré-instalado no Windows 11.",
    category: "games_entertainment",
    risk: "safe",
    patterns: ["Clipchamp.Clipchamp"],
    removeScript: makeAppxRemoveScript(["Clipchamp.Clipchamp*"], "Clipchamp"),
  },
  {
    id: "bloat_zune_video",
    name: "Filmes e TV",
    description: "Player legado da Microsoft Store (substituível pelo VLC).",
    category: "games_entertainment",
    risk: "safe",
    patterns: ["Microsoft.ZuneVideo"],
    removeScript: makeAppxRemoveScript(["Microsoft.ZuneVideo*"], "Filmes e TV"),
  },
  {
    id: "bloat_zune_music",
    name: "Groove / Reprodutor de Mídia legado",
    description: "App de música padrão (não afeta VLC ou Spotify).",
    category: "games_entertainment",
    risk: "recommended",
    patterns: ["Microsoft.ZuneMusic"],
    removeScript: makeAppxRemoveScript(["Microsoft.ZuneMusic*"], "Reprodutor de Música"),
  },
  {
    id: "bloat_oem_games",
    name: "Jogos patrocinados (Candy Crush, Disney, Bubble Witch)",
    description: "Remove jogos promocionais instalados automaticamente em PCs novos.",
    category: "games_entertainment",
    risk: "safe",
    patterns: [
      "king.com.*",
      "*CandyCrush*",
      "*BubbleWitch*",
      "*MarchofEmpires*",
      "*DisneyMagicKingdoms*",
      "*HiddenCity*",
      "*RoyalRevolt*",
    ],
    removeScript: makeAppxRemoveScript(
      [
        "king.com.*",
        "*CandyCrush*",
        "*BubbleWitch*",
        "*MarchofEmpires*",
        "*DisneyMagicKingdoms*",
        "*HiddenCity*",
        "*RoyalRevolt*",
      ],
      "Jogos patrocinados"
    ),
  },
  {
    id: "bloat_social_oem",
    name: "Apps sociais pré-instalados (TikTok, Instagram, Facebook, LinkedIn)",
    description: "Remove atalhos e apps UWP promocionais de redes sociais.",
    category: "games_entertainment",
    risk: "safe",
    patterns: ["*TikTok*", "*Instagram*", "*Facebook*", "*LinkedInforWindows*", "*PrimeVideo*"],
    removeScript: makeAppxRemoveScript(
      [
        "*TikTok*",
        "*Instagram*",
        "*Facebook*",
        "*LinkedInforWindows*",
        "*PrimeVideo*",
        "*BytedancePte.Ltd*",
      ],
      "Apps sociais OEM"
    ),
  },
  {
    id: "bloat_mixed_reality",
    name: "Portal de Realidade Mista e 3D Viewer",
    description: "Apps legados de VR/3D sem uso para a maioria dos computadores.",
    category: "games_entertainment",
    risk: "safe",
    patterns: ["Microsoft.MixedReality.Portal", "Microsoft.Microsoft3DViewer", "Microsoft.Paint3D"],
    removeScript: makeAppxRemoveScript(
      ["Microsoft.MixedReality.Portal*", "Microsoft.Microsoft3DViewer*", "Microsoft.Paint3D*"],
      "Realidade Mista / 3D"
    ),
  },

  // Produtividade Redundante
  {
    id: "bloat_office_hub",
    name: "Microsoft 365 (Office Hub)",
    description: "Atalho promocional para o Microsoft 365 (não remove Word/Excel instalados).",
    category: "productivity",
    risk: "safe",
    patterns: ["Microsoft.MicrosoftOfficeHub"],
    removeScript: makeAppxRemoveScript(["Microsoft.MicrosoftOfficeHub*"], "Office Hub"),
  },
  {
    id: "bloat_power_automate",
    name: "Power Automate Desktop",
    description: "Ferramenta corporativa de automação RPA pré-instalada.",
    category: "productivity",
    risk: "safe",
    patterns: ["Microsoft.PowerAutomateDesktop"],
    removeScript: makeAppxRemoveScript(
      ["Microsoft.PowerAutomateDesktop*"],
      "Power Automate Desktop"
    ),
  },
  {
    id: "bloat_dev_home",
    name: "Dev Home",
    description: "Painel experimental para desenvolvedores (descontinuado pela Microsoft).",
    category: "productivity",
    risk: "safe",
    patterns: ["Microsoft.Windows.DevHome"],
    removeScript: makeAppxRemoveScript(["Microsoft.Windows.DevHome*"], "Dev Home"),
  },
  {
    id: "bloat_maps",
    name: "Mapas do Windows",
    description: "Aplicativo offline de mapas da Microsoft.",
    category: "productivity",
    risk: "safe",
    patterns: ["Microsoft.WindowsMaps"],
    removeScript: makeAppxRemoveScript(["Microsoft.WindowsMaps*"], "Mapas"),
  },
  {
    id: "bloat_people",
    name: "Pessoas (People)",
    description: "Catálogo de contatos legado do Windows.",
    category: "productivity",
    risk: "safe",
    patterns: ["Microsoft.People"],
    removeScript: makeAppxRemoveScript(["Microsoft.People*"], "Pessoas"),
  },
  {
    id: "bloat_todos",
    name: "Microsoft To Do",
    description: "Lista de tarefas da Microsoft.",
    category: "productivity",
    risk: "recommended",
    patterns: ["Microsoft.Todos"],
    removeScript: makeAppxRemoveScript(["Microsoft.Todos*"], "Microsoft To Do"),
  },
  {
    id: "bloat_sticky_notes",
    name: "Notas Autoadesivas (Sticky Notes)",
    description: "Aplicativo de post-its na área de trabalho.",
    category: "productivity",
    risk: "recommended",
    patterns: ["Microsoft.MicrosoftStickyNotes"],
    removeScript: makeAppxRemoveScript(["Microsoft.MicrosoftStickyNotes*"], "Sticky Notes"),
  },
  {
    id: "bloat_alarms",
    name: "Relógio / Alarmes do Windows",
    description: "App de despertador, cronômetro e sessões de foco.",
    category: "productivity",
    risk: "recommended",
    patterns: ["Microsoft.WindowsAlarms"],
    removeScript: makeAppxRemoveScript(["Microsoft.WindowsAlarms*"], "Relógio"),
  },
  {
    id: "bloat_sound_recorder",
    name: "Gravador de Som",
    description: "Gravador básico de microfone da Microsoft.",
    category: "productivity",
    risk: "recommended",
    patterns: ["Microsoft.WindowsSoundRecorder"],
    removeScript: makeAppxRemoveScript(["Microsoft.WindowsSoundRecorder*"], "Gravador de Som"),
  },
  {
    id: "bloat_family",
    name: "Microsoft Family Safety",
    description: "Aplicativo de controle parental da Microsoft.",
    category: "productivity",
    risk: "safe",
    patterns: ["MicrosoftCorporationII.MicrosoftFamily"],
    removeScript: makeAppxRemoveScript(
      ["MicrosoftCorporationII.MicrosoftFamily*"],
      "Microsoft Family"
    ),
  },
  {
    id: "bloat_quick_assist",
    name: "Assistência Rápida (Quick Assist)",
    description: "App de suporte remoto da Microsoft.",
    category: "productivity",
    risk: "recommended",
    patterns: ["MicrosoftCorporationII.QuickAssist"],
    removeScript: makeAppxRemoveScript(["MicrosoftCorporationII.QuickAssist*"], "Quick Assist"),
  },

  // Comunicação
  {
    id: "bloat_skype",
    name: "Skype",
    description: "Mensageiro legado pré-instalado.",
    category: "communication",
    risk: "safe",
    patterns: ["Microsoft.SkypeApp"],
    removeScript: makeAppxRemoveScript(["Microsoft.SkypeApp*"], "Skype"),
  },
  {
    id: "bloat_teams_consumer",
    name: "Microsoft Teams (pessoal)",
    description: "Versão pré-instalada do Teams para uso pessoal/chat.",
    category: "communication",
    risk: "safe",
    patterns: ["MicrosoftTeams", "MSTeams"],
    removeScript: makeAppxRemoveScript(["MicrosoftTeams*", "MSTeams*"], "Microsoft Teams"),
  },
  {
    id: "bloat_outlook_new",
    name: "Novo Outlook e Email/Calendário",
    description: "Remove o novo Outlook baseado em web e o antigo app Email e Calendário.",
    category: "communication",
    risk: "recommended",
    patterns: ["Microsoft.OutlookForWindows", "microsoft.windowscommunicationsapps"],
    removeScript: makeAppxRemoveScript(
      ["Microsoft.OutlookForWindows*", "microsoft.windowscommunicationsapps*"],
      "Outlook / Email"
    ),
  },
  {
    id: "bloat_phone_link",
    name: "Vincular ao Celular (Phone Link)",
    description: "Sincronização de SMS/chamadas com Android ou iPhone.",
    category: "communication",
    risk: "recommended",
    patterns: ["Microsoft.YourPhone"],
    removeScript: makeAppxRemoveScript(["Microsoft.YourPhone*"], "Phone Link"),
  },

  // Opcionais / Avançados
  {
    id: "bloat_xbox_suite",
    name: "Suíte Xbox completa",
    description: "Remove Xbox App, Xbox Gaming Overlay, Game Bar e utilitários Xbox.",
    category: "system_optional",
    risk: "advanced",
    warning: "NÃO remova se você usa Xbox Game Pass, jogos da Microsoft Store ou Minecraft Launcher.",
    patterns: [
      "Microsoft.GamingApp",
      "Microsoft.XboxApp",
      "Microsoft.XboxGamingOverlay",
      "Microsoft.XboxGameOverlay",
      "Microsoft.XboxSpeechToTextOverlay",
      "Microsoft.Xbox.TCUI",
      "Microsoft.XboxIdentityProvider",
    ],
    removeScript: makeAppxRemoveScript(
      [
        "Microsoft.GamingApp*",
        "Microsoft.XboxApp*",
        "Microsoft.XboxGamingOverlay*",
        "Microsoft.XboxGameOverlay*",
        "Microsoft.XboxSpeechToTextOverlay*",
        "Microsoft.Xbox.TCUI*",
        "Microsoft.XboxIdentityProvider*",
      ],
      "Suíte Xbox"
    ),
  },
  {
    id: "bloat_onedrive",
    name: "Microsoft OneDrive",
    description: "Encerra e desinstala o OneDrive e remove o atalho da barra lateral do Explorador.",
    category: "system_optional",
    risk: "advanced",
    checkType: "onedrive",
    warning: "Certifique-se de que seus arquivos locais (Desktop/Documentos) não estejam sincronizados só na nuvem.",
    patterns: ["OneDrive"],
    removeScript: `Write-Output 'Encerrando processo do OneDrive...'
Stop-Process -Name OneDrive -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 500
$setup64 = "$env:SystemRoot\\System32\\OneDriveSetup.exe"
$setup32 = "$env:SystemRoot\\SysWOW64\\OneDriveSetup.exe"
if (Test-Path $setup32) {
    Write-Output 'Executando desinstalador SysWOW64\\OneDriveSetup.exe...'
    Start-Process -FilePath $setup32 -ArgumentList '/uninstall' -Wait -ErrorAction SilentlyContinue
} elseif (Test-Path $setup64) {
    Write-Output 'Executando desinstalador System32\\OneDriveSetup.exe...'
    Start-Process -FilePath $setup64 -ArgumentList '/uninstall' -Wait -ErrorAction SilentlyContinue
}
$pol = 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\OneDrive'
if (-not (Test-Path $pol)) { New-Item -Path $pol -Force | Out-Null }
Set-ItemProperty -Path $pol -Name 'DisableFileSyncNGSC' -Value 1 -Type DWord -Force
Remove-Item "$env:LOCALAPPDATA\\Microsoft\\OneDrive" -Recurse -Force -ErrorAction SilentlyContinue
Write-Output 'OneDrive desinstalado e sincronização desabilitada.'`,
  },
];

export const BLOAT_MAP = new Map(BLOATWARE.map((b) => [b.id, b]));
