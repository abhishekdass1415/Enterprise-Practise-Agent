param([switch]$Prepare,[switch]$ContinueCopiedRuntimes,[ValidateSet('original','startup-retry','json-retry','lease-retry','policy-retry')][string]$Slot='original')
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$suffix=if($Slot -eq 'original'){''}else{'-'+$Slot}
$pointer=Join-Path $repo ('.genesis/local/p6'+$suffix+'-runner.json')
$intent=Join-Path $repo ('.genesis/local/p6'+$suffix+'-preparation-intent.json')
if($Slot -ne 'original' -and $ContinueCopiedRuntimes){throw 'Original staging recovery applies only to its original slot'}
if((Test-Path -LiteralPath $pointer) -or ((Test-Path -LiteralPath $intent) -and !$ContinueCopiedRuntimes)){throw 'Existing P6 preparation; inspect before creating another'}
if($ContinueCopiedRuntimes -and !(Test-Path -LiteralPath $intent)){throw 'No known partial preparation to continue'}
if($Slot -eq 'startup-retry'){
 $prior=Get-Content (Join-Path $repo '.genesis/local/p6-startup-failure-inspection.json') -Raw|ConvertFrom-Json
 if($prior.status -ne 'consumed-startup-failure-inspected-no-replay' -or $prior.counts.actions -ne 0 -or $prior.counts.modelCalls -ne 0 -or $prior.task.running -ne 0 -or $prior.task.enabled -ne $false -or @($prior.changedBaseline).Count -ne 0 -or @($prior.changedStagedCode).Count -ne 0){throw 'Original startup incident has not been reconciled for a separate fresh workspace'}
}
if($Slot -eq 'json-retry'){
 $prior=Get-Content (Join-Path $repo '.genesis/local/p6-json-failure-inspection.json') -Raw|ConvertFrom-Json
 if($prior.status -ne 'json-ready-race-inspected-no-replay' -or $prior.actions -ne 0 -or $prior.modelCalls -ne 0 -or $prior.owners -ne 0 -or $prior.changedBaseline.Count -ne 0 -or $prior.changedStagedCode.Count -ne 0 -or $prior.stopped.sequence -ne 0){throw 'Previous JSON failure has not been reconciled'}
}
if($Slot -eq 'lease-retry'){
 $prior=Get-Content (Join-Path $repo '.genesis/local/p6-lease-failure-inspection.json') -Raw|ConvertFrom-Json
 if($prior.status -ne 'lease-lock-failure-inspected-no-replay' -or $prior.owners -ne 0 -or $prior.changedBaseline.Count -ne 0 -or $prior.changedStagedCode.Count -ne 0 -or $prior.stopped.sequence -ne 3){throw 'Previous interrupted edit has not been reconciled'}
}
if($Slot -eq 'policy-retry'){
 $prior=Get-Content (Join-Path $repo '.genesis/local/p6-timeout-failure-inspection.json') -Raw|ConvertFrom-Json
 if($prior.status -ne 'native-timeout-inspected-no-replay' -or $prior.owners -ne 0 -or $prior.modelCalls -ne 0 -or $prior.changedBaseline.Count -ne 0 -or $prior.changedStagedCode.Count -ne 0 -or $prior.stopped.sequence -ne 1){throw 'Previous timeout has not been reconciled'}
}
$owner=[Security.Principal.WindowsIdentity]::GetCurrent().User
$worker=Get-LocalUser AgentUser
if(!$worker.Enabled -or $worker.SID.Value -ne 'S-1-5-21-3134828727-3944188594-1380357927-1009' -or $worker.SID -eq $owner){throw 'Accepted distinct standard worker required'}
$admins=Get-LocalGroup -SID 'S-1-5-32-544'
if(Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID){throw 'Administrator worker forbidden'}
$inventory=Get-Content (Join-Path $repo '.genesis/local/p6-toolchains.json') -Raw|ConvertFrom-Json
$rust=Get-Content (Join-Path $repo '.genesis/local/p6/rust-manager/result.json') -Raw|ConvertFrom-Json
$msvc=Get-Content (Join-Path $repo '.genesis/local/p6-msvc-smoke.json') -Raw|ConvertFrom-Json
if($rust.toolchain -ne '1.100.0-x86_64-pc-windows-msvc' -or $msvc.toolset -ne '14.51.36231' -or $msvc.sdkVersion -ne '10.0.26100.0'){throw 'Named toolchain baseline changed'}
foreach($entry in @(@($rust.rustc,$rust.rustcSha256),@($msvc.compiler,$msvc.compilerSha256),@($msvc.linker,$msvc.linkerSha256))){if((Get-FileHash -LiteralPath $entry[0]).Hash.ToLowerInvariant() -ne $entry[1]){throw 'Toolchain pin changed'}}
$node='C:\Program Files\nodejs\node.exe';$git='C:\Program Files\Git\cmd\git.exe'
if(!$Prepare){@{status='preview';purpose='p6-disposable-languages';copies='Existing isolated Python, Rust bin/lib, TypeScript compiler/libs and SQLite module into one new protected bundle';downloads=$false;startsWork=$false;globalChanges=$false}|ConvertTo-Json;return}
$utf8=[Text.UTF8Encoding]::new($false)
function Json-Write([string]$path,$value){[IO.File]::WriteAllText($path,($value|ConvertTo-Json -Depth 12),$utf8)}
if($ContinueCopiedRuntimes){
 $reconciliation=Get-Content (Join-Path $repo '.genesis/local/p6-runtime-copy-reconciliation.json') -Raw|ConvertFrom-Json
 $nonce=$reconciliation.nonce;$bundle=$reconciliation.bundle
 if($reconciliation.status -ne 'copied-runtimes-verified-before-any-fixture-or-provisioning' -or $bundle -ne ('C:\ProgramData\EnterpriseAgentP6-'+$nonce) -or $nonce -notmatch '^[a-f0-9]{32}$' -or (Get-FileHash -LiteralPath $intent).Hash.ToLowerInvariant() -ne $reconciliation.intentSha256){throw 'Known staging recovery checkpoint changed'}
 if((Get-Acl -LiteralPath $bundle).GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $owner.Value){throw 'Original bundle owner required'}
 foreach($name in @('authority','workspace','requests','reports','control','scratch')){if(@(Get-ChildItem -LiteralPath (Join-Path $bundle $name) -Force).Count){throw 'Preparation advanced; do not replay'}}
 foreach($entry in $reconciliation.copied.PSObject.Properties){if((Get-FileHash -LiteralPath $entry.Name).Hash.ToLowerInvariant() -ne $entry.Value){throw 'Copied runtime changed'}}
 Json-Write (Join-Path $repo '.genesis/local/p6-preparation-continuation.json') @{nonce=$nonce;bundle=$bundle;status='continuing-reconciled-runtime-copies';originalIntent=$reconciliation.originalIntent;observedAt=[DateTime]::UtcNow.ToString('o')}
}else{
$nonce=[guid]::NewGuid().ToString('N');$bundle=Join-Path $env:ProgramData ('EnterpriseAgentP6-'+$nonce)
Json-Write $intent @{nonce=$nonce;bundle=$bundle;status='preparing-not-approved';observedAt=[DateTime]::UtcNow.ToString('o')}
New-Item -ItemType Directory -Path $bundle|Out-Null
function Protect([string]$path,[string]$rights){
 $acl=[Security.AccessControl.DirectorySecurity]::new();$acl.SetAccessRuleProtection($true,$false)
 foreach($sid in @($owner.Value,'S-1-5-18','S-1-5-32-544')){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid),'FullControl','ContainerInherit,ObjectInherit','None','Allow'))}
 if($rights){$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,$rights,'ContainerInherit,ObjectInherit','None','Allow'))}
 (Get-Item -LiteralPath $path).SetAccessControl($acl)
}
Protect $bundle 'ReadAndExecute'
foreach($name in @('authority','workspace','requests','control','reports','scratch','runtime','node_modules')){New-Item -ItemType Directory -Path (Join-Path $bundle $name)|Out-Null}
Protect (Join-Path $bundle 'authority') ''
foreach($name in @('reports','scratch')){Protect (Join-Path $bundle $name) 'Modify'}
function Copy-Tree([string]$source,[string]$target){
 $item=Get-Item -LiteralPath $source
 if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked runtime source refused'}
 New-Item -ItemType Directory -Path $target|Out-Null
 foreach($entry in Get-ChildItem -LiteralPath $source -Force){
  if($entry.Name -in @('site-packages','__pycache__') -or $entry.Extension -in @('.pyc','.pyo')){continue}
  if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked runtime entry refused'}
  if($entry.PSIsContainer){Copy-Tree $entry.FullName (Join-Path $target $entry.Name)}else{Copy-Item -LiteralPath $entry.FullName -Destination (Join-Path $target $entry.Name)}
 }
}
Copy-Tree (Split-Path -Parent $inventory.languages.python.runtime.executable) (Join-Path $bundle 'runtime/python')
$rustRoot=Split-Path -Parent (Split-Path -Parent $rust.rustc)
New-Item -ItemType Directory -Path (Join-Path $bundle 'runtime/rust')|Out-Null
foreach($name in @('bin','lib')){Copy-Tree (Join-Path $rustRoot $name) (Join-Path $bundle ('runtime/rust/'+$name))}
Copy-Tree (Split-Path -Parent $inventory.languages.typescript.compiler.compilerExecutable) (Join-Path $bundle 'runtime/typescript')
Copy-Tree (Join-Path $repo 'node_modules/better-sqlite3') (Join-Path $bundle 'node_modules/better-sqlite3')
}
foreach($name in @('worker.mjs','native-tool.mjs','language-fixtures.mjs','language-checks.mjs','publish-json.mjs','action-read-policy.mjs')){Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination (Join-Path $bundle $name)}
foreach($name in @('contracts.js','policy.js')){Copy-Item -LiteralPath (Join-Path $repo ('dist/'+$name)) -Destination (Join-Path $bundle $name)}
Copy-Item -LiteralPath (Join-Path $repo 'artifacts/verification/p3/dispatch-control.mjs') -Destination (Join-Path $bundle 'dispatch-control.mjs')
Copy-Item -LiteralPath (Join-Path $repo 'artifacts/verification/p5/LICENSE-MXC.txt') -Destination (Join-Path $bundle 'LICENSE-MXC.txt')
foreach($pair in @(@('tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe','wxc-exec.exe'),@('tools/execution-helper/mxc-v1.0.1/job-host.exe','job-host.exe'))){Copy-Item -LiteralPath (Join-Path $repo $pair[0]) -Destination (Join-Path $bundle $pair[1])}
if((Get-FileHash (Join-Path $bundle 'wxc-exec.exe')).Hash -ne '090F5D1F7BB93104AB08DCD4E8034EF954AEEFCDAF6658DDE5F7DFF4CFC12F3A' -or (Get-FileHash (Join-Path $bundle 'job-host.exe')).Hash -ne '1A819809AAA807DAE5D8FEB83BE1D20E7B07367C039C3A75BA2C796A870866E5'){throw 'Qualified helper changed'}
# This fixed setup script creates only disposable public data; it does not execute model code.
& $node (Join-Path $PSScriptRoot 'seed-fixtures.mjs') $bundle
if($LASTEXITCODE -ne 0){throw 'Disposable seeding failed; inspect preparation intent'}
$workspace=Join-Path $bundle 'workspace'
$env:GIT_CONFIG_GLOBAL='NUL';$env:GIT_CONFIG_NOSYSTEM='1';$env:GIT_ATTR_NOSYSTEM='1'
& $git -C $workspace init --quiet
if($LASTEXITCODE -ne 0){throw 'Disposable Git initialization failed'}
& $git -c core.autocrlf=false -C $workspace add -- .
if($LASTEXITCODE -ne 0){throw 'Disposable Git indexing failed'}
[IO.File]::WriteAllText((Join-Path $workspace 'notes.txt'),"employee modified work; preserve exactly`n",$utf8)
[IO.File]::WriteAllText((Join-Path $workspace 'untracked.txt'),"employee untracked work; preserve exactly`n",$utf8)
$targets=@('python/add.py','rust/add.rs','typescript/add.ts','c/add.c','cpp/add.cpp','csharp/Add.cs','java/Add.java','sql/fix.sql')
foreach($name in $targets){$path=Join-Path $workspace $name;$acl=Get-Acl -LiteralPath $path;$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($worker.SID,'Modify','Allow'));Set-Acl -LiteralPath $path -AclObject $acl}
$vc=Split-Path -Parent (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $msvc.compiler)))
$sdk='C:\Program Files (x86)\Windows Kits\10'
$tools=[ordered]@{node=$node;python=(Join-Path $bundle 'runtime/python/python.exe');rustc=(Join-Path $bundle 'runtime/rust/bin/rustc.exe');tsc=(Join-Path $bundle 'runtime/typescript/tsc.exe');cl=$msvc.compiler;linker=$msvc.linker;msvcBin=(Split-Path -Parent $msvc.compiler);java=$inventory.languages.java.runtime.executable;javac=$inventory.languages.java.compiler.executable;dotnet=$inventory.languages.csharp.sdks.executable;csc='C:\Program Files\dotnet\sdk\10.0.302\Roslyn\bincore\csc.dll';dotnetRefs='C:\Program Files\dotnet\packs\Microsoft.NETCore.App.Ref\10.0.10\ref\net10.0';includePaths=@((Join-Path $vc 'include'),(Join-Path $sdk 'Include/10.0.26100.0/ucrt'),(Join-Path $sdk 'Include/10.0.26100.0/shared'),(Join-Path $sdk 'Include/10.0.26100.0/um'));libPaths=@((Join-Path $vc 'lib/x64'),(Join-Path $sdk 'Lib/10.0.26100.0/ucrt/x64'),(Join-Path $sdk 'Lib/10.0.26100.0/um/x64'))}
$pythonReadFiles=@()
$pythonModules=(& $tools.python -I -S -B (Join-Path $repo 'artifacts/verification/p5/python-read-files.py')) | ConvertFrom-Json
if($LASTEXITCODE -ne 0){throw 'Fixed Python module inventory failed'}
foreach($name in $pythonModules){if($name -match '\.\.' -or [IO.Path]::IsPathRooted($name)){throw 'Out-of-runtime Python read'};$pythonReadFiles+='runtime\python\'+$name}
foreach($file in Get-ChildItem -LiteralPath (Join-Path $bundle 'runtime/python') -File){$pythonReadFiles+=$file.FullName.Substring($bundle.Length+1)}
$roots=@($tools.msvcBin)+$tools.includePaths+$tools.libPaths+@('C:\Program Files\Java\jdk-24\bin','C:\Program Files\Java\jdk-24\lib','C:\Program Files\Java\jdk-24\conf','C:\Program Files\dotnet\host\fxr\10.0.10','C:\Program Files\dotnet\shared\Microsoft.NETCore.App\10.0.10','C:\Program Files\dotnet\sdk\10.0.302\Roslyn\bincore',$tools.dotnetRefs,(Split-Path -Parent (Split-Path -Parent $git)))
Json-Write (Join-Path $bundle 'runtime-inventory-request.json') @{bundle=$bundle;roots=$roots}
& $node (Join-Path $PSScriptRoot 'inventory-runtime-files.mjs') $bundle
if($LASTEXITCODE -ne 0){throw 'Runtime inventory failed; inspect preparation before continuing'}
$runtimeInventory=Get-Content (Join-Path $bundle 'runtime-inventory-result.json') -Raw|ConvertFrom-Json
$externalReadFiles=@($runtimeInventory.externalReadFiles);$runtimeReadFiles=@($runtimeInventory.runtimeReadFiles)
$runtimes=[ordered]@{};foreach($file in @($node,$git,$tools.python,$tools.rustc,$tools.tsc,$tools.cl,$tools.linker,$tools.java,$tools.javac,$tools.dotnet,$tools.csc)){ $runtimes[$file]=(Get-FileHash -LiteralPath $file).Hash.ToLowerInvariant() }
foreach($file in Get-ChildItem -LiteralPath 'C:\Program Files\dotnet' -File){$runtimes[$file.FullName]=(Get-FileHash -LiteralPath $file.FullName).Hash.ToLowerInvariant();$externalReadFiles+=$file.FullName}
$files=[ordered]@{};foreach($name in @('worker.mjs','native-tool.mjs','language-fixtures.mjs','language-checks.mjs','publish-json.mjs','action-read-policy.mjs','contracts.js','policy.js','dispatch-control.mjs','wxc-exec.exe','job-host.exe','dependency-inventory.json')){$files[$name]=(Get-FileHash (Join-Path $bundle $name)).Hash.ToLowerInvariant()}
$coordinator=[ordered]@{}
foreach($file in @((Get-ChildItem -LiteralPath (Join-Path $repo 'dist') -File -Filter '*.js'),(Get-ChildItem -LiteralPath $PSScriptRoot -File | Where-Object Extension -in @('.mjs','.ps1')))){foreach($entry in $file){$coordinator[$entry.FullName]=(Get-FileHash -LiteralPath $entry.FullName).Hash.ToLowerInvariant()}}
foreach($name in @('package.json','package-lock.json')){$path=Join-Path $repo $name;$coordinator[$path]=(Get-FileHash -LiteralPath $path).Hash.ToLowerInvariant()}
$baseline=[ordered]@{};$readonlyFiles=@();foreach($file in Get-ChildItem -LiteralPath $workspace -Recurse -Force -File){$name=$file.FullName.Substring($workspace.Length+1);$readonlyFiles+='workspace\'+$name;$baseline[$name.Replace('\','/')]=(Get-FileHash -LiteralPath $file.FullName).Hash.ToLowerInvariant()}
$model=Get-Content (Join-Path $repo 'artifacts/verification/p4/approved-configuration.json') -Raw|ConvertFrom-Json
$model.protocol='ollama-json-language-v1';$model.approvalReference='p6-protected-plan-'+$nonce
$policy=@{purpose='p6-disposable-languages';nonce=$nonce;allow=$true;revision='owner-development-baseline-v1'}
Json-Write (Join-Path $bundle 'authority/policy.json') $policy
$policyHash=(Get-FileHash (Join-Path $bundle 'authority/policy.json')).Hash.ToLowerInvariant()
$plan=@{purpose='p6-disposable-languages';revision=1;nonce=$nonce;workspace=$workspace;ownerSid=$owner.Value;workerSid=$worker.SID.Value;targets=$targets;tools=$tools;model=$model;baseline=$baseline;policySha256=$policyHash;network='deny-all for native workloads; coordinator uses approved loopback inference only';effects='Edit eight fixed subtraction functions/SELECTs into addition; compile and execute only validated public arithmetic code in scratch; create disposable SQLite fixture during preparation and open it readonly during validation; preserve notes, untracked files and Git metadata';limits='No downloads, installs, package restore, shared databases, commit, push, delete, rollback or automatic interrupted-run replay';files=$files;runtimes=$runtimes;coordinator=$coordinator}
$plan['pythonReadFiles']=$pythonReadFiles;$plan['readPolicy']='Only the selected action language dependency subset; Git cmd/mingw64-bin only for diffs. Same 50-second native job bound; diagnostic stages do not grant verification.'
Json-Write (Join-Path $bundle 'authority/plan.json') $plan
$manifest=@{purpose='p6-disposable-languages';nonce=$nonce;repository=$repo;ownerSid=$owner.Value;workerSid=$worker.SID.Value;node=$node;git=$git;tools=$tools;files=$files;runtimes=$runtimes;coordinator=$coordinator;baseline=$baseline;model=$model;readonlyRoots=$roots;readonlyFiles=$readonlyFiles;runtimeReadFiles=$runtimeReadFiles;pythonReadFiles=$pythonReadFiles;externalReadFiles=$externalReadFiles;policySha256=$policyHash;planSha256=(Get-FileHash (Join-Path $bundle 'authority/plan.json')).Hash.ToLowerInvariant()}
Json-Write (Join-Path $bundle 'manifest.json') $manifest
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'provision-task.ps1') -Destination (Join-Path $bundle 'authority/provision-task.ps1')
$review=@"
P6 disposable eight-language qualification, plan revision 1
Bundle: $bundle
Targets: $($targets -join ', ')
Model: $($model.model); digest $($model.digest); runtime $($model.runtimeVersion); protocol $($model.protocol)
Toolchains: Python 3.12.0; Rust 1.100.0 MSVC; TypeScript 7.0.2/Node 22.23.3; MSVC 14.51.36231/SDK 26100; C# SDK 10.0.302/runtime 10.0.10; JDK 24.0.1; SQLite via better-sqlite3 13.2.0.
Edit only the eight targets, with explicit overlap with their staged disposable baseline. Each language starts with a failing check and must finish with four passing checks plus a Git diff. Public arithmetic only; source grammar is restricted before execution.
Compiler/runtime dependencies are explicitly inventoried readonly. Native networking is denied. Outputs go to scratch. SQL connects only to this bundle's new fixture.sqlite, readonly during checks. Existing employee files and Git metadata must remain byte-identical.
Ctrl+C cancels: stop new actions, expire worker lease, preserve evidence. Uncertain actions keep ownership and require inspection; no automatic replay/rollback. No fixed repair cap; no-progress pauses for direction. This is development qualification, not general enterprise toolchain support.
Administrator provisioning below registers one fixed standard-AgentUser task without running it or using a password. The subsequent terminal plan approval starts work.
"@
[IO.File]::WriteAllText((Join-Path $bundle 'authority/review.md'),$review,$utf8)
$receipt=@{nonce=$nonce;bundle=$bundle;ownerSid=$owner.Value;manifestSha256=(Get-FileHash (Join-Path $bundle 'manifest.json')).Hash.ToLowerInvariant();launcherSha256=(Get-FileHash (Join-Path $bundle 'authority/provision-task.ps1')).Hash.ToLowerInvariant();createdAt=[DateTime]::UtcNow.ToString('o')}
Json-Write (Join-Path $bundle 'authority/receipt.json') $receipt
Json-Write $pointer $receipt
Json-Write $intent @{nonce=$nonce;bundle=$bundle;status='prepared-not-approved-or-executed';observedAt=[DateTime]::UtcNow.ToString('o')}
$receipt|ConvertTo-Json


