param([switch]$Run)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$plan=Get-Content (Join-Path $PSScriptRoot 'setup-plan.json') -Raw|ConvertFrom-Json
$p=$plan.cpp
if($p.installer -ne 'C:\Program Files (x86)\Microsoft Visual Studio\Installer\setup.exe' -or $p.instance -ne 'C:\Program Files\Microsoft Visual Studio\18\Community' -or $p.channel -ne 'VisualStudio.18.Release' -or ($p.components -join ',') -ne 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64,Microsoft.VisualStudio.Component.Windows11SDK.26100'){throw 'Reviewed setup target differs'}
if((Get-FileHash -LiteralPath $p.installer).Hash.ToLowerInvariant() -ne $p.installerSha256){throw 'Pinned installer changed; inspect before approval'}
$signature=Get-AuthenticodeSignature -LiteralPath $p.installer
if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,'){throw 'Installer signature differs'}
$arguments='modify --installPath "C:\Program Files\Microsoft Visual Studio\18\Community" --channelId VisualStudio.18.Release --add Microsoft.VisualStudio.Component.VC.Tools.x86.x64 --add Microsoft.VisualStudio.Component.Windows11SDK.26100 --quiet --norestart --noUpdateInstaller'
if(!$Run){@{status='preview-only';installer=$p.installer;arguments=$arguments;startsInstaller=$false;effects=$p.effects}|ConvertTo-Json;return}
$owner=[Security.Principal.WindowsIdentity]::GetCurrent()
if(!([Security.Principal.WindowsPrincipal]::new($owner)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Reviewed machine setup requires administrator PowerShell'}
if(Get-Process devenv,MSBuild -ErrorAction SilentlyContinue){throw 'Close Visual Studio/builds before setup; no application will be forced closed'}
$local=Join-Path $repo '.genesis/local/p6';[IO.Directory]::CreateDirectory($local)|Out-Null
$intent=Join-Path $local 'cxx-install-intent.json'
if(Test-Path -LiteralPath $intent){throw 'Previous install intent exists; reconcile effects instead of replaying'}
$utf8=[Text.UTF8Encoding]::new($false)
$intentBytes=$utf8.GetBytes((@{source='explicit-owner-setup-command';ownerSid=$owner.User.Value;planSha256=(Get-FileHash (Join-Path $PSScriptRoot 'setup-plan.json')).Hash.ToLowerInvariant();installerSha256=$p.installerSha256;arguments=$arguments;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json))
$intentStream=[IO.File]::Open($intent,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$intentStream.Write($intentBytes,0,$intentBytes.Length);$intentStream.Flush($true)}finally{$intentStream.Dispose()}
$process=Start-Process -FilePath $p.installer -ArgumentList $arguments -WorkingDirectory $repo -WindowStyle Hidden -PassThru -Wait
$receipt=@{status='installer-exit-observed-not-qualified';exitCode=$process.ExitCode;restartRequired=($process.ExitCode -eq 3010);observedAt=[DateTime]::UtcNow.ToString('o');qualification=$false}
[IO.File]::WriteAllText((Join-Path $local 'cxx-install-result.json'),($receipt|ConvertTo-Json),$utf8)
$receipt|ConvertTo-Json
if($process.ExitCode -notin @(0,3010)){throw 'Installer did not succeed; inspect retained intent/result before another attempt'}
