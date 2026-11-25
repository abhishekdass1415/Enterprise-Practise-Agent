$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$local = Join-Path $repo '.genesis/local/p4'
$expected = (Get-FileHash -LiteralPath (Join-Path $local 'qwen3-4b-registry-manifest.json') -Algorithm SHA256).Hash.ToLowerInvariant()
if ($expected -ne '359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7') { throw 'Selected registry manifest changed' }
$tags = Invoke-RestMethod http://127.0.0.1:11434/api/tags
$model = @($tags.models | Where-Object name -eq 'qwen3:4b')
if ($model.Count -ne 1 -or $model[0].digest -ne $expected) { throw 'Installed model differs from pinned approved selection' }
$version = Invoke-RestMethod http://127.0.0.1:11434/api/version
if ($version.version -ne '0.40.16') { throw 'Runtime changed' }
$show = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:11434/api/show -ContentType 'application/json' -Body '{"model":"qwen3:4b"}'
if ('tools' -notin $show.capabilities -or $show.remote_model) { throw 'Local model tool capability unavailable or remote model selected' }
$installedManifest = Join-Path $local 'models/manifests/registry.ollama.ai/library/qwen3/4b'
$manifest = Get-Content -LiteralPath $installedManifest -Raw | ConvertFrom-Json
$original = Get-Content -LiteralPath (Join-Path $local 'qwen3-4b-registry-manifest.json') -Raw | ConvertFrom-Json
# Ollama 0.40 retains an additional layer pointing to the original registry manifest.
# Validate that exact wrapper and every original layer, rather than equating its file hash with the tag digest.
if ((Get-FileHash -LiteralPath $installedManifest -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) {
  if ($manifest.layers.Count -ne ($original.layers.Count + 1)) { throw 'Unexpected installed manifest wrapper' }
  $reference = $manifest.layers[-1]
  if ($reference.mediaType -ne 'application/vnd.docker.distribution.manifest.v2+json' -or $reference.digest -ne ('sha256:' + $expected) -or $reference.size -ne (Get-Item (Join-Path $local 'qwen3-4b-registry-manifest.json')).Length) { throw 'Original manifest reference differs' }
  if ($manifest.schemaVersion -ne $original.schemaVersion -or $manifest.mediaType -ne $original.mediaType -or ($manifest.config | ConvertTo-Json -Compress) -ne ($original.config | ConvertTo-Json -Compress)) { throw 'Manifest configuration differs' }
  for ($index = 0; $index -lt $original.layers.Count; $index++) {
    if (($manifest.layers[$index] | ConvertTo-Json -Compress) -ne ($original.layers[$index] | ConvertTo-Json -Compress)) { throw 'Original model layer differs' }
  }
}
foreach ($layer in @($manifest.config) + @($manifest.layers)) {
  if ($layer.digest -notmatch '^sha256:[a-f0-9]{64}$') { throw 'Invalid blob digest' }
  $blob = Join-Path $local ('models/blobs/' + $layer.digest.Replace(':', '-'))
  if ((Get-FileHash -LiteralPath $blob -Algorithm SHA256).Hash.ToLowerInvariant() -ne $layer.digest.Substring(7)) { throw 'Installed model blob checksum mismatch' }
}
$sha = [System.Security.Cryptography.SHA256]::Create()
try { $templateHash = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($show.template))).Replace('-', '').ToLowerInvariant() }
finally { $sha.Dispose() }
$encoding = [Text.UTF8Encoding]::new($false)
$artifact = [ordered]@{ name = 'qwen3:4b'; digest = $expected; size = $model[0].size; details = $show.details; capabilities = $show.capabilities; templateSha256 = $templateHash; parameters = $show.parameters; allBlobChecksumsVerified = $true; observedAt = [DateTime]::UtcNow.ToString('o'); approvalReference = 'DECISION-c54615f2' }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'model-artifact.json'), ($artifact | ConvertTo-Json -Depth 10), $encoding)
$config = [ordered]@{ endpoint = 'http://127.0.0.1:11434'; model = 'qwen3:4b'; digest = $expected; runtimeVersion = '0.40.16'; contextTokens = 4096; approvalReference = 'DECISION-c54615f2'; protocol = 'ollama-json-fixture-v1' }
$configPath = Join-Path $PSScriptRoot 'approved-configuration.json'
if (Test-Path -LiteralPath $configPath) { throw 'Configuration already recorded; inspect rather than silently replace' }
[IO.File]::WriteAllText($configPath, ($config | ConvertTo-Json), $encoding)
$artifact | ConvertTo-Json -Depth 10
