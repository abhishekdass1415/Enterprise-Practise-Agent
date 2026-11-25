param([switch]$Prepare)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$pointer=Join-Path $repo '.genesis/local/p7-os-requalification-runner.json'
$intent=Join-Path $repo '.genesis/local/p7-os-requalification-intent.json'
if((Test-Path $pointer) -or (Test-Path $intent)){throw 'Prior preparation must be inspected; no automatic replay'}
$owner=[Security.Principal.WindowsIdentity]::GetCurrent().User;$worker=Get-LocalUser AgentUser
if(([Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Normal owner prepares the draft'}
if(!$worker.Enabled -or $worker.SID.Value -ne 'S-1-5-21-3134828727-3944188594-1380357927-1009' -or $worker.SID -eq $owner){throw 'Accepted distinct worker required'}
$admins=Get-LocalGroup -SID 'S-1-5-32-544';if(Get-LocalGroupMember $admins.Name|Where-Object SID -eq $worker.SID){throw 'Standard worker required'}
if(!$Prepare){@{status='preview';baseline='26300.9818';startsWork=$false;downloads=$false;installs=$false}|ConvertTo-Json;return}
$nonce=[guid]::NewGuid().ToString('N');$bundle=Join-Path $env:ProgramData ('EnterpriseAgentP7Check-'+$nonce);$utf8=[Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText($intent,(@{bundle=$bundle;nonce=$nonce;status='preparing-not-approved'}|ConvertTo-Json),$utf8)
function Protect([string]$path,[string]$rights){$acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false);foreach($sid in @($owner.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))};if($rights){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,$rights,'ContainerInherit,ObjectInherit','None','Allow'))};(Get-Item -LiteralPath $path -Force).SetAccessControl($acl)}
New-Item -ItemType Directory -Path $bundle|Out-Null;Protect $bundle 'ReadAndExecute'
foreach($name in @('authority','workspace','reports','control')){New-Item -ItemType Directory -Path (Join-Path $bundle $name)|Out-Null}
Protect (Join-Path $bundle 'authority') '';foreach($name in @('workspace','reports')){Protect (Join-Path $bundle $name) 'Modify'}
Push-Location -LiteralPath $repo
try{& 'C:\Program Files\nodejs\node.exe' (Join-Path $PSScriptRoot 'prepare-os-files.mjs') $bundle $owner.Value $worker.SID.Value;if($LASTEXITCODE -ne 0){throw 'Preparation incomplete; inspect intent'}}finally{Pop-Location}
Protect (Join-Path $bundle 'workspace/.git') 'ReadAndExecute'
$receipt=Get-Content (Join-Path $bundle 'authority/receipt.json') -Raw|ConvertFrom-Json
[IO.File]::WriteAllText($pointer,($receipt|ConvertTo-Json),$utf8);[IO.File]::WriteAllText($intent,(@{bundle=$bundle;nonce=$nonce;status='prepared-not-approved-or-executed'}|ConvertTo-Json),$utf8)
$receipt|ConvertTo-Json
