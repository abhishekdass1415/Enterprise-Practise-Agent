param([ValidateSet('original','negative','refresh')][string]$RunnerSlot='original')
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$slotSuffix=if($RunnerSlot -eq 'original'){''}else{'-'+$RunnerSlot}
$r=Get-Content (Join-Path $repo ('.genesis/local/p5'+$slotSuffix+'-runner.json')) -Raw|ConvertFrom-Json
if($r.bundle -notmatch '^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$'){throw 'Unexpected bundle'}
$m=Get-Content (Join-Path $r.bundle 'manifest.json') -Raw|ConvertFrom-Json
if((Get-FileHash (Join-Path $r.bundle 'manifest.json')).Hash.ToLowerInvariant() -ne $r.manifestSha256){throw 'Manifest differs'}
$s=New-Object -ComObject Schedule.Service;$s.Connect();$t=$s.GetFolder('\').GetTask(('EnterpriseAgentP5-'+$m.nonce));$d=$t.Definition
$sid=if($d.Principal.UserId -match '^S-1-5-[0-9-]+$'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value}
if($sid -ne $m.workerSid -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Actions.Item(1).Path -ne $m.node -or $d.Actions.Item(1).Arguments -ne ('"'+(Join-Path $r.bundle 'worker.mjs')+'"') -or $d.Actions.Item(1).WorkingDirectory -ne $r.bundle -or $d.Triggers.Count -ne 0){throw 'Worker definition differs'}
foreach($entry in $m.coordinator.PSObject.Properties){if((Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Coordinator pins differ'}}
$a=Get-Content (Join-Path $r.bundle 'authority/approval.json') -Raw|ConvertFrom-Json
@{status='fixed-idle-task-inspected';principalMatches=$true;runningInstances=@($t.GetInstances(0)).Count;enabled=$t.Enabled;triggers=$d.Triggers.Count;approvalCurrent=($a.source -eq 'interactive-administrator' -and $a.approverSid -eq $m.ownerSid -and $a.manifestSha256 -eq $r.manifestSha256 -and $a.planSha256 -eq $m.planSha256);workerStarted=(Test-Path (Join-Path $r.bundle 'reports/ready.json'));taskDatabaseExists=(Test-Path (Join-Path $r.bundle 'authority/task.sqlite'))}|ConvertTo-Json
