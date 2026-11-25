param([switch]$ApprovePlan)
$ErrorActionPreference='Stop'
if($PSScriptRoot -notmatch '^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}\\authority$'){throw 'Protected staged copy required'}
$bundle=Split-Path -Parent $PSScriptRoot
$receipt=Get-Content (Join-Path $PSScriptRoot 'receipt.json') -Raw|ConvertFrom-Json
$manifest=Get-Content (Join-Path $bundle 'manifest.json') -Raw|ConvertFrom-Json
$owner=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if($receipt.bundle -ne $bundle -or $receipt.ownerSid -ne $owner -or (Get-Acl $bundle).GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $owner){throw 'Original owner required'}
if((Get-FileHash (Join-Path $bundle 'manifest.json')).Hash.ToLowerInvariant() -ne $receipt.manifestSha256 -or (Get-FileHash (Join-Path $PSScriptRoot 'plan.json')).Hash.ToLowerInvariant() -ne $manifest.planSha256){throw 'Revised plan changed'}
if((Get-FileHash $MyInvocation.MyCommand.Path).Hash.ToLowerInvariant() -ne $receipt.reapprovalScriptSha256){throw 'Reapproval script changed'}
foreach($entry in $manifest.files.PSObject.Properties){if((Get-FileHash (Join-Path $bundle $entry.Name)).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Worker code changed'}}
foreach($entry in @($manifest.runtimes.PSObject.Properties)+@($manifest.coordinator.PSObject.Properties)){if((Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Implementation changed'}}
$approvalPath=Join-Path $PSScriptRoot 'approval.json'
if((Get-FileHash $approvalPath).Hash.ToLowerInvariant() -ne $receipt.previousApprovalSha256){throw 'Approval already refreshed or unexpectedly changed; inspect instead of replaying'}
if((Test-Path (Join-Path $bundle 'reports/ready.json')) -or (Test-Path (Join-Path $PSScriptRoot 'task.sqlite'))){throw 'Bundle already attempted'}
$service=New-Object -ComObject Schedule.Service;$service.Connect();$task=$service.GetFolder('\').GetTask(('EnterpriseAgentP5-'+$manifest.nonce));$d=$task.Definition
$sid=if($d.Principal.UserId -match '^S-1-5-[0-9-]+$'){$d.Principal.UserId}else{([Security.Principal.NTAccount]::new($d.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value}
if($sid -ne $manifest.workerSid -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Actions.Item(1).Path -ne $manifest.node -or $d.Actions.Item(1).Arguments -ne ('"'+(Join-Path $bundle 'worker.mjs')+'"') -or $d.Actions.Item(1).WorkingDirectory -ne $bundle -or @($task.GetInstances(0)).Count -ne 0 -or !$task.Enabled -or $d.Triggers.Count -ne 0){throw 'Task is not the unchanged idle reviewed worker'}
if(!$ApprovePlan){@{status='review-required';nonce=$manifest.nonce;change='SID-normalized principal comparison only';startsWork=$false}|ConvertTo-Json;return}
if(!([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Actual administrator approval required'}
$approval=@{nonce=$manifest.nonce;planSha256=$manifest.planSha256;manifestSha256=$receipt.manifestSha256;source='interactive-administrator';approverSid=$owner;approvedAt=[DateTime]::UtcNow.ToString('o')}
$temporary=Join-Path $PSScriptRoot 'approval.revision2.new.json'
$stream=[IO.File]::Open($temporary,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$bytes=[Text.Encoding]::UTF8.GetBytes(($approval|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
[IO.File]::Replace($temporary,$approvalPath,(Join-Path $PSScriptRoot 'history/approval.revision1.json'))
@{status='revised-setup-approved-awaiting-application-plan-approval';nonce=$manifest.nonce;taskModified=$false;started=$false;passwordUsed=$false}|ConvertTo-Json
