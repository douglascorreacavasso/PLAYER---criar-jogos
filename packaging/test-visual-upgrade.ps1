param([Parameter(Mandatory=$true)][string]$OldInstaller)
$ErrorActionPreference='Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$root=Join-Path $env:RUNNER_TEMP 'player-visual-upgrade'
$install=Join-Path $root 'installed'
$env:PLAYER_DATA_DIR=Join-Path $root 'data'
New-Item -ItemType Directory -Force $root | Out-Null
$old=(Resolve-Path $OldInstaller).Path
$new=(Resolve-Path 'release/PLAYER-Setup-5.45.9-x64.exe').Path
function Setup([string]$file,[string]$name) {
  $p=Start-Process $file -WindowStyle Hidden -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/CURRENTUSER',("/DIR="+$install),("/LOG="+(Join-Path $root "$name.log"))) -Wait -PassThru
  if ($p.ExitCode -ne 0) { throw "Setup $name exit $($p.ExitCode)" }
  return (Get-FileHash (Join-Path $install 'PLAYER.exe') -Algorithm SHA256).Hash
}
function Proof([string]$name,[string]$version,[bool]$existing) {
  $file=Join-Path $root "$name.json"
  $p=Start-Process (Join-Path $install 'PLAYER.exe') -WindowStyle Hidden -ArgumentList @('--self-test',$file) -Wait -PassThru
  if ($p.ExitCode -ne 0 -or !(Test-Path $file)) {throw "Probe failed $name"}
  $r=Get-Content $file -Raw|ConvertFrom-Json
  if ($r.status -ne 'PASS' -or $r.version -ne "v$version-rc.1" -or !$r.frozen -or $r.existingProject -ne $existing -or $r.projectRevision -ne 1) {throw "Probe invalid $name"}
  Copy-Item $file 'release'
}
$before=Setup $old 'before'
Proof 'visual-upgrade-before' '5.45.8' $false
$project=Get-ChildItem $env:PLAYER_DATA_DIR -Recurse -Filter 'r45-installer-proof.json'|Select-Object -First 1
if (!$project) {throw 'QA project missing'}
$hash=(Get-FileHash $project.FullName -Algorithm SHA256).Hash
$after=Setup $new 'after'
if ($before -eq $after) {throw 'Version executable did not change'}
Proof 'visual-upgrade-after' '5.45.9' $true
if ((Get-FileHash $project.FullName -Algorithm SHA256).Hash -ne $hash){throw 'Upgrade modified QA project'}
$originalData=$env:PLAYER_DATA_DIR
$env:PLAYER_DATA_DIR=Join-Path $root 'visual-only-profile'
New-Item -ItemType Directory -Force $env:PLAYER_DATA_DIR|Out-Null
New-Item -ItemType File -Path (Join-Path $env:PLAYER_DATA_DIR '.player-qa-profile')|Out-Null
$env:PLAYER_QA_MODE='motriz-visual-r1'
$file=Join-Path $root 'visual-frozen-report.json'
$p=Start-Process (Join-Path $install 'PLAYER.exe') -WindowStyle Hidden -ArgumentList @('--self-test-visual',$file) -Wait -PassThru
if ($p.ExitCode -ne 0 -or !(Test-Path $file)){throw 'Visual frozen test failed'}
$r=Get-Content $file -Raw|ConvertFrom-Json
$expected=(Get-Content 'documentos/PROOF-PLAYER-MOTRIZ-VISUAL.json' -Raw|ConvertFrom-Json).cases[0].renderSHA256
if (!$r.frozen -or $r.status -ne 'PASS' -or $r.digest -ne $expected -or $r.version -ne 'v5.45.9-rc.1'){throw 'Frozen visual parity failed'}
Copy-Item $file 'release'
$env:PLAYER_DATA_DIR=$originalData
$rollback=Setup $old 'rollback'
Proof 'visual-upgrade-rollback' '5.45.8' $true
if ($before -ne $rollback -or (Get-FileHash $project.FullName -Algorithm SHA256).Hash -ne $hash){throw 'Rollback integrity failed'}
@{status='PASS';oldCommit='adffd6f5aa7749212fd2b772997002b64cb59116';oldInstallerSHA256=(Get-FileHash $old -Algorithm SHA256).Hash;newInstallerSHA256=(Get-FileHash $new -Algorithm SHA256).Hash;newInstallerBytes=(Get-Item $new).Length;oldExeSHA256=$before;newExeSHA256=$after;rollbackExeSHA256=$rollback;projectSHA256=$hash;frozenVisualSHA256=$r.digest} | ConvertTo-Json | Tee-Object -FilePath 'release/visual-upgrade-report.json'
Copy-Item (Join-Path $root '*.log') 'release'
