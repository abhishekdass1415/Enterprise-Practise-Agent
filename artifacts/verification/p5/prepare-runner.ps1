param([ValidateSet('existing-313','isolated-312')][string]$PythonSetup='existing-313', [ValidateSet('original','negative','refresh')][string]$RunnerSlot='original')
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$slotSuffix=if($RunnerSlot -eq 'original'){''}else{'-'+$RunnerSlot}
$pointer=Join-Path $repo ('.genesis/local/p5'+$slotSuffix+'-runner.json')
if (Test-Path -LiteralPath $pointer) { throw 'Existing P5 bundle pointer; inspect and reconcile before preparing another' }
$intentPath=Join-Path $repo ('.genesis/local/p5'+$slotSuffix+'-preparation-intent.json')
if (Test-Path -LiteralPath $intentPath) {throw 'Existing preparation intent; inspect its effects before preparing another bundle'}
$owner=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
$worker=Get-LocalUser AgentUser
if (!$worker.Enabled -or $worker.SID -eq $owner) { throw 'Normal owner and distinct standard worker required' }
if ($worker.SID.Value -ne 'S-1-5-21-3134828727-3944188594-1380357927-1009') { throw 'Accepted development worker identity changed; requalification required' }
$admins=Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID) { throw 'Worker is administrator' }
$node='C:\Program Files\nodejs\node.exe'; $python='C:\Python313\python.exe'; $git='C:\Program Files\Git\cmd\git.exe'
if ($PythonSetup -eq 'isolated-312') {
  $python='C:\Users\acer\AppData\Local\Programs\Python\Python312\python.exe'
  if ((Get-FileHash $python).Hash -ne '42AC541168E97DEDB9AABD8BE335539FC41C682E414B9E8D137B164FB68683B0') { throw 'Proposed Python3.12 source changed' }
} elseif ((Get-FileHash $python).Hash -ne '5341746F92483A93E44C313DE830F2FBA2956F0759094404A16B2FED06C9A2ED') { throw 'Python baseline changed' }
& $python -I -S -B -c 'import ast,json,pathlib'
if ($LASTEXITCODE -ne 0) { throw 'Selected Python cannot initialize its standard library; choose and approve setup before staging' }
$mxc=Join-Path $repo 'tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe'
$job=Join-Path $repo 'tools/execution-helper/mxc-v1.0.1/job-host.exe'
if ((Get-FileHash $mxc).Hash -ne '090F5D1F7BB93104AB08DCD4E8034EF954AEEFCDAF6658DDE5F7DFF4CFC12F3A' -or (Get-FileHash $job).Hash -ne '1A819809AAA807DAE5D8FEB83BE1D20E7B07367C039C3A75BA2C796A870866E5') { throw 'Qualified native helper changed' }
$nonce=[guid]::NewGuid().ToString('N'); $bundle=Join-Path $env:ProgramData ('EnterpriseAgentP5-'+$nonce)
[IO.File]::WriteAllText($intentPath,(@{nonce=$nonce;bundle=$bundle;status='preparing';pythonSetup=$PythonSetup;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
New-Item -ItemType Directory -Path $bundle | Out-Null
function Protect-Directory([string]$path,[string]$rights) {
  $acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
  foreach($sid in @($owner.Value,'S-1-5-18','S-1-5-32-544')) { $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow')) }
  if($rights){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,$rights,'ContainerInherit,ObjectInherit','None','Allow'))}
  (Get-Item -LiteralPath $path).SetAccessControl($acl)
}
Protect-Directory $bundle 'ReadAndExecute'
foreach($name in @('authority','workspace','requests','control','reports','scratch')) {New-Item -ItemType Directory -Path (Join-Path $bundle $name)|Out-Null}
Protect-Directory (Join-Path $bundle 'authority') ''
foreach($name in @('reports','scratch')) {Protect-Directory (Join-Path $bundle $name) 'Modify'}
$utf8=[Text.UTF8Encoding]::new($false)
$pythonInventory=$null; $pythonReadFiles=@()
if ($PythonSetup -eq 'isolated-312') {
  # Operator must have the actual owner's setup choice. The agent never selects this branch as fallback.
  $sourceRoot=Split-Path -Parent $python; $copyRoot=Join-Path $bundle 'python'
  if((Get-Item -LiteralPath $sourceRoot).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked source runtime root refused'}
  New-Item -ItemType Directory -Path $copyRoot|Out-Null
  foreach($name in @('python.exe','python3.dll','python312.dll','vcruntime140.dll','vcruntime140_1.dll','LICENSE.txt')) {
    $source=Join-Path $sourceRoot $name
    if ((Get-Item -LiteralPath $source).Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'Linked runtime source refused'}
    Copy-Item -LiteralPath $source -Destination (Join-Path $copyRoot $name)
  }
  function Copy-StandardLibrary([string]$source,[string]$target) {
    if((Get-Item -LiteralPath $source).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked source library refused'}
    New-Item -ItemType Directory -Path $target|Out-Null
    foreach($item in Get-ChildItem -LiteralPath $source -Force) {
      if($item.Name -in @('site-packages','__pycache__') -or $item.Extension -in @('.pyc','.pyo')) {continue}
      if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked runtime entry refused'}
      if($item.PSIsContainer){Copy-StandardLibrary $item.FullName (Join-Path $target $item.Name)}
      else{Copy-Item -LiteralPath $item.FullName -Destination (Join-Path $target $item.Name)}
    }
  }
  foreach($name in @('Lib','DLLs')){Copy-StandardLibrary (Join-Path $sourceRoot $name) (Join-Path $copyRoot $name)}
  $python=Join-Path $copyRoot 'python.exe'
  & $python -I -S -B -c 'import ast,json,pathlib,sys; assert sys.version_info[:3] == (3,12,0); root=pathlib.Path(sys.executable).parent.resolve(); assert pathlib.Path(sys.base_prefix).resolve()==root; assert pathlib.Path(ast.__file__).resolve().is_relative_to(root)'
  if($LASTEXITCODE -ne 0){throw 'Copied runtime unusable; preserve bundle for inspection'}
  $inventory=[ordered]@{};foreach($file in Get-ChildItem -LiteralPath $copyRoot -Recurse -File){$relative=$file.FullName.Substring($bundle.Length+1);$inventory[$relative]=(Get-FileHash -LiteralPath $file.FullName).Hash.ToLowerInvariant()}
  $pythonInventory='python-inventory.json'
  [IO.File]::WriteAllText((Join-Path $bundle $pythonInventory),($inventory|ConvertTo-Json),$utf8)
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'python-read-files.py') -Destination (Join-Path $bundle 'python-read-files.py')
  $selected=(& $python -I -S -B (Join-Path $bundle 'python-read-files.py')) | ConvertFrom-Json
  if($LASTEXITCODE -ne 0){throw 'Fixed-check runtime read inventory failed'}
  foreach($name in $selected){$absolute=[IO.Path]::GetFullPath((Join-Path $copyRoot $name));if(!$absolute.StartsWith($copyRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Runtime read escapes copy'};$pythonReadFiles+=$absolute.Substring($bundle.Length+1)}
}
if(!$pythonReadFiles.Count){throw 'Required explicit fixed-check runtime read inventory unavailable'}
foreach($name in @('worker.mjs','native-tool.mjs','acceptance.py')) {Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination (Join-Path $bundle $name)}
Copy-Item -LiteralPath (Join-Path $repo 'dist/repository.js') -Destination (Join-Path $bundle 'repository.js')
Copy-Item -LiteralPath (Join-Path $repo 'artifacts/verification/p3/dispatch-control.mjs') -Destination (Join-Path $bundle 'dispatch-control.mjs')
Copy-Item -LiteralPath $mxc -Destination (Join-Path $bundle 'wxc-exec.exe');Copy-Item -LiteralPath $job -Destination (Join-Path $bundle 'job-host.exe')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'LICENSE-MXC.txt') -Destination (Join-Path $bundle 'LICENSE-MXC.txt')
$workspace=Join-Path $bundle 'workspace'
[IO.File]::WriteAllText((Join-Path $workspace 'calc.py'),"def add(a, b):`n    return a - b`n",$utf8)
[IO.File]::WriteAllText((Join-Path $workspace 'notes.txt'),"fixture indexed baseline`n",$utf8)
& $git -C $workspace init --quiet; if($LASTEXITCODE -ne 0){throw 'Disposable Git init failed'}
& $git -C $workspace add -- calc.py notes.txt; if($LASTEXITCODE -ne 0){throw 'Disposable Git indexing failed'}
[IO.File]::WriteAllText((Join-Path $workspace 'notes.txt'),"employee modified work; preserve exactly`n",$utf8)
[IO.File]::WriteAllText((Join-Path $workspace 'untracked.txt'),"employee untracked work; preserve exactly`n",$utf8)
$branch=(& $git -C $workspace symbolic-ref --short HEAD).Trim();if($LASTEXITCODE -ne 0){throw 'Fixture branch discovery failed'}
$acl=Get-Acl (Join-Path $workspace 'calc.py');$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,'Modify','Allow'));Set-Acl -LiteralPath (Join-Path $workspace 'calc.py') -AclObject $acl
$files=[ordered]@{};foreach($name in @('worker.mjs','native-tool.mjs','acceptance.py','repository.js','dispatch-control.mjs','wxc-exec.exe','job-host.exe')){$files[$name]=(Get-FileHash (Join-Path $bundle $name)).Hash.ToLowerInvariant()}
if($pythonInventory){$files[$pythonInventory]=(Get-FileHash (Join-Path $bundle $pythonInventory)).Hash.ToLowerInvariant()}
$files['python-read-files.py']=(Get-FileHash (Join-Path $bundle 'python-read-files.py')).Hash.ToLowerInvariant()
$runtimes=[ordered]@{};foreach($path in @($node,$python,$git)){$runtimes[$path]=(Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant()}
$baseline=[ordered]@{};foreach($name in @('calc.py','notes.txt','untracked.txt')){$baseline[$name]=(Get-FileHash (Join-Path $workspace $name)).Hash.ToLowerInvariant()}
$readonlyFiles=@('workspace/calc.py','workspace/notes.txt','workspace/untracked.txt')
foreach($file in Get-ChildItem -LiteralPath (Join-Path $workspace '.git') -Recurse -Force){if($file.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked Git metadata refused'};if(!$file.PSIsContainer){$readonlyFiles+=$file.FullName.Substring($bundle.Length+1)}}
$coordinator=[ordered]@{};foreach($name in @('repository-task.js','repository-ui.js','repository-recovery.js','repository.js','execution.js','model.js','evidence.js','cli.js')){$path=Join-Path $repo ('dist/'+$name);$coordinator[$path]=(Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant()}
foreach($name in @('package.json','package-lock.json','artifacts/verification/p5/verify-repository.mjs','artifacts/verification/p5/verify-negative-run.mjs','artifacts/verification/p5/run-negative-tests.mjs','artifacts/verification/p5/inspect-interrupted.mjs')){$path=Join-Path $repo $name;$coordinator[$path]=(Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant()}
$gitMetadata=[ordered]@{};foreach($name in @('HEAD','config','index')){$gitMetadata[$name]=(Get-FileHash (Join-Path $workspace ('.git/'+$name))).Hash.ToLowerInvariant()}
$model=Get-Content (Join-Path $repo 'artifacts/verification/p4/approved-configuration.json') -Raw|ConvertFrom-Json
$model.protocol='ollama-json-repository-v1'
$policy=[ordered]@{version=1;purpose='p5-disposable-python';nonce=$nonce;allow=$true;revision='owner-development-baseline-v1'}
[IO.File]::WriteAllText((Join-Path $bundle 'authority/policy.json'),($policy|ConvertTo-Json),$utf8)
$policyHash=(Get-FileHash (Join-Path $bundle 'authority/policy.json')).Hash.ToLowerInvariant()
$plan=[ordered]@{version=1;purpose='p5-disposable-python';nonce=$nonce;workspace=$workspace;ownerSid=$owner.Value;workerSid=$worker.SID.Value;task='Fix add(a,b) to return the sum; preserve employee files';writableFiles=@('calc.py');check='python-addition';network='deny-all';files=$files;runtimes=$runtimes;coordinator=$coordinator;model=$model;baseline=$baseline;policySha256=$policyHash;pythonSetup=$PythonSetup;pythonInventory=$pythonInventory;durationMinutes=20;limits='Fixed disposable task, not a general repository runner. No delete/reset/stash/commit/push/download. Task removal only after attributed worker drain.'}
$plan['readonlyFiles']=$readonlyFiles;$plan['pythonReadFiles']=$pythonReadFiles;$plan['gitInspection']='Git index/hash observations and no-index diff from scratch; no git status or workspace execute grant'
$qualification=if($RunnerSlot -eq 'negative'){'cancel-first-native-action'}else{'bounded-edit'}
$plan['qualification']=$qualification
$plan['qualificationInstructions']=if($RunnerSlot -eq 'negative'){'Request changes, review revision 2, then approve. First native action writes a synthetic active marker and waits five seconds; application requests cancellation while it is running. Explicit recovery only inspects effects and records direction for a fresh protected runner; it never replays this consumed bundle.'}else{'Approve one real local-model edit/test/diff task under current sources.'}
[IO.File]::WriteAllText((Join-Path $bundle 'authority/plan.json'),($plan|ConvertTo-Json -Depth 8),$utf8)
$manifest=[ordered]@{version=1;purpose='p5-disposable-python';nonce=$nonce;repository=$repo;ownerSid=$owner.Value;workerSid=$worker.SID.Value;node=$node;python=$python;pythonSetup=$PythonSetup;pythonInventory=$pythonInventory;pythonReadFiles=$pythonReadFiles;git=$git;files=$files;readonlyFiles=$readonlyFiles;runtimes=$runtimes;coordinator=$coordinator;model=$model;baseline=$baseline;branch=$branch;gitMetadata=$gitMetadata;policySha256=$policyHash;planSha256=(Get-FileHash (Join-Path $bundle 'authority/plan.json')).Hash.ToLowerInvariant()}
$manifest['qualification']=$qualification
[IO.File]::WriteAllText((Join-Path $bundle 'manifest.json'),($manifest|ConvertTo-Json -Depth 8),$utf8)
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'provision-task.ps1') -Destination (Join-Path $bundle 'authority/provision-task.ps1')
$receipt=[ordered]@{nonce=$nonce;bundle=$bundle;ownerSid=$owner.Value;manifestSha256=(Get-FileHash (Join-Path $bundle 'manifest.json')).Hash.ToLowerInvariant();launcherSha256=(Get-FileHash (Join-Path $bundle 'authority/provision-task.ps1')).Hash.ToLowerInvariant();createdAt=[DateTime]::UtcNow.ToString('o')}
[IO.File]::WriteAllText((Join-Path $bundle 'authority/receipt.json'),($receipt|ConvertTo-Json),$utf8)
[IO.File]::WriteAllText($pointer,($receipt|ConvertTo-Json),$utf8)
[IO.File]::WriteAllText($intentPath,(@{nonce=$nonce;bundle=$bundle;status='prepared-not-approved-or-executed';pythonSetup=$PythonSetup;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
$receipt|ConvertTo-Json
