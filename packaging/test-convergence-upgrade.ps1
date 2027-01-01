param([Parameter(Mandatory=$true)][string]$OldInstaller)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$version=(python -c "import sys;sys.path.insert(0,'PROGRAMA_V1');from player_version import VERSION;print(VERSION)").Trim()
if ($version -ne '5.45.10') { throw 'Unexpected convergence candidate version' }
$root=Join-Path $env:RUNNER_TEMP "player-convergence-upgrade-$PID"
$install=Join-Path $root 'installed'
$env:PLAYER_DATA_DIR=Join-Path $root 'data'
New-Item -ItemType Directory -Force $root | Out-Null
$old=(Resolve-Path $OldInstaller).Path
$new=(Resolve-Path "release/PLAYER-Setup-$version-x64.exe").Path
function Setup([string]$file,[string]$name) {
    $p=Start-Process $file -WindowStyle Hidden -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/CURRENTUSER',("/DIR="+$install),("/LOG="+(Join-Path $root "$name.log"))) -Wait -PassThru
    if ($p.ExitCode -ne 0 -or !(Test-Path (Join-Path $install 'PLAYER.exe'))) { throw "Setup $name failed: $($p.ExitCode)" }
    return (Get-FileHash (Join-Path $install 'PLAYER.exe') -Algorithm SHA256).Hash
}
function Probe([string]$name,[string]$v,[bool]$existing,[bool]$recipe) {
    $out=Join-Path $root "$name.json"
    $p=Start-Process (Join-Path $install 'PLAYER.exe') -WindowStyle Hidden -ArgumentList @('--self-test',$out) -Wait -PassThru
    if ($p.ExitCode -ne 0 -or !(Test-Path $out)) {throw "Probe $name failed"}
    $r=Get-Content $out -Raw | ConvertFrom-Json
    if ($r.status -ne 'PASS' -or !$r.frozen -or $r.version -ne "v$v-rc.1" -or $r.existingProject -ne $existing -or $r.projectRevision -ne 1) {throw "Probe $name invalid"}
    if ($recipe -and (!$r.recipeGraph.status.ok -or $r.recipeGraph.microtest.outcome -ne 'PASSED_MICROTEST' -or $r.recipeGraph.microtest.nativeValidated)) {throw 'Combined recipe worker did not pass'}
    Copy-Item $out 'release'
}
function Get-Sha256([string]$p) {return (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash}
$before=Setup $old 'convergence-before'
Probe 'convergence-before' '5.45.9' $false $false
$project=Get-ChildItem $env:PLAYER_DATA_DIR -Recurse -Filter 'r45-installer-proof.json'|Select-Object -First 1
if (!$project) {throw 'QA project missing'}
$web=Join-Path $install '_internal/web'
$atlas=Join-Path $web 'atlas_local/qa-preserve.json'
New-Item -ItemType Directory -Force (Split-Path $atlas) | Out-Null
Set-Content -LiteralPath $atlas -Encoding utf8 -Value '{"qa":"local atlas preservation"}'
$graph=Join-Path $web 'data/player_learning_graph.json'
$oldGraph=Get-Content -LiteralPath $graph -Raw | ConvertFrom-Json
$oldGraph | Add-Member -NotePropertyName 'qa_local_provenance' -NotePropertyValue 'synthetic preservation'
$oldGraph | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $graph -Encoding utf8
$marker=Join-Path $install 'versao.txt'
Set-Content -LiteralPath $marker -Encoding ascii -Value '5.45.8'
$projectHash=Get-Sha256 $project.FullName; $atlasHash=Get-Sha256 $atlas; $graphHash=Get-Sha256 $graph
$cain=Join-Path $web 'engines/cain_r24'
$cainHashes=@{}
Get-ChildItem -LiteralPath $cain -Recurse -File | ForEach-Object { $cainHashes[$_.FullName.Substring($cain.Length+1)]=Get-Sha256 $_.FullName }
if ($cainHashes.Count -ne 16) {throw 'R9 CAIN engine package incomplete'}
function Preserved {
    if ((Get-Sha256 $project.FullName) -ne $projectHash -or (Get-Sha256 $atlas) -ne $atlasHash -or (Get-Sha256 $graph) -ne $graphHash) {throw 'Local fixture changed'}
    foreach($name in $cainHashes.Keys) {if ((Get-Sha256 (Join-Path $cain $name)) -ne $cainHashes[$name]) {throw "CAIN engine changed: $name"}}
}
$after=Setup $new 'convergence-after'
if ($after -eq $before -or (Get-Content $marker -Raw).Trim() -ne $version) {throw 'Monotonic version or binary did not update'}
Probe 'convergence-after' $version $true $true
Preserved
# Every shipped web file except the explicitly preserved user's graph must match canonical source.
$sourceRoot=(Resolve-Path 'PROGRAMA_V1/web').Path
$checked=0
Get-ChildItem -LiteralPath $sourceRoot -Recurse -File | ForEach-Object {
    $relative=$_.FullName.Substring($sourceRoot.Length+1)
    if ($relative -eq 'data\player_learning_graph.json' -or $relative.StartsWith('atlas_local\')) {return}
    $dest=Join-Path $web $relative
    if (!(Test-Path -LiteralPath $dest) -or (Get-Sha256 $dest) -ne (Get-Sha256 $_.FullName)) {throw "Packaged canonical web mismatch: $relative"}
    $script:checked++
}
$expected=(git ls-tree -r --name-only HEAD PROGRAMA_V1/web | Where-Object {$_ -notmatch '/data/player_learning_graph\.json$' -and $_ -notmatch '/atlas_local/' } | Measure-Object).Count
if ($checked -ne $expected -or $expected -lt 322) {throw "Canonical web verification count: expected $expected, checked $checked"}
foreach($required in @('vale.js','estuario.js','facho.js','engines/beacon.js')) {if (!(Test-Path -LiteralPath (Join-Path $web $required))) {throw "Recent game missing: $required"}}
python -B PROGRAMA_V1/tests/combined_frozen_http_test.py (Join-Path $install 'PLAYER.exe') | Tee-Object -FilePath 'release/convergence-frozen-http.json'
if ($LASTEXITCODE) {throw 'Combined frozen HTTP test failed'}
$rollback=Setup $old 'convergence-rollback'
Probe 'convergence-rollback' '5.45.9' $true $false
Preserved
if ($rollback -ne $before) {throw 'Rollback did not restore R9 executable'}
@{status='PASS';oldCommit='ce712e0809bbc5979b444bf840a15b321147d176';sourceRebuildNotLocalBinary=$true;oldVersion='5.45.9';simulatedStaleTextMarker='5.45.8';newVersion=$version;oldInstallerSHA256=(Get-Sha256 $old);newInstallerSHA256=(Get-Sha256 $new);oldExeSHA256=$before;newExeSHA256=$after;rollbackExeSHA256=$rollback;projectSHA256=$projectHash;localAtlasSHA256=$atlasHash;localLearningGraphSHA256=$graphHash;preservedCainFiles=$cainHashes.Count;canonicalWebFilesChecked=$checked;recipeWorkerPassed=$true} | ConvertTo-Json | Tee-Object -FilePath 'release/convergence-upgrade-report.json'
Copy-Item (Join-Path $root '*.log') 'release'
