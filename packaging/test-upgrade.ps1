$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$root = Join-Path $env:RUNNER_TEMP 'player-r45-upgrade'
$install = Join-Path $root 'installed'
$env:PLAYER_DATA_DIR = Join-Path $root 'dados'
New-Item -ItemType Directory -Force $root | Out-Null
$oldName='PLAYER-Setup-5.45.2-x64.exe'
$old=Join-Path $root $oldName
$oldHash='EEB0853BD5C3BB1E20CBD3274710CD03D461A9F87F0116522A4D335AD748DC90'
# Retrieve the real, already published candidate; no locally rebuilt surrogate.
gh release download v5.45.2-rc.1 --pattern $oldName --dir $root --repo $env:GITHUB_REPOSITORY
if ($LASTEXITCODE -or !(Test-Path $old) -or (Get-FileHash $old -Algorithm SHA256).Hash -ne $oldHash) { throw 'RC1 não conferiu com release publicada' }
$version=(python -c "import sys;sys.path.insert(0,'PROGRAMA_V1');from player_version import VERSION;print(VERSION)").Trim()
$tag="v$version-rc.1"
$new=(Resolve-Path "release/PLAYER-Setup-$version-x64.exe").Path
function Install([string]$setup,[string]$stage) {
    $p = Start-Process $setup -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/CURRENTUSER',("/DIR="+$install),("/LOG="+(Join-Path $root "$stage.log"))) -Wait -PassThru
    if ($p.ExitCode -ne 0 -or !(Test-Path (Join-Path $install 'PLAYER.exe'))) { throw "Instalação $stage falhou: $($p.ExitCode)" }
    return (Get-FileHash (Join-Path $install 'PLAYER.exe') -Algorithm SHA256).Hash
}
function Probe([string]$stage,[bool]$existing,[bool]$newVersion) {
    $output=Join-Path $root "$stage.json"
    $p=Start-Process (Join-Path $install 'PLAYER.exe') -ArgumentList @('--self-test',$output) -Wait -PassThru
    if ($p.ExitCode -ne 0 -or !(Test-Path $output)) { throw "Prova $stage falhou" }
    $proof=Get-Content $output -Raw | ConvertFrom-Json
    if ($proof.status -ne 'PASS' -or !$proof.frozen -or $proof.existingProject -ne $existing -or $proof.projectRevision -ne 1) { throw "Prova $stage inválida" }
    if ($newVersion -and $proof.version -ne $tag) { throw "Versão nova esperada: $tag" }
    if (!$newVersion -and $proof.version -ne "v5.45.2-rc.1") { throw "Versão anterior incorreta" }
    Copy-Item $output 'release'
}
$beforeExe=Install $old 'upgrade-before'
Probe 'upgrade-before' $false $false
$project=Get-ChildItem $env:PLAYER_DATA_DIR -Recurse -Filter 'r45-installer-proof.json' | Select-Object -First 1
if (!$project) { throw 'Projeto de origem não encontrado' }
$before=(Get-FileHash $project.FullName -Algorithm SHA256).Hash
$afterExe=Install $new 'upgrade-after'
if ($beforeExe -eq $afterExe) { throw 'Executável não mudou após atualização' }
Probe 'upgrade-after' $true $true
if ((Get-FileHash $project.FullName -Algorithm SHA256).Hash -ne $before) { throw 'Atualização alterou projeto' }
$rollbackExe=Install $old 'upgrade-rollback'
if ($rollbackExe -ne $beforeExe) { throw 'Rollback não restaurou binário anterior' }
Probe 'upgrade-rollback' $true $false
if ((Get-FileHash $project.FullName -Algorithm SHA256).Hash -ne $before) { throw 'Rollback alterou projeto' }
@{status='PASS';oldTag='v5.45.2-rc.1';newTag=$tag;oldInstallerSHA256=$oldHash;newInstallerSHA256=(Get-FileHash $new -Algorithm SHA256).Hash;oldExeSHA256=$beforeExe;newExeSHA256=$afterExe;rollbackExeSHA256=$rollbackExe;projectSHA256=$before;upgradePreservesData=$true;rollbackPreservesData=$true} | ConvertTo-Json | Tee-Object -FilePath 'release/windows-upgrade-report.json'
Copy-Item (Join-Path $root '*.log') 'release'
