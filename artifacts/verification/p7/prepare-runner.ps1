param([switch]$Prepare,[ValidateSet('original','checker-v2','checker-v3')][string]$Slot='original')
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$suffix=if($Slot -eq 'original'){''}else{'-'+$Slot}
$pointer=Join-Path $repo ('.genesis/local/p7'+$suffix+'-runner.json')
$intent=Join-Path $repo ('.genesis/local/p7'+$suffix+'-preparation-intent.json')
if($Slot -ne 'checker-v3'){throw 'Use the explicitly amended checker-v3 slot; preserve the earlier bundles'}
$prior=Get-Content (Join-Path $repo '.genesis/local/p7-prior-bundle-inspection-v3.json') -Raw|ConvertFrom-Json
if($prior.status -ne 'unused-provisioned-prior-bundle-inspected-no-replay' -or $prior.nonce -ne '86ef0c6d54ed4942a3c0c78f554d796b' -or $prior.requests -ne 0 -or $prior.applicationStarted -ne $false -or $prior.task.running -ne 0){throw 'Prior unused bundle must be inspected before a fresh plan'}
if($prior.checkerV2.approved -ne $false -or $prior.checkerV2.applicationStarted -ne $false -or $prior.checkerV2.requests -ne 0 -or $prior.checkerV2.unchanged -ne $true){throw 'Previous checker-v2 staging must be reconciled'}
if((Test-Path -LiteralPath $pointer) -or (Test-Path -LiteralPath $intent)){throw 'Existing preparation requires inspection; never replay'}
$owner=[Security.Principal.WindowsIdentity]::GetCurrent().User
if(([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Prepare from the normal owner account'}
$worker=Get-LocalUser AgentUser
if(!$worker.Enabled -or $worker.SID.Value -ne 'S-1-5-21-3134828727-3944188594-1380357927-1009' -or $worker.SID -eq $owner){throw 'Accepted distinct worker required'}
$admins=Get-LocalGroup -SID 'S-1-5-32-544'
if(Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID){throw 'Standard worker required'}
if(!$Prepare){@{status='preview';copies='1063 inventoried local Python/library files plus fixed worker/checker/helpers and public source';downloads=$false;installs=$false;startsWork=$false;policyChanges='new bundle ACLs only'}|ConvertTo-Json;return}
$utf8=[Text.UTF8Encoding]::new($false)
$nonce=[guid]::NewGuid().ToString('N');$bundle=Join-Path $env:ProgramData ('EnterpriseAgentP7-'+$nonce)
[IO.File]::WriteAllText($intent,(@{nonce=$nonce;bundle=$bundle;status='preparing-not-approved';at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
New-Item -ItemType Directory -Path $bundle|Out-Null
function Protect([string]$path,[string]$rights){
 $acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
 foreach($sid in @($owner.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
 if($rights){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,$rights,'ContainerInherit,ObjectInherit','None','Allow'))}
 (Get-Item -LiteralPath $path).SetAccessControl($acl)
}
Protect $bundle 'ReadAndExecute'
foreach($name in @('authority','workspace','requests','control','reports','scratch','runtime')){New-Item -ItemType Directory -Path (Join-Path $bundle $name)|Out-Null}
Protect (Join-Path $bundle 'authority') ''
foreach($name in @('reports','scratch')){Protect (Join-Path $bundle $name) 'Modify'}
& 'C:\Program Files\nodejs\node.exe' (Join-Path $PSScriptRoot 'prepare-files.mjs') $bundle $owner.Value $worker.SID.Value
if($LASTEXITCODE -ne 0){throw 'Preparation incomplete; inspect intent before continuing'}
$target=Join-Path $bundle 'workspace/backend/services/dataset_service.py'
$acl=Get-Acl -LiteralPath $target
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,'Modify','Allow'))
Set-Acl -LiteralPath $target -AclObject $acl
$receipt=Get-Content (Join-Path $bundle 'authority/receipt.json') -Raw|ConvertFrom-Json
[IO.File]::WriteAllText($pointer,($receipt|ConvertTo-Json),$utf8)
[IO.File]::WriteAllText($intent,(@{nonce=$nonce;bundle=$bundle;status='prepared-not-approved-or-executed';at=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
$receipt|ConvertTo-Json
