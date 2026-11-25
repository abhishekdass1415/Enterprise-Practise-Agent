# Explicit owner-run restart of the already approved local runtime; no install/download/substitution.
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
if(([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Use ordinary owner PowerShell, not administrator'}
if([Security.Principal.WindowsIdentity]::GetCurrent().User.Value -ne 'S-1-5-21-3134828727-3944188594-1380357927-1001'){throw 'Original owner required'}
$start=Join-Path $repo 'artifacts/verification/p4/start-local-runtime.ps1'
$local=Join-Path $repo '.genesis/local/p4'
$recordFile=Join-Path $local 'runtime-process.json'
if(Test-Path -LiteralPath $recordFile){$old=Get-Content -LiteralPath $recordFile -Raw|ConvertFrom-Json;$existing=Get-Process -Id $old.pid -ErrorAction SilentlyContinue;if($existing -and $existing.StartTime.ToUniversalTime().ToString('o') -eq $old.startedAt){throw 'Recorded runtime still exists; inspect it instead of restarting'}}
$probe=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,11434)
try{$probe.Start()}finally{$probe.Stop()}
$history=Join-Path $repo ('.genesis/local/p7/runtime-start-history-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $history|Out-Null
$files=@{}
foreach($name in @('runtime-process.json','runtime.stdout.log','runtime.stderr.log')){$f=Join-Path $local $name;if(Test-Path -LiteralPath $f){$dest=Join-Path $history $name;Copy-Item -LiteralPath $f -Destination $dest;$files[$name]=(Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash.ToLowerInvariant()}}
@{operation='Explicit owner restart of approved runtime';at=[DateTime]::UtcNow.ToString('o');preserved=$files;downloads=$false;modelSubstitution=$false}|ConvertTo-Json -Depth 4|Set-Content -LiteralPath (Join-Path $history 'intent.json') -Encoding UTF8
& $start
if(!$?){throw 'Approved runtime start failed; inspect preserved records, no fallback'}
@{status='approved-runtime-start-requested-not-qualified';history=$history;qualification='Run existing P5 inspect-runtime.ps1; live identity/control checks still required';downloads=$false}|ConvertTo-Json
