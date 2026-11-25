$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$pointer=Join-Path $repo '.genesis/local/p5-runner.json';$r=Get-Content $pointer -Raw|ConvertFrom-Json;$bundle=$r.bundle
if($bundle -ne 'C:\ProgramData\EnterpriseAgentP5-8c874371e3e54421973b4d0bc37d3abc'){throw 'Expected unstarted bundle only'}
$authority=Join-Path $bundle 'authority';$m=Get-Content (Join-Path $bundle 'manifest.json') -Raw|ConvertFrom-Json
if((Test-Path (Join-Path $authority 'task.sqlite')) -or (Test-Path (Join-Path $bundle 'reports/ready.json'))){throw 'Attempted bundle requires reconciliation'}
if((Get-FileHash (Join-Path $bundle 'manifest.json')).Hash.ToLowerInvariant() -ne $r.manifestSha256){throw 'Previous manifest changed'}
$s=New-Object -ComObject Schedule.Service;$s.Connect();$task=$s.GetFolder('\').GetTask(('EnterpriseAgentP5-'+$m.nonce));$d=$task.Definition
$sid=if($d.Principal.UserId -match '^S-1-5-[0-9-]+$'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value}
if($sid -ne $m.workerSid -or @($task.GetInstances(0)).Count -ne 0 -or $d.Triggers.Count -ne 0 -or !$task.Enabled){throw 'Worker is not the expected idle provisioned task'}
$history=Join-Path $authority 'history';if(Test-Path $history){throw 'Revision already prepared; inspect rather than replay'}
$allowed=@((Join-Path $repo 'dist/execution.js'),(Join-Path $repo 'dist/repository-task.js'))
foreach($entry in $m.coordinator.PSObject.Properties){$hash=(Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant();if($hash -ne $entry.Value -and $entry.Name -notin $allowed){throw 'Unexpected coordinator scope change'}}
New-Item -ItemType Directory -Path $history|Out-Null
foreach($name in @('plan.json','receipt.json')){Copy-Item -LiteralPath (Join-Path $authority $name) -Destination (Join-Path $history $name)}
Copy-Item -LiteralPath (Join-Path $bundle 'manifest.json') -Destination (Join-Path $history 'manifest.json')
$previousApproval=(Get-FileHash (Join-Path $authority 'approval.json')).Hash.ToLowerInvariant()
foreach($entry in $m.coordinator.PSObject.Properties){$entry.Value=(Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant()}
$plan=Get-Content (Join-Path $authority 'plan.json') -Raw|ConvertFrom-Json;$plan.coordinator=$m.coordinator
$plan|Add-Member -NotePropertyName revisionReason -NotePropertyValue 'Resolve Task Scheduler account name to SID before comparison; no task, worker, model, Python or permission expansion'
$utf8=[Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText((Join-Path $authority 'plan.json'),($plan|ConvertTo-Json -Depth 8),$utf8)
$m.planSha256=(Get-FileHash (Join-Path $authority 'plan.json')).Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $bundle 'manifest.json'),($m|ConvertTo-Json -Depth 8),$utf8)
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'reapprove-plan.ps1') -Destination (Join-Path $authority 'reapprove-plan.ps1')
$r.manifestSha256=(Get-FileHash (Join-Path $bundle 'manifest.json')).Hash.ToLowerInvariant()
$r|Add-Member -NotePropertyName previousApprovalSha256 -NotePropertyValue $previousApproval
$r|Add-Member -NotePropertyName reapprovalScriptSha256 -NotePropertyValue (Get-FileHash (Join-Path $authority 'reapprove-plan.ps1')).Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $authority 'receipt.json'),($r|ConvertTo-Json),$utf8)
[IO.File]::WriteAllText($pointer,($r|ConvertTo-Json),$utf8)
@{status='revised-scope-awaiting-real-owner-approval';bundle=$bundle;oldApprovalPreserved=$true;taskChanged=$false}|ConvertTo-Json
