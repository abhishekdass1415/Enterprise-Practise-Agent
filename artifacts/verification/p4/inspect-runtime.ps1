$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$local = Join-Path $repo '.genesis/local/p4'
$record = Get-Content (Join-Path $local 'runtime-process.json') -Raw | ConvertFrom-Json
$artifact = Get-Content (Join-Path $PSScriptRoot 'runtime-artifact.json') -Raw | ConvertFrom-Json
$process = Get-Process -Id $record.pid
if ($process.Path -ne $record.executable -or $process.StartTime.ToUniversalTime().ToString('o') -ne $record.startedAt) { throw 'Runtime process identity changed' }
if ((Get-FileHash -LiteralPath $process.Path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $artifact.executableSha256) { throw 'Runtime bytes changed' }
$listeners = @(Get-NetTCPConnection -State Listen -OwningProcess $process.Id)
if ($listeners.Count -ne 1 -or $listeners[0].LocalAddress -ne '127.0.0.1' -or $listeners[0].LocalPort -ne 11434) { throw 'Runtime is not exclusively loopback bound' }
$log = Get-Content (Join-Path $local 'runtime.stderr.log') -Raw
if ($log -notmatch 'Ollama cloud disabled: true') { throw 'Runtime cloud-disable confirmation missing' }
$version = Invoke-RestMethod http://127.0.0.1:11434/api/version
if ($version.version -ne $artifact.version) { throw 'Runtime reported version changed' }
$connections = @(Get-NetTCPConnection -OwningProcess $process.Id -ErrorAction SilentlyContinue | Where-Object State -eq 'Established')
$nonlocal = @($connections | Where-Object { $_.RemoteAddress -notin @('127.0.0.1', '::1') })
if ($nonlocal.Count -ne 0) { throw 'Non-loopback runtime connection observed; do not qualify' }
[ordered]@{ status = 'local-runtime-inspected'; observedAt = [DateTime]::UtcNow.ToString('o'); processId = $process.Id; startedAt = $record.startedAt; executableSha256 = $artifact.executableSha256; version = $version.version; listener = '127.0.0.1:11434'; cloudDisabledLogConfirmed = $true; nonLoopbackConnectionsAtInspection = $nonlocal.Count; limitations = 'Point-in-time trusted-runtime observation, not continuous packet capture or a mandatory network isolation boundary' } | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $local 'runtime-inspection.json')
Get-Content (Join-Path $local 'runtime-inspection.json')
