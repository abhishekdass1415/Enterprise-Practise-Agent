$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot 'JobHost.cs'
$output = Join-Path $PSScriptRoot 'mxc-v1.0.1\job-host.exe'
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (![Environment]::Is64BitProcess -or !(Test-Path -LiteralPath $compiler)) { throw 'Reviewed x64 .NET Framework compiler unavailable; no download or alternative compiler' }
if (!(Test-Path -LiteralPath (Split-Path $output))) { throw 'Inspected candidate directory missing' }
& $compiler /nologo /platform:x64 "/out:$output" $source
if ($LASTEXITCODE -ne 0) { throw 'JobHost compilation failed' }
[pscustomobject]@{SourceHash=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash;ExecutableHash=(Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash;Path=$output} | ConvertTo-Json
