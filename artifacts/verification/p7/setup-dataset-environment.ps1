param([switch]$Run)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$planPath=Join-Path $PSScriptRoot '04-dataset-test-environment-plan.json'
$plan=Get-Content -LiteralPath $planPath -Raw|ConvertFrom-Json
if((Get-FileHash (Join-Path $PSScriptRoot 'dataset-test-requirements.lock')).Hash.ToLowerInvariant() -ne $plan.requirementsSha256){throw 'Approved dependency lock changed'}
$root=[IO.Path]::GetFullPath((Join-Path $repo $plan.destination))
if($root -ne (Join-Path $repo '.genesis/local/p7/dataset-test-environment')){throw 'Unexpected setup destination'}
if((Get-FileHash (Join-Path $plan.pythonSource 'python.exe')).Hash.ToLowerInvariant() -ne $plan.pythonSha256){throw 'Approved Python source changed'}
if(!$Run){@{status='preview';planSha256=(Get-FileHash $planPath).Hash.ToLowerInvariant();destination=$root;packages=@($plan.wheels|ForEach-Object {$_.name+'=='+$_.version});globalChanges=$false;startsNativeTask=$false}|ConvertTo-Json -Depth 3;return}
if(Test-Path -LiteralPath $root){throw 'Prior setup exists; inspect before continuation, never overwrite/replay'}
New-Item -ItemType Directory -Path $root|Out-Null
$utf8=[Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText((Join-Path $root 'intent.json'),(@{purpose=$plan.purpose;planSha256=(Get-FileHash $planPath).Hash.ToLowerInvariant();status='setup-started';observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
function Copy-PublicRuntime([string]$source,[string]$target){
 if((Get-Item -LiteralPath $source).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked runtime refused'}
 New-Item -ItemType Directory -Path $target|Out-Null
 foreach($entry in Get-ChildItem -LiteralPath $source -Force){
  if($entry.Name -in @('site-packages','__pycache__') -or $entry.Extension -in @('.pyc','.pyo')){continue}
  if($entry.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked runtime file refused'}
  if($entry.PSIsContainer){Copy-PublicRuntime $entry.FullName (Join-Path $target $entry.Name)}else{Copy-Item -LiteralPath $entry.FullName -Destination (Join-Path $target $entry.Name)}
 }
}
Copy-PublicRuntime $plan.pythonSource (Join-Path $root 'python')
$python=Join-Path $root 'python/python.exe';$wheelDir=Join-Path $root 'wheels';New-Item -ItemType Directory -Path $wheelDir|Out-Null
foreach($wheel in $plan.wheels){
 if($wheel.url -notmatch '^https://files\.pythonhosted\.org/packages/' -or $wheel.filename -notmatch '^[A-Za-z0-9_.+-]+\.whl$' -or $wheel.sha256 -notmatch '^[a-f0-9]{64}$'){throw 'Invalid pinned wheel source'}
 $file=Join-Path $wheelDir $wheel.filename
 Invoke-WebRequest -Uri $wheel.url -OutFile $file -UseBasicParsing -TimeoutSec 120
 if((Get-FileHash -LiteralPath $file).Hash.ToLowerInvariant() -ne $wheel.sha256){throw 'Wheel digest mismatch; preserve failed setup'}
}
$env:PIP_CONFIG_FILE='NUL';$env:PIP_NO_INDEX='1';$env:PIP_DISABLE_PIP_VERSION_CHECK='1';$env:PYTHONNOUSERSITE='1'
$env:TEMP=$root;$env:TMP=$root
& $python -I -B -c 'import sys,pathlib; assert sys.version_info[:3]==(3,12,0); assert pathlib.Path(sys.executable).parent.resolve()==pathlib.Path(sys.prefix).resolve()'
if($LASTEXITCODE -ne 0){throw 'Copied Python prefix/version mismatch'}
& $python -I -B -m ensurepip --default-pip
if($LASTEXITCODE -ne 0){throw 'Bundled offline pip bootstrap failed'}
& $python -I -B -m pip install --no-index --find-links $wheelDir --require-hashes --no-deps --only-binary=:all: --no-cache-dir --no-compile -r (Join-Path $PSScriptRoot 'dataset-test-requirements.lock')
if($LASTEXITCODE -ne 0){throw 'Exact offline wheel installation failed'}
& $python -I -B -m pip check
if($LASTEXITCODE -ne 0){throw 'Installed dependency consistency failed'}
& $python -I -B (Join-Path $PSScriptRoot 'inspect-dataset-environment.py') $root $planPath
if($LASTEXITCODE -ne 0){throw 'Exact environment inspection failed; preserve installation for reconciliation'}
