param([switch]$ProvisionOnly, [switch]$ApprovePlan,[switch]$RetireStale026)
$ErrorActionPreference = 'Stop'
if ($PSScriptRoot -notmatch '^C:\\ProgramData\\EnterpriseAgentP7Check-[a-f0-9]{32}\\authority$') { throw 'Run the protected staged copy only' }
$bundle = Split-Path -Parent $PSScriptRoot
if ((Get-Item -LiteralPath $bundle).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Reparse bundle refused' }
$receipt = Get-Content (Join-Path $PSScriptRoot 'receipt.json') -Raw | ConvertFrom-Json
$owner = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if ($owner -ne $receipt.ownerSid -or (Get-Acl $bundle).GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $owner) { throw 'Original owner account required' }
if ($bundle -ne ('C:\ProgramData\EnterpriseAgentP7Check-' + $receipt.nonce)) { throw 'Bundle binding changed' }
$manifest = Get-Content (Join-Path $bundle 'manifest.json') -Raw | ConvertFrom-Json
if ((Get-FileHash (Join-Path $bundle 'manifest.json')).Hash.ToLowerInvariant() -ne $receipt.manifestSha256 -or (Get-FileHash (Join-Path $PSScriptRoot 'plan.json')).Hash.ToLowerInvariant() -ne $manifest.planSha256) { throw 'Reviewed scope changed' }
foreach ($entry in $manifest.files.PSObject.Properties) { if ((Get-FileHash (Join-Path $bundle $entry.Name)).Hash.ToLowerInvariant() -ne $entry.Value) { throw 'Staged implementation changed' } }
foreach ($entry in $manifest.runtimes.PSObject.Properties) { if ((Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant() -ne $entry.Value) { throw 'Runtime changed' } }
foreach ($entry in $manifest.coordinator.PSObject.Properties) { if ((Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant() -ne $entry.Value) { throw 'Coordinator changed; refresh unapproved plan before review' } }
if ((Get-FileHash (Join-Path $PSScriptRoot 'review.md')).Hash.ToLowerInvariant() -ne $receipt.reviewSha256) { throw 'Review text changed' }
if ((Get-FileHash $MyInvocation.MyCommand.Path).Hash.ToLowerInvariant() -ne $receipt.launcherSha256) { throw 'Provisioner changed' }
$worker = Get-LocalUser AgentUser
if (!$worker.Enabled -or $worker.SID.Value -ne $manifest.workerSid) { throw 'Standard worker unavailable' }
$admins = Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID) { throw 'Worker must remain standard' }
if (!$ProvisionOnly) { [ordered]@{ status='preview'; bundle=$bundle; task=('EnterpriseAgentP7Check-'+$receipt.nonce); passwordUsed=$false; startsWork=$false } | ConvertTo-Json; return }
if (!$ApprovePlan) { throw 'Explicit reviewed setup approval required' }
if (!$RetireStale026) { throw 'Review the exact stale-task retirement and pass -RetireStale026 explicitly' }
$principal = [System.Security.Principal.WindowsPrincipal]::new([System.Security.Principal.WindowsIdentity]::GetCurrent())
if (!$principal.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Administrator provisioning required' }
if (Test-Path (Join-Path $PSScriptRoot 'approval.json')) { throw 'Previously approved bundle; inspect instead of replaying' }
if (Test-Path (Join-Path $bundle 'reports/ready.json')) { throw 'Previously attempted bundle; reconcile first' }
$service = New-Object -ComObject Schedule.Service; $service.Connect(); $folder = $service.GetFolder('\')
$oldBundle='C:\ProgramData\EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4'
$oldName='EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4'
if((Get-FileHash (Join-Path $oldBundle 'manifest.json')).Hash.ToLowerInvariant() -ne '5855c52ec469a8ab686a604f618fa0862d04dcf19de2f94c611b1d66e05ab656'){throw 'Old manifest changed; do not retire'}
foreach($name in @('authority/execution-approval.json','reports/ready.json','reports/result.json','reports/stopped.json')){if(Test-Path (Join-Path $oldBundle $name)){throw 'Old task may have run; inspect instead of retiring'}}
$oldManifest=Get-Content (Join-Path $oldBundle 'manifest.json') -Raw|ConvertFrom-Json
foreach($entry in $oldManifest.files.PSObject.Properties){if((Get-FileHash (Join-Path $oldBundle $entry.Name)).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Old code changed'}}
$old=$folder.GetTask($oldName);$od=$old.Definition
$oldSid=if($od.Principal.UserId -match '^S-1-5-'){$od.Principal.UserId}else{([Security.Principal.NTAccount]::new($od.Principal.UserId)).Translate([Security.Principal.SecurityIdentifier]).Value}
if($oldSid -ne $manifest.workerSid -or $od.Principal.LogonType -ne 3 -or $od.Principal.RunLevel -ne 0 -or $od.Actions.Count -ne 1 -or $od.Actions.Item(1).Path -ne $manifest.node -or $od.Actions.Item(1).Arguments -ne ('"'+$oldBundle+'\worker.mjs"') -or $od.Actions.Item(1).WorkingDirectory -ne $oldBundle -or @($old.GetInstances(0)).Count -ne 0 -or $old.LastTaskResult -ne 267011){throw 'Old task is not attributable and never-run'}
$old.Enabled=$false;$folder.DeleteTask($oldName,0)
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'retired-stale-task.json'),(@{task=$oldName;status='retired-never-run-task';bundlePreserved=$true;at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$definition = $service.NewTask(0)
$definition.RegistrationInfo.Description = 'P7 fixed changed-OS qualification runner ' + $receipt.nonce
$definition.Principal.UserId = $worker.SID.Value; $definition.Principal.LogonType = 3; $definition.Principal.RunLevel = 0
$definition.Settings.Enabled=$true; $definition.Settings.AllowDemandStart=$true; $definition.Settings.StartWhenAvailable=$false
$definition.Settings.DisallowStartIfOnBatteries=$false; $definition.Settings.StopIfGoingOnBatteries=$false
$definition.Settings.MultipleInstances=2; $definition.Settings.ExecutionTimeLimit='PT25M'
$action=$definition.Actions.Create(0); $action.Path=$manifest.node; $action.Arguments='"'+(Join-Path $bundle 'worker.mjs')+'"'; $action.WorkingDirectory=$bundle
$sddl='D:P(A;;GA;;;SY)(A;;GA;;;BA)(A;;GA;;;'+$owner+')(A;;GRGX;;;'+$worker.SID.Value+')'
$approval=[ordered]@{ nonce=$receipt.nonce; planSha256=$manifest.planSha256; manifestSha256=$receipt.manifestSha256; source='interactive-administrator'; approverSid=$owner; approvedAt=[DateTime]::UtcNow.ToString('o') }
$stream=[IO.File]::Open((Join-Path $PSScriptRoot 'approval.json'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try { $bytes=[Text.Encoding]::UTF8.GetBytes(($approval|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true) } finally { $stream.Dispose() }
# Create-only fixed task. No launch, trigger, password, S4U or administrator worker.
$null=$folder.RegisterTaskDefinition(('EnterpriseAgentP7Check-'+$receipt.nonce),$definition,18,$worker.SID.Value,$null,3,$sddl)
[ordered]@{status='provisioned-awaiting-application-plan-approval';nonce=$receipt.nonce;passwordUsed=$false;started=$false} | ConvertTo-Json

