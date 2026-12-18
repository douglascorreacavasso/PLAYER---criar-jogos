$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
python -m pip install -r packaging/requirements-windows.txt
if ($LASTEXITCODE) { throw "Dependências: $LASTEXITCODE" }
python -c "from PIL import Image; i=Image.open('LOGO_16NOV.png').convert('RGBA'); i.thumbnail((256,256)); c=Image.new('RGBA',(256,256));c.alpha_composite(i,((256-i.width)//2,(256-i.height)//2));c.save('packaging/player.ico',sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])"
if ($LASTEXITCODE) { throw "Ícone: $LASTEXITCODE" }
python -m PyInstaller --noconfirm --clean --onedir --windowed --name PLAYER --icon packaging/player.ico --add-data 'PROGRAMA_V1/web;web' --collect-all webview --hidden-import servidor PROGRAMA_V1/desktop.py
if ($LASTEXITCODE) { throw "PyInstaller: $LASTEXITCODE" }
$iscc = Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe'
if (!(Test-Path $iscc)) { throw "Inno Setup 6 não instalado: $iscc" }
& $iscc packaging/player.iss
if ($LASTEXITCODE) { throw "Inno Setup: $LASTEXITCODE" }
if (!(Test-Path 'release/PLAYER-Setup-5.45.1-x64.exe')) { throw 'Instalador ausente' }
Get-FileHash 'release/PLAYER-Setup-5.45.1-x64.exe' -Algorithm SHA256 | Format-List
