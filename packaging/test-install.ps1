$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
. (Join-Path $PSScriptRoot 'bounded-process.ps1')
$root = Join-Path $env:RUNNER_TEMP 'player-r45-clean'
$install = Join-Path $root 'installed'
$env:PLAYER_DATA_DIR = Join-Path $root 'dados'
New-Item -ItemType Directory -Force $root | Out-Null
New-Item -ItemType Directory -Force 'release' | Out-Null
$version = (python -c "import sys;sys.path.insert(0,'PROGRAMA_V1');from player_version import VERSION;print(VERSION)").Trim()
$tag = "v$version-rc.1"
$setup = (Resolve-Path "release/PLAYER-Setup-$version-x64.exe").Path
function Install-Player([string]$log) {
    $exitCode = Invoke-BoundedPlayerProcess -Executable $setup -Arguments @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/CURRENTUSER',("/DIR="+$install),("/LOG="+(Join-Path $root $log))) -Stage $log
    if ($exitCode -ne 0) { throw "Instalação: $exitCode" }
    if (!(Test-Path (Join-Path $install 'PLAYER.exe'))) { throw 'PLAYER.exe ausente' }
}
function Invoke-PlayerProof([string]$file,[bool]$existing) {
    $out = Join-Path $root $file
    $exitCode=Invoke-BoundedPlayerProcess -Executable (Join-Path $install 'PLAYER.exe') -Arguments @('--self-test',$out) -Stage $file -TimeoutSeconds 120
    if ($exitCode -ne 0 -or !(Test-Path $out)) {
        if (Test-Path $out) { Get-Content $out | Write-Host }
        $workerLog=Join-Path $env:PLAYER_DATA_DIR 'recipe-graph/worker-stderr.log'
        if (Test-Path $workerLog) { Get-Content $workerLog -Tail 40 | Write-Host }
        throw "Prova instalada: $exitCode"
    }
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
$exitCode=Invoke-BoundedPlayerProcess -Executable $uninstall.FullName -Arguments @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART') -Stage 'uninstall' -TimeoutSeconds 120
if ($exitCode -ne 0) { throw "Desinstalação: $exitCode" }
if (!(Test-Path $project.FullName) -or (Get-FileHash $project.FullName -Algorithm SHA256).Hash -ne $hashBefore) { throw 'Desinstalação alterou projeto' }
if (Test-Path (Join-Path $install 'PLAYER.exe')) { throw 'Executável não removido' }
@{status='PASS';version=$tag;clean=$true;reinstall=$true;uninstallPreservesData=$true;projectSHA256=$hashBefore;installerSHA256=(Get-FileHash $setup -Algorithm SHA256).Hash;installerBytes=(Get-Item $setup).Length} | ConvertTo-Json | Tee-Object -FilePath 'release/windows-install-report.json'
Copy-Item (Join-Path $root '*.log') 'release'
