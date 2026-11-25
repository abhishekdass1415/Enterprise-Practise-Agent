param([switch]$Run)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$local=Join-Path $repo '.genesis/local/p6'
$setup='C:\Program Files (x86)\Microsoft Visual Studio\Installer\setup.exe'
$vswhere='C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe'
$expectedSetupSha='ffcec84bda5c630d7cc29d233ebc6ea669c2b5a437130dee8973feed51d184b9'
$source='https://aka.ms/vs/stable/vs_community.exe'
$arguments='--installerOnly --quiet --wait --norestart'
$oldIntent=Get-Content (Join-Path $local 'cxx-install-intent.json') -Raw|ConvertFrom-Json
$oldResult=Get-Content (Join-Path $local 'cxx-install-result.json') -Raw|ConvertFrom-Json
if($oldResult.exitCode -ne 1 -or $oldIntent.installerSha256 -ne $expectedSetupSha -or (Get-FileHash $setup).Hash.ToLowerInvariant() -ne $expectedSetupSha){throw 'Failed-attempt/installer identity differs; inspect instead of replaying'}
$signature=Get-AuthenticodeSignature -LiteralPath $setup
if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Existing installer signature differs'}
if(!$Run){@{status='installer-update-preview-only';source=$source;arguments=$arguments;startsWork=$false;scope='Update only Visual Studio Installer; no Visual Studio product update, no C++ retry, no reboot';originalFailedAttemptPreserved=$true}|ConvertTo-Json;return}
$identity=[Security.Principal.WindowsIdentity]::GetCurrent()
if($identity.User.Value -ne $oldIntent.ownerSid -or !([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Original owner in administrator PowerShell required'}
if(Get-Process devenv,MSBuild,setup,vs_installer -ErrorAction SilentlyContinue){throw 'Close Visual Studio/builds/other installers first; no processes will be forced closed'}
$work=Join-Path $local 'installer-update'
if(Test-Path -LiteralPath $work){throw 'Existing installer-update attempt; inspect its intent/effects before replay'}
$before=@(& $vswhere -all -products '*' -format json|ConvertFrom-Json|ForEach-Object {[ordered]@{id=$_.instanceId;path=$_.installationPath;version=$_.installationVersion}})
if($LASTEXITCODE -ne 0 -or !$before.Count){throw 'Cannot record installed product baseline'}
[IO.Directory]::CreateDirectory($work)|Out-Null
$utf8=[Text.UTF8Encoding]::new($false)
$intent=@{source='explicit-owner-installer-only-update-command';ownerSid=$identity.User.Value;downloadSource=$source;arguments=$arguments;oldInstallerSha256=$expectedSetupSha;oldIntentSha256=(Get-FileHash (Join-Path $local 'cxx-install-intent.json')).Hash.ToLowerInvariant();oldResultSha256=(Get-FileHash (Join-Path $local 'cxx-install-result.json')).Hash.ToLowerInvariant();productsBefore=$before;observedAt=[DateTime]::UtcNow.ToString('o')}
$intentStream=[IO.File]::Open((Join-Path $work 'intent.json'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$bytes=$utf8.GetBytes(($intent|ConvertTo-Json -Depth 5));$intentStream.Write($bytes,0,$bytes.Length);$intentStream.Flush($true)}finally{$intentStream.Dispose()}
$bootstrap=Join-Path $work 'vs_community.exe'
Invoke-WebRequest -UseBasicParsing -Uri $source -OutFile $bootstrap
$bootstrapSignature=Get-AuthenticodeSignature -LiteralPath $bootstrap
$download=@{source=$source;sha256=(Get-FileHash $bootstrap).Hash.ToLowerInvariant();bytes=(Get-Item $bootstrap).Length;version=(Get-Item $bootstrap).VersionInfo.FileVersion;signature=$bootstrapSignature.Status.ToString();signer=$bootstrapSignature.SignerCertificate.Subject;observedAt=[DateTime]::UtcNow.ToString('o')}
[IO.File]::WriteAllText((Join-Path $work 'download.json'),($download|ConvertTo-Json),$utf8)
if($bootstrapSignature.Status -ne 'Valid' -or $bootstrapSignature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,' -or $download.bytes -gt 67108864){throw 'Downloaded bootstrapper failed publisher/size validation; not executed'}
$process=Start-Process -FilePath $bootstrap -ArgumentList $arguments -WorkingDirectory $repo -WindowStyle Hidden -PassThru -Wait
$after=@(& $vswhere -all -products '*' -format json|ConvertFrom-Json|ForEach-Object {[ordered]@{id=$_.instanceId;path=$_.installationPath;version=$_.installationVersion}})
$afterQueryExit=$LASTEXITCODE
$sameProducts=(ConvertTo-Json -InputObject $before -Depth 4 -Compress) -ceq (ConvertTo-Json -InputObject $after -Depth 4 -Compress)
$newSignature=Get-AuthenticodeSignature -LiteralPath $setup
$receipt=@{status='installer-only-update-exit-observed-not-qualified';exitCode=$process.ExitCode;restartRequired=($process.ExitCode -eq 3010);productBaselineUnchanged=$sameProducts;productQueryExit=$afterQueryExit;productsAfter=$after;newInstallerVersion=(Get-Item $setup).VersionInfo.FileVersion;newInstallerSha256=(Get-FileHash $setup).Hash.ToLowerInvariant();newInstallerSignature=$newSignature.Status.ToString();observedAt=[DateTime]::UtcNow.ToString('o');qualification=$false}
[IO.File]::WriteAllText((Join-Path $work 'result.json'),($receipt|ConvertTo-Json -Depth 5),$utf8)
$receipt|ConvertTo-Json -Depth 5
if($process.ExitCode -notin @(0,3010) -or $afterQueryExit -ne 0 -or !$sameProducts -or $newSignature.Status -ne 'Valid' -or $newSignature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Installer-only update is not validated; inspect retained evidence before further changes'}
