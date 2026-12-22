#define MyAppName "PLAYER"
; O gerador local (GERAR_INSTALADOR.bat) passa PackageVersion e OutputFile.
#ifdef PackageVersion
  #define MyAppVersion PackageVersion
#endif
#ifndef MyAppVersion
  #define MyAppVersion "5.45.4"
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
#ifdef OutputFile
OutputBaseFilename={#OutputFile}
#else
OutputBaseFilename=PLAYER-Setup-{#MyAppVersion}-x64
#endif
SetupIconFile=player.ico
UninstallDisplayIcon={app}\PLAYER.exe
; Faz o Windows recarregar o ícone quando o programa é atualizado na mesma pasta.
ChangesAssociations=yes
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
