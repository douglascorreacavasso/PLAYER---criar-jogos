# For CI only: preserve descendant waits but bound every stage.
function Invoke-BoundedPlayerProcess {
    param(
        [Parameter(Mandatory)][string]$Executable,
        [Parameter(Mandatory)][string[]]$Arguments,
        [Parameter(Mandatory)][string]$Stage,
        [ValidateRange(1,600)][int]$TimeoutSeconds=180
    )
    $spec = ConvertTo-Json -InputObject @{executable=$Executable; arguments=@($Arguments)} -Compress
    $spec64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($spec))
    $code = @'
$ErrorActionPreference = 'Stop'
try {
    $spec = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('__SPEC__')) | ConvertFrom-Json
    # All controlled QA arguments lack embedded quotes/trailing separators.
    $quoted = @($spec.arguments | ForEach-Object {
        if ($_ -match '["]' -or $_.EndsWith('\')) { throw 'Unsupported QA process argument' }
        '"' + $_ + '"'
    })
    $child = Start-Process -FilePath $spec.executable -ArgumentList $quoted -Wait -PassThru
    exit $child.ExitCode
} catch {
    Write-Error -Message $_.Exception.Message -ErrorAction Continue
    exit 1
}
'@
    $code = $code.Replace('__SPEC__',$spec64)
    $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($code))
    $info = [Diagnostics.ProcessStartInfo]::new((Join-Path $PSHOME 'pwsh.exe'))
    $info.UseShellExecute = $false
    foreach ($arg in @('-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',$encoded)) {
        [void]$info.ArgumentList.Add($arg)
    }
    Write-Host "[PLAYER QA] START $Stage ($TimeoutSeconds s limit)"
    $wrapper = [Diagnostics.Process]::Start($info)
    if (!$wrapper) { throw "Unable to start $Stage" }
    try {
        if (!$wrapper.WaitForExit($TimeoutSeconds * 1000)) {
            try {
                if (!$wrapper.HasExited) { $wrapper.Kill($true) }
                [void]$wrapper.WaitForExit(10000)
            } catch {
                Write-Warning "Cleanup of QA process tree $($wrapper.Id): $($_.Exception.Message)"
            }
            throw "[PLAYER QA] TIMEOUT $Stage"
        }
        Write-Host "[PLAYER QA] END $Stage (exit $($wrapper.ExitCode))"
        return $wrapper.ExitCode
    } finally {
        $wrapper.Dispose()
    }
}
