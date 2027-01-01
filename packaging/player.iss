#ifdef QA_BUILD
#define MyAppName "PLAYER QA CAIN R24"
#else
#define MyAppName "PLAYER"
#endif
; O gerador local (GERAR_INSTALADOR.bat) passa PackageVersion e OutputFile.
#ifdef PackageVersion
  #define MyAppVersion PackageVersion
#endif
#ifndef MyAppVersion
  #define MyAppVersion "5.45.10"
#endif
#define MyAppPublisher "Douglas Corrêa Cavasso"
[Setup]
#ifdef QA_BUILD
AppId={{3AF8E6D1-4957-4C9A-A258-96C48DA73420}
#else
AppId={{8BE5E864-6A6E-4B1B-9D43-E82C928A1D9A}
#endif
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
#ifdef QA_BUILD
DefaultDirName={#QA_DEFAULT_DIR}
#else
DefaultDirName={localappdata}\Programs\PLAYER
#endif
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
Compression=lzma2/fast
CompressionThreads=1
LZMANumBlockThreads=1
LZMADictionarySize=8192
LZMAUseSeparateProcess=no
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
RestartApplications=no
SetupLogging=yes
WizardStyle=modern
#ifndef QA_BUILD
[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; GroupDescription: "Atalhos adicionais:"
#endif
[Files]
Source: "..\dist\PLAYER\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs; Excludes: "_internal\web\data\player_learning_graph.json"
Source: "..\dist\PLAYER\_internal\web\data\player_learning_graph.json"; DestDir: "{app}\_internal\web\data"; Flags: onlyifdoesntexist uninsneveruninstall
#ifndef QA_BUILD
[Icons]
Name: "{group}\PLAYER"; Filename: "{app}\PLAYER.exe"
Name: "{autodesktop}\PLAYER"; Filename: "{app}\PLAYER.exe"; Tasks: desktopicon
#endif
#ifndef QA_BUILD
[Run]
Filename: "{app}\PLAYER.exe"; Description: "Abrir PLAYER"; Flags: nowait postinstall skipifsilent
#endif

[Code]
function HasDotNet10(): Boolean;
var
  Entry: TFindRec;
  Root: String;
begin
  Result := False;
  Root := ExpandConstant('{commonpf64}\dotnet\shared\Microsoft.NETCore.App');
  if not FileExists(ExpandConstant('{commonpf64}\dotnet\dotnet.exe')) then exit;
  if FindFirst(Root + '\10.*', Entry) then
  begin
    try
      repeat
        if FileExists(Root + '\' + Entry.Name + '\Microsoft.NETCore.App.deps.json') then
          Result := True;
      until Result or not FindNext(Entry);
    finally
      FindClose(Entry);
    end;
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := HasDotNet10();
  if not Result then
    MsgBox('PLAYER requer .NET Runtime 10 x64 instalado. Nenhum componente sera baixado automaticamente.', mbCriticalError, MB_OK);
end;
