$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$archive = Join-Path $repo '.genesis/local/p4/ollama-windows-amd64-v0.40.16.zip'
$expected = '50fcf5ad54277f2fa5d173ebfc93bcb017adbc0c9ef2314daabc96ca9e6aa64e'
if ((Get-Item -LiteralPath $archive).Length -ne 1618244995) { throw 'Official runtime archive download incomplete' }
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'Official runtime archive checksum mismatch' }
$target = Join-Path $repo '.genesis/local/p4/ollama-v0.40.16'
if (!(Test-Path -LiteralPath $target)) { Expand-Archive -LiteralPath $archive -DestinationPath $target }
$exe = Join-Path $target 'ollama.exe'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($archive)
try {
  $entry = $zip.GetEntry('ollama.exe')
  $stream = $entry.Open()
  try { $sha = [System.Security.Cryptography.SHA256]::Create(); $exeFromArchive = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() }
  finally { $stream.Dispose(); $sha.Dispose() }
  if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant() -ne $exeFromArchive) { throw 'Extracted executable does not match verified archive' }
  foreach ($file in $zip.Entries) {
    if ($file.Name -and (!(Test-Path -LiteralPath (Join-Path $target $file.FullName)) -or (Get-Item -LiteralPath (Join-Path $target $file.FullName)).Length -ne $file.Length)) { throw 'Extraction missing or incomplete; inspect before repairing' }
  }
} finally { $zip.Dispose() }
$version = (& $exe --version | Out-String)
if ($version -notmatch 'client version is 0\.40\.16|ollama version is 0\.40\.16') { throw 'Unexpected extracted runtime version' }
[ordered]@{ version = '0.40.16'; source = 'https://github.com/ollama/ollama/releases/download/v0.40.16/ollama-windows-amd64.zip'; archiveSize = 1618244995; archiveSha256 = $expected; executableSha256 = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash.ToLowerInvariant(); installedAt = [DateTime]::UtcNow.ToString('o'); approvalReference = 'DECISION-c54615f2'; method = 'portable extraction; no installer/service/startup/PATH/machine-policy changes' } | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $PSScriptRoot 'runtime-artifact.json')
Get-Content (Join-Path $PSScriptRoot 'runtime-artifact.json')
