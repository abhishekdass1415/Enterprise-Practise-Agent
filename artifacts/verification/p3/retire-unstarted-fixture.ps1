$ErrorActionPreference='Stop'
if($PSScriptRoot -notmatch '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}\\authority$'){throw 'Protected staged script required'}
$bundle=Split-Path -Parent $PSScriptRoot
$receipt=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'owner-receipt.json') -Raw|ConvertFrom-Json
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if($receipt.bundle -ne $bundle -or $receipt.ownerSid -ne $sid -or $bundle -ne ('C:\ProgramData\EnterpriseAgentP3-'+$receipt.nonce)){throw 'Owner binding mismatch'}
foreach($path in @('application-start.json','owner-verification.json','application-owners.sqlite')){if(Test-Path -LiteralPath (Join-Path $PSScriptRoot $path)){throw 'Application activity exists; cannot classify as unstarted'}}
foreach($path in @('reports\result.json','workspace\native-marker.txt')){if(Test-Path -LiteralPath (Join-Path $bundle $path)){throw 'Worker activity exists'}}
$service=New-Object -ComObject 'Schedule.Service';$service.Connect();$folder=$service.GetFolder('\');$name='EnterpriseAgentP3-'+$receipt.nonce
$task=$folder.GetTask($name);$action=$task.Definition.Actions.Item(1)
if($task.Definition.Actions.Count -ne 1 -or $action.Path -ne 'C:\Program Files\nodejs\node.exe' -or $action.Arguments -ne ('"'+(Join-Path $bundle 'agentuser-run.mjs')+'"')){throw 'Task changed'}
$task.Enabled=$false
if(@($task.GetInstances(0)).Count -ne 0 -or $task.LastTaskResult -ne 267011){throw 'Task may have run; inspect instead of retiring'}
if((Get-FileHash -LiteralPath (Join-Path $bundle 'manifest.json')).Hash -ne $receipt.manifestHash){throw 'Manifest changed'}
foreach($file in $receipt.files.PSObject.Properties){if((Get-FileHash -LiteralPath (Join-Path $bundle $file.Name)).Hash.ToLowerInvariant() -ne $file.Value){throw 'Fixed code changed'}}
$value='EPA_AGENTUSER_CANARY_'+$receipt.nonce
if($receipt.registryValue -ne $value){throw 'Wrong registry target'}
$key=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment',$true)
try{if($key.GetValue($value) -ne ('synthetic-employee-registry-'+$receipt.nonce)){throw 'Canary changed'};$key.DeleteValue($value,$false);if($null -ne $key.GetValue($value)){throw 'Canary remains'}}finally{$key.Close()}
$folder.DeleteTask($name,0)
$record=@{nonce=$receipt.nonce;status='retired-unstarted-fixture';checks=@{syntheticCanaryRemoved=$true;taskNeverRun=$true;taskRemoved=$true};observedAt=(Get-Date).ToUniversalTime().ToString('o');qualification='No execution proof or test pass inferred'}
$record|ConvertTo-Json -Depth 4|Set-Content -LiteralPath (Join-Path $PSScriptRoot 'owner-verification.json') -Encoding UTF8
$record|ConvertTo-Json -Depth 4
