$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$runtime = Join-Path $repo '.genesis/local/p4/ollama-v0.40.16'
$exe = Join-Path $runtime 'ollama.exe'
$receipt = Get-Content (Join-Path $PSScriptRoot 'runtime-artifact.json') -Raw | ConvertFrom-Json
if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant() -ne $receipt.executableSha256) { throw 'Runtime changed; explicit reassessment required' }
if (Get-NetTCPConnection -LocalPort 11434 -State Listen -ErrorAction SilentlyContinue) { throw 'Port already in use; do not replace another service' }
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_NO_CLOUD = '1'
$env:OLLAMA_MODELS = Join-Path $repo '.genesis/local/p4/models'
$env:OLLAMA_NUM_PARALLEL = '1'
$env:OLLAMA_MAX_LOADED_MODELS = '1'
$env:OLLAMA_CONTEXT_LENGTH = '4096'
$env:OLLAMA_KEEP_ALIVE = '2m'
$env:OLLAMA_DEBUG = '0'
# Process-scoped settings only; no registry, machine policy, service or startup changes.
$local = Join-Path $repo '.genesis/local/p4'
$process = Start-Process -FilePath $exe -ArgumentList 'serve' -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $local 'runtime.stdout.log') -RedirectStandardError (Join-Path $local 'runtime.stderr.log')
$record = [ordered]@{ pid = $process.Id; startedAt = $process.StartTime.ToUniversalTime().ToString('o'); executable = $exe; executableSha256 = $receipt.executableSha256; endpoint = $env:OLLAMA_HOST; noCloud = $true; models = $env:OLLAMA_MODELS; parallel = 1; contextTokens = 4096 }
$record | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $local 'runtime-process.json')
$record | ConvertTo-Json
