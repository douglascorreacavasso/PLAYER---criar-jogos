# -SemInstalador: só monta dist\PLAYER (usado pelo GERAR_INSTALADOR.bat, que chama o Inno Setup depois).
param([switch]$SemInstalador)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$version = (python -c "import sys;sys.path.insert(0,'PROGRAMA_V1');from player_version import VERSION;print(VERSION)").Trim()
if ($LASTEXITCODE -or $version -notmatch '^\d+\.\d+\.\d+$') { throw "Versão inválida" }
$setup = "release/PLAYER-Setup-$version-x64.exe"
python -m pip install -r packaging/requirements-windows.txt
if ($LASTEXITCODE) { throw "Dependências: $LASTEXITCODE" }
# packaging/player.ico é o ícone oficial do PLAYER (o controle, recortado), não o banner LOGO_16NOV.png.
if (!(Test-Path 'packaging/player.ico')) { throw 'packaging/player.ico ausente' }
python -m PyInstaller --noconfirm --clean --onedir --windowed --name PLAYER --icon packaging/player.ico --add-data 'PROGRAMA_V1/web;web' --collect-all webview --hidden-import servidor PROGRAMA_V1/desktop.py
if ($LASTEXITCODE) { throw "PyInstaller: $LASTEXITCODE" }
if ($SemInstalador) { return }
$iscc = Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe'
if (!(Test-Path $iscc)) { throw "Inno Setup 6 não instalado: $iscc" }
& $iscc "/DMyAppVersion=$version" packaging/player.iss
if ($LASTEXITCODE) { throw "Inno Setup: $LASTEXITCODE" }
if (!(Test-Path $setup)) { throw 'Instalador ausente' }
Get-FileHash $setup -Algorithm SHA256 | Format-List
