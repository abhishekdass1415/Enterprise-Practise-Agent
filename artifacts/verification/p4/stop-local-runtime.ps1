$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$record = Get-Content (Join-Path $repo '.genesis/local/p4/runtime-process.json') -Raw | ConvertFrom-Json
$process = Get-Process -Id $record.pid
if ($process.Path -ne $record.executable -or $process.StartTime.ToUniversalTime().ToString('o') -ne $record.startedAt -or (Get-FileHash -LiteralPath $process.Path -Algorithm SHA256).Hash.ToLowerInvariant() -ne $record.executableSha256) { throw 'Runtime identity changed; refusing to stop' }
$loaded = Invoke-RestMethod http://127.0.0.1:11434/api/ps
if (@($loaded.models).Count -gt 0) { throw 'Loaded model must be explicitly unloaded before stopping this runtime' }
Stop-Process -Id $process.Id
Wait-Process -Id $process.Id -Timeout 10 -ErrorAction SilentlyContinue
for ($attempt = 0; $attempt -lt 20 -and (Get-Process -Id $record.pid -ErrorAction SilentlyContinue); $attempt++) { Start-Sleep -Milliseconds 100 }
if (Get-Process -Id $record.pid -ErrorAction SilentlyContinue) { throw 'Runtime did not exit' }
[ordered]@{ stoppedPid = $process.Id; startedAt = $record.startedAt; observedAt = [DateTime]::UtcNow.ToString('o'); loadedModelsBeforeStop = 0 } | ConvertTo-Json
