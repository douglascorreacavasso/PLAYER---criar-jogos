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
# Microtest engine: framework-dependent .NET 10, no game assets or private proofs.
$dotnet = Join-Path $env:ProgramFiles 'dotnet/dotnet.exe'
if (!(Test-Path $dotnet)) { throw 'SDK .NET 10 obrigatorio para compilar motor de receitas' }
& $dotnet build PROGRAMA_V1/recipe_engine/recipegraph.csproj -c Release --nologo -m:1
if ($LASTEXITCODE) { throw 'Falha na compilacao motor de receitas' }
$staging = Join-Path (Get-Location) 'build/recipe-engine-stage'
New-Item -ItemType Directory -Force (Join-Path $staging 'runtime') | Out-Null
$names = @('Q17Rules.cs','EnderRule.cs','EnderRoute.cs','Q79Contract.cs','Q77LineageRules.cs','HayWorld.cs','GridWorld.cs','TrainWorld.cs','DragonWorld.cs','Q18Rules.cs','Program.cs','provenance.json','source-pins.json')
foreach ($name in $names) { Copy-Item -LiteralPath (Join-Path 'PROGRAMA_V1/recipe_engine' $name) -Destination (Join-Path $staging $name) -Force }
foreach ($name in @('recipegraph.dll','recipegraph.deps.json','recipegraph.runtimeconfig.json')) { Copy-Item -LiteralPath (Join-Path 'PROGRAMA_V1/recipe_engine/bin/Release/net10.0' $name) -Destination (Join-Path $staging 'runtime') -Force }
# Referências do usuário ficam apenas na máquina de desenvolvimento.
$webArgs = @()
Get-ChildItem -LiteralPath 'PROGRAMA_V1/web' | Where-Object Name -ne 'atlas_local' | ForEach-Object {
    $dest = if ($_.PSIsContainer) { "web/$($_.Name)" } else { 'web' }
    $webArgs += @('--add-data', "$($_.FullName);$dest")
}
python -m PyInstaller --noconfirm --clean --onedir --windowed --name PLAYER --icon packaging/player.ico @webArgs --add-data "$staging;recipe_engine" --collect-all webview --hidden-import servidor --hidden-import recipe_graph_service --hidden-import game_profile_store --hidden-import visual_factory_service --hidden-import visual_material_service --hidden-import visual_frozen_qa PROGRAMA_V1/desktop.py
if ($LASTEXITCODE) { throw "PyInstaller: $LASTEXITCODE" }
Set-Content -LiteralPath "dist/PLAYER/versao.txt" -Value $version -Encoding ascii
if ($SemInstalador) { return }
$iscc = Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe'
if (!(Test-Path $iscc)) { throw "Inno Setup 6 não instalado: $iscc" }
& $iscc "/DMyAppVersion=$version" packaging/player.iss
if ($LASTEXITCODE) { throw "Inno Setup: $LASTEXITCODE" }
if (!(Test-Path $setup)) { throw 'Instalador ausente' }
Get-FileHash $setup -Algorithm SHA256 | Format-List
