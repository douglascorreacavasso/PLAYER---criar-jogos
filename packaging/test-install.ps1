$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$root = Join-Path $env:RUNNER_TEMP 'player-r45-clean'
$install = Join-Path $root 'installed'
$env:PLAYER_DATA_DIR = Join-Path $root 'dados'
New-Item -ItemType Directory -Force $root | Out-Null
New-Item -ItemType Directory -Force 'release' | Out-Null
$version = (python -c "import sys;sys.path.insert(0,'PROGRAMA_V1');from player_version import VERSION;print(VERSION)").Trim()
$tag = "v$version-rc.1"
$setup = (Resolve-Path "release/PLAYER-Setup-$version-x64.exe").Path
function Install-Player([string]$log) {
    $p = Start-Process $setup -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/CURRENTUSER',("/DIR="+$install),("/LOG="+(Join-Path $root $log))) -Wait -PassThru
    if ($p.ExitCode -ne 0) { throw "Instalação: $($p.ExitCode)" }
    if (!(Test-Path (Join-Path $install 'PLAYER.exe'))) { throw 'PLAYER.exe ausente' }
}
function Invoke-PlayerProof([string]$file,[bool]$existing) {
    $out = Join-Path $root $file
    $p=Start-Process (Join-Path $install 'PLAYER.exe') -ArgumentList @('--self-test',$out) -Wait -PassThru
    if ($p.ExitCode -ne 0 -or !(Test-Path $out)) { throw "Prova instalada: $($p.ExitCode)" }
    $report=Get-Content $out -Raw | ConvertFrom-Json
    if ($report.version -ne $tag -or $report.status -ne 'PASS' -or $report.frozen -ne $true -or $report.existingProject -ne $existing -or $report.projectRevision -ne 1) { throw "Prova inválida: $($report | ConvertTo-Json -Depth 10)" }
    Copy-Item $out 'release'
    Get-Content $out
}
Install-Player 'install-clean.log'
Invoke-PlayerProof 'install-clean.json' $false
$project = Get-ChildItem $env:PLAYER_DATA_DIR -Recurse -Filter 'r45-installer-proof.json' | Select-Object -First 1
if (!$project) { throw 'Projeto de prova não encontrado' }
$hashBefore=(Get-FileHash $project.FullName -Algorithm SHA256).Hash
Install-Player 'install-repair.log'
Invoke-PlayerProof 'install-repair.json' $true
$hashAfter=(Get-FileHash $project.FullName -Algorithm SHA256).Hash
if ($hashBefore -ne $hashAfter) { throw 'Reinstalação alterou dados' }
$uninstall=Get-ChildItem $install -Filter 'unins*.exe' | Select-Object -First 1
if (!$uninstall) { throw 'Desinstalador ausente' }
$p=Start-Process $uninstall.FullName -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART') -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "Desinstalação: $($p.ExitCode)" }
if (!(Test-Path $project.FullName) -or (Get-FileHash $project.FullName -Algorithm SHA256).Hash -ne $hashBefore) { throw 'Desinstalação alterou projeto' }
if (Test-Path (Join-Path $install 'PLAYER.exe')) { throw 'Executável não removido' }
@{status='PASS';version=$tag;clean=$true;reinstall=$true;uninstallPreservesData=$true;projectSHA256=$hashBefore;installerSHA256=(Get-FileHash $setup -Algorithm SHA256).Hash;installerBytes=(Get-Item $setup).Length} | ConvertTo-Json | Tee-Object -FilePath 'release/windows-install-report.json'
Copy-Item (Join-Path $root '*.log') 'release'
