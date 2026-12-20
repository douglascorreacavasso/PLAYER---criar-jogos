#define MyAppName "PLAYER"
#ifndef MyAppVersion
  #define MyAppVersion "5.45.3"
#endif
#define MyAppPublisher "Douglas Corrêa Cavasso"
[Setup]
AppId={{8BE5E864-6A6E-4B1B-9D43-E82C928A1D9A}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\Programs\PLAYER
DefaultGroupName=PLAYER
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\release
OutputBaseFilename=PLAYER-Setup-{#MyAppVersion}-x64
SetupIconFile=player.ico
UninstallDisplayIcon={app}\PLAYER.exe
Compression=lzma2
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes
RestartApplications=no
WizardStyle=modern
[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; GroupDescription: "Atalhos adicionais:"
[Files]
Source: "..\dist\PLAYER\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{group}\PLAYER"; Filename: "{app}\PLAYER.exe"
Name: "{autodesktop}\PLAYER"; Filename: "{app}\PLAYER.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\PLAYER.exe"; Description: "Abrir PLAYER"; Flags: nowait postinstall skipifsilent
