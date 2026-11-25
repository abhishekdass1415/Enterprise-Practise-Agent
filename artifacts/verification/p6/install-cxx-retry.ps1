param([switch]$Run)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$local=Join-Path $repo '.genesis/local/p6'
$planPath=Join-Path $PSScriptRoot 'setup-plan.json'
$plan=Get-Content $planPath -Raw|ConvertFrom-Json
$oldIntentPath=Join-Path $local 'cxx-install-intent.json';$oldResultPath=Join-Path $local 'cxx-install-result.json'
$oldIntent=Get-Content $oldIntentPath -Raw|ConvertFrom-Json;$oldResult=Get-Content $oldResultPath -Raw|ConvertFrom-Json
$updateIntentPath=Join-Path $local 'installer-update/intent.json';$updateResultPath=Join-Path $local 'installer-update/result.json'
$updateIntent=Get-Content $updateIntentPath -Raw|ConvertFrom-Json;$updateResult=Get-Content $updateResultPath -Raw|ConvertFrom-Json
$setup='C:\Program Files (x86)\Microsoft Visual Studio\Installer\setup.exe'
$expectedSha='e7f5856242c9bc64d0de09b7a8d799150c89a1de91cab4b0b35284a857e53928'
if($oldResult.exitCode -ne 1 -or (Get-FileHash $planPath).Hash.ToLowerInvariant() -ne $oldIntent.planSha256 -or
  (Get-FileHash $oldIntentPath).Hash.ToLowerInvariant() -ne $updateIntent.oldIntentSha256 -or
  (Get-FileHash $oldResultPath).Hash.ToLowerInvariant() -ne $updateIntent.oldResultSha256 -or
  $updateResult.exitCode -ne 0 -or $updateResult.restartRequired -ne $false -or $updateResult.productBaselineUnchanged -ne $true -or
  $updateResult.newInstallerSha256 -ne $expectedSha -or (Get-FileHash $setup).Hash.ToLowerInvariant() -ne $expectedSha){throw 'Prior attempt/update chain differs; no automatic retry'}
if($plan.cpp.instance -ne 'C:\Program Files\Microsoft Visual Studio\18\Community' -or ($plan.cpp.components -join ',') -ne 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64,Microsoft.VisualStudio.Component.Windows11SDK.26100'){throw 'Original approved component scope differs'}
$signature=Get-AuthenticodeSignature -LiteralPath $setup
if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Updated installer signature differs'}
$vswhere='C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe'
$products=@(& $vswhere -all -products '*' -format json|ConvertFrom-Json|ForEach-Object {[ordered]@{id=$_.instanceId;path=$_.installationPath;version=$_.installationVersion}})
if($LASTEXITCODE -ne 0 -or (ConvertTo-Json -InputObject $products -Depth 4 -Compress) -cne (ConvertTo-Json -InputObject @($updateResult.productsAfter) -Depth 4 -Compress)){throw 'Product baseline changed since installer update'}
$arguments='modify --installPath "C:\Program Files\Microsoft Visual Studio\18\Community" --channelId VisualStudio.18.Release --add Microsoft.VisualStudio.Component.VC.Tools.x86.x64 --add Microsoft.VisualStudio.Component.Windows11SDK.26100 --quiet --norestart --noUpdateInstaller'
if(!$Run){@{status='reconciled-cxx-retry-preview-only';installerVersion=(Get-Item $setup).VersionInfo.FileVersion;installerSha256=$expectedSha;arguments=$arguments;startsWork=$false;originalHistoryPreserved=$true}|ConvertTo-Json;return}
$owner=[Security.Principal.WindowsIdentity]::GetCurrent()
if($owner.User.Value -ne $oldIntent.ownerSid -or !([Security.Principal.WindowsPrincipal]::new($owner)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Original owner in administrator PowerShell required'}
if(Get-Process devenv,MSBuild,setup,vs_installer -ErrorAction SilentlyContinue){throw 'Close Visual Studio/builds/other installers first; no process will be forced closed'}
$work=Join-Path $local 'cxx-retry'
if(Test-Path -LiteralPath $work){throw 'A C++ retry intent already exists; inspect before another attempt'}
[IO.Directory]::CreateDirectory($work)|Out-Null
$utf8=[Text.UTF8Encoding]::new($false)
$intent=@{source='explicit-owner-reconciled-cxx-retry';ownerSid=$owner.User.Value;originalPlanSha256=$oldIntent.planSha256;installerSha256=$expectedSha;updateResultSha256=(Get-FileHash $updateResultPath).Hash.ToLowerInvariant();arguments=$arguments;observedAt=[DateTime]::UtcNow.ToString('o')}
$stream=[IO.File]::Open((Join-Path $work 'intent.json'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$bytes=$utf8.GetBytes(($intent|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
$process=Start-Process -FilePath $setup -ArgumentList $arguments -WorkingDirectory $repo -WindowStyle Hidden -PassThru -Wait
$receipt=@{status='reconciled-cxx-installer-exit-observed-not-qualified';exitCode=$process.ExitCode;restartRequired=($process.ExitCode -eq 3010);installerSha256=$expectedSha;observedAt=[DateTime]::UtcNow.ToString('o');qualification=$false}
[IO.File]::WriteAllText((Join-Path $work 'result.json'),($receipt|ConvertTo-Json),$utf8)
$receipt|ConvertTo-Json
if($process.ExitCode -notin @(0,3010)){throw 'C++ retry did not succeed; inspect retained evidence before further action'}
