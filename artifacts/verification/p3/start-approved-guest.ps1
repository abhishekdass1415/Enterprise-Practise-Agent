$ErrorActionPreference='Stop'
$repository=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
$pointer=Get-Content -LiteralPath (Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\agentuser-trial-receipt.json') -Raw|ConvertFrom-Json
if($pointer.nonce -notmatch '^[a-f0-9]{32}$' -or $pointer.bundle -ne ('C:\ProgramData\EnterpriseAgentP3-'+$pointer.nonce)){throw 'Unexpected bundle'}
$authority=Join-Path $pointer.bundle 'authority'
$receipt=Get-Content -LiteralPath (Join-Path $authority 'owner-receipt.json') -Raw|ConvertFrom-Json
if($receipt.ownerSid -ne [Security.Principal.WindowsIdentity]::GetCurrent().User.Value){throw 'Normal owner account required'}
$approval=Get-Content -LiteralPath (Join-Path $authority 'execution-approval.json') -Raw|ConvertFrom-Json
if($approval.nonce -ne $pointer.nonce -or $approval.source -ne 'interactive-administrator' -or $approval.planSha256 -ne (Get-FileHash -LiteralPath (Join-Path $authority 'execution-plan.json')).Hash.ToLowerInvariant()){throw 'Exact operator plan approval required before guest startup'}
$plan=Get-Content -LiteralPath (Join-Path $authority 'execution-plan.json') -Raw|ConvertFrom-Json
$manifest=Get-Content -LiteralPath (Join-Path $pointer.bundle 'manifest.json') -Raw|ConvertFrom-Json
if($approval.approverSid -ne $receipt.ownerSid -or $plan.manifestSha256 -ne (Get-FileHash -LiteralPath (Join-Path $pointer.bundle 'manifest.json')).Hash.ToLowerInvariant() -or $manifest.files.'guest-network-target.json' -ne (Get-FileHash -LiteralPath (Join-Path $pointer.bundle 'guest-network-target.json')).Hash.ToLowerInvariant()){throw 'Approved guest manifest changed'}
$target=Get-Content -LiteralPath (Join-Path $pointer.bundle 'guest-network-target.json') -Raw|ConvertFrom-Json
if($target.lifecycle -ne 'start-after-approval' -or $target.nonce -notmatch '^[a-f0-9]{32}$' -or $target.guestDirectory -ne ('/tmp/epa-p3-net-'+$target.nonce) -or $target.runNonce -ne $pointer.nonce -or $target.distro -ne 'Ubuntu'){throw 'Unexpected guest target'}
if($target.ipv4 -notmatch '^192\.168\.\d{1,3}\.\d{1,3}$' -or $target.ipv6 -notmatch '^fe80::[0-9a-f:]+$'){throw 'Unsupported endpoint; no substitution'}
foreach($port in @($target.http4,$target.http6)){if($port -lt 1024 -or $port -gt 65535){throw 'Invalid fixed listener port'}}
$current=(& wsl.exe -d Ubuntu --exec hostname -I).Trim().Split(' ',[StringSplitOptions]::RemoveEmptyEntries)
if($LASTEXITCODE -ne 0 -or $target.ipv4 -notin $current){throw 'Guest address changed; review a new plan'}
if((& wsl.exe -d Ubuntu --exec wslinfo --networking-mode).Trim() -ne 'nat'){throw 'Guest mode changed'}
$source=Join-Path $PSScriptRoot 'wsl-network-fixture.py'
if((Get-FileHash -LiteralPath $source).Hash.ToLowerInvariant() -ne $target.serverSourceSha256){throw 'Guest program changed after plan review'}
$program='/tmp/epa-p3-program-'+$target.nonce+'/listener.py'
& wsl.exe -d Ubuntu -u root --exec /usr/bin/install -D -m 700 '/mnt/e/Enterprise Practise Agent/artifacts/verification/p3/wsl-network-fixture.py' $program
if($LASTEXITCODE -ne 0){throw 'Guest program staging failed'}
$copied=(& wsl.exe -d Ubuntu -u root --exec sha256sum $program).Split(' ')[0]
if($copied -ne $target.serverSourceSha256){throw 'Guest staged program hash mismatch'}
& wsl.exe -d Ubuntu -u root --exec python3 -I $program --ipv4 $target.ipv4 --ipv6 $target.ipv6 --nonce $target.nonce --out $target.guestDirectory --http4 $target.http4 --http6 $target.http6 --seconds 1800
if($LASTEXITCODE -ne 0){throw 'Guest startup/run failed; no fallback port or target'}
