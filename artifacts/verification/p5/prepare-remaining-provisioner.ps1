$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$entries=@()
foreach($slot in @('negative','refresh')) {
  $r=Get-Content (Join-Path $repo ('.genesis/local/p5-'+$slot+'-runner.json')) -Raw|ConvertFrom-Json
  if($r.bundle -notmatch '^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$'){throw 'Unexpected bundle'}
  if((Get-FileHash (Join-Path $r.bundle 'manifest.json')).Hash.ToLowerInvariant() -ne $r.manifestSha256 -or (Get-FileHash (Join-Path $r.bundle 'authority/provision-task.ps1')).Hash.ToLowerInvariant() -ne $r.launcherSha256){throw 'Prepared bundle differs'}
  foreach($name in @('authority/approval.json','reports/ready.json','authority/task.sqlite')){if(Test-Path (Join-Path $r.bundle $name)){throw 'Existing approval/activity; inspect instead of replaying'}}
  $entries+=@{slot=$slot;bundle=$r.bundle;manifestSha256=$r.manifestSha256;launcherSha256=$r.launcherSha256;ownerSid=$r.ownerSid}
}
$script=@'
param([switch]$ProvisionOnly,[switch]$ApprovePlan)
$ErrorActionPreference='Stop'
$expected=ConvertFrom-Json '__EXPECTED__'
foreach($entry in $expected){
  if($entry.bundle -notmatch '^C:\\ProgramData\\EnterpriseAgentP5-[a-f0-9]{32}$'){throw 'Unexpected fixed bundle'}
  if((Get-FileHash (Join-Path $entry.bundle 'manifest.json')).Hash.ToLowerInvariant() -ne $entry.manifestSha256 -or (Get-FileHash (Join-Path $entry.bundle 'authority/provision-task.ps1')).Hash.ToLowerInvariant() -ne $entry.launcherSha256){throw 'Reviewed remaining-suite setup differs'}
  foreach($name in @('authority/approval.json','reports/ready.json','authority/task.sqlite')){if(Test-Path (Join-Path $entry.bundle $name)){throw 'Suite partially approved/started; inspect instead of replaying'}}
}
if(!$ProvisionOnly){@{status='preview';startsWork=$false;entries=$expected}|ConvertTo-Json -Depth 5;return}
if(!$ApprovePlan){throw 'Explicit reviewed setup approval required'}
foreach($entry in $expected){& (Join-Path $entry.bundle 'authority/provision-task.ps1') -ProvisionOnly -ApprovePlan}
'@
$literal=$entries|ConvertTo-Json -Depth 4 -Compress
if($literal.Contains("'")){throw 'Unexpected quote in fixed suite receipt'}
$script=$script.Replace('__EXPECTED__',$literal)
$destination=Join-Path $entries[0].bundle 'authority/provision-remaining.ps1'
$stream=[IO.File]::Open($destination,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$bytes=[Text.UTF8Encoding]::new($false).GetBytes($script);$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
$receipt=@{status='remaining-suite-prepared-not-approved-or-started';provisioner=$destination;sha256=(Get-FileHash $destination).Hash.ToLowerInvariant();entries=$entries}
[IO.File]::WriteAllText((Join-Path $repo '.genesis/local/p5-remaining-suite.json'),($receipt|ConvertTo-Json -Depth 5),[Text.UTF8Encoding]::new($false))
$receipt|ConvertTo-Json -Depth 5
