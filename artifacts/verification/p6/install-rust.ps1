param([switch]$Run)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$local=Join-Path $repo '.genesis/local/p6'
$msvc=Get-Content (Join-Path $repo '.genesis/local/p6-msvc-smoke.json') -Raw|ConvertFrom-Json
$installed=Get-Content (Join-Path $local 'cxx-retry/result.json') -Raw|ConvertFrom-Json
if($installed.exitCode -ne 0 -or $installed.restartRequired -or $msvc.status -ne 'msvc-c-cpp-author-smoke-pass' -or @($msvc.results|Where-Object pass -ne $true).Count -ne 0){throw 'Observed working C/C++/SDK prerequisites required'}
foreach($entry in @(@{path=$msvc.compiler;sha=$msvc.compilerSha256},@{path=$msvc.linker;sha=$msvc.linkerSha256},@{path=$msvc.vcvars;sha=$msvc.vcvarsSha256})){if((Get-FileHash -LiteralPath $entry.path).Hash.ToLowerInvariant() -ne $entry.sha){throw 'Microsoft prerequisite changed'}}
$source='https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe'
$toolchain='1.100.0-x86_64-pc-windows-msvc'
$rustupHome=Join-Path $local 'rustup';$cargoHome=Join-Path $local 'cargo';$work=Join-Path $local 'rust-manager'
if(!$Run){@{status='isolated-rust-preview-only';toolchain=$toolchain;profile='minimal';source=$source;rustupHome=$rustupHome;cargoHome=$cargoHome;globalPathChanges=$false;bootstrapperSelfInstall=$false;startsWork=$false}|ConvertTo-Json;return}
foreach($location in @($rustupHome,$cargoHome,$work)){if(Test-Path -LiteralPath $location){throw 'Existing Rust setup effects; inspect before replay'}}
# Deploy the verified multicall binary as rustup.exe directly. Do not invoke rustup-init's
# self-install path, which can register an uninstaller or offer automatic MSVC setup.
[IO.Directory]::CreateDirectory($work)|Out-Null
$utf8=[Text.UTF8Encoding]::new($false)
$intent=@{source='owner-approved-P6-development-setup';approvalReference='DECISION-01c7360c';toolchain=$toolchain;profile='minimal';rustupHome=$rustupHome;cargoHome=$cargoHome;downloadSource=$source;prerequisiteEvidenceSha256=(Get-FileHash (Join-Path $repo '.genesis/local/p6-msvc-smoke.json')).Hash.ToLowerInvariant();observedAt=[DateTime]::UtcNow.ToString('o')}
$stream=[IO.File]::Open((Join-Path $work 'intent.json'),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try{$bytes=$utf8.GetBytes(($intent|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true)}finally{$stream.Dispose()}
$published=(Invoke-WebRequest -UseBasicParsing -Uri ($source+'.sha256') -TimeoutSec 120).Content
if($published -is [byte[]]){$published=[Text.Encoding]::UTF8.GetString($published)}
$expected=([regex]::Match([string]$published,'(?i)\b[a-f0-9]{64}\b')).Value.ToLowerInvariant()
if(!$expected){throw 'Official Rustup checksum unavailable; no substitution'}
$download=Join-Path $work 'rustup-init.download'
Invoke-WebRequest -UseBasicParsing -Uri $source -OutFile $download -TimeoutSec 300
$actual=(Get-FileHash $download).Hash.ToLowerInvariant()
if($actual -ne $expected){throw 'Official Rustup checksum mismatch; binary not executed'}
$manager=Join-Path $work 'rustup.exe';Copy-Item -LiteralPath $download -Destination $manager
[IO.File]::WriteAllText((Join-Path $work 'download.json'),(@{source=$source;checksumSource=($source+'.sha256');sha256=$actual;bytes=(Get-Item $manager).Length;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
$env:RUSTUP_HOME=$rustupHome;$env:CARGO_HOME=$cargoHome
$env:RUSTUP_DIST_SERVER='https://static.rust-lang.org';$env:RUSTUP_UPDATE_ROOT='https://static.rust-lang.org/rustup'
$env:CARGO_NET_OFFLINE='true'
Remove-Item Env:RUSTUP_TOOLCHAIN -ErrorAction SilentlyContinue
$managerVersion=& $manager --version
if($LASTEXITCODE -ne 0){throw 'Verified Rustup manager could not run'}
[IO.File]::WriteAllText((Join-Path $work 'manager-version.txt'),($managerVersion -join "`n"),$utf8)
function Invoke-PinnedRustup([string]$name,[string[]]$arguments){
  [IO.File]::WriteAllText((Join-Path $work ($name+'.intent.json')),(@{executable=$manager;sha256=$actual;arguments=$arguments;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
  $process=Start-Process -FilePath $manager -ArgumentList $arguments -WorkingDirectory $work -WindowStyle Hidden -PassThru -Wait -RedirectStandardOutput (Join-Path $work ($name+'.stdout.log')) -RedirectStandardError (Join-Path $work ($name+'.stderr.log'))
  [IO.File]::WriteAllText((Join-Path $work ($name+'.result.json')),(@{exitCode=$process.ExitCode;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
  if($process.ExitCode -ne 0){throw ('Rustup step failed: '+$name+'; inspect retained logs, no automatic retry')}
}
Invoke-PinnedRustup 'disable-self-update' @('set','auto-self-update','disable')
Invoke-PinnedRustup 'install-toolchain' @('toolchain','install',$toolchain,'--profile','minimal')
$toolchainRoot=Join-Path $rustupHome ('toolchains/'+$toolchain)
$rustc=Join-Path $toolchainRoot 'bin/rustc.exe';$cargo=Join-Path $toolchainRoot 'bin/cargo.exe'
$rustcVersion=& $rustc --version --verbose;if($LASTEXITCODE -ne 0 -or ($rustcVersion -join "`n") -notmatch '(?m)^release: 1\.100\.0\r?$' -or ($rustcVersion -join "`n") -notmatch '(?m)^host: x86_64-pc-windows-msvc\r?$'){throw 'Installed Rust version/host differs'}
$cargoVersion=& $cargo --version;if($LASTEXITCODE -ne 0){throw 'Installed Cargo unavailable'}
$sysroot=& $rustc --print sysroot
if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($sysroot.Trim()) -ne [IO.Path]::GetFullPath($toolchainRoot)){throw 'Rust sysroot escapes the selected toolchain'}
$receipt=@{status='isolated-rust-installed-not-qualified';toolchain=$toolchain;profile='minimal';manager=$manager;managerSha256=$actual;managerVersion=($managerVersion -join "`n");rustc=$rustc;rustcSha256=(Get-FileHash $rustc).Hash.ToLowerInvariant();cargo=$cargo;cargoSha256=(Get-FileHash $cargo).Hash.ToLowerInvariant();rustcVersion=$rustcVersion;cargoVersion=$cargoVersion;sysroot=$sysroot;globalPathChanges=$false;bootstrapperSelfInstall=$false;nativeQualification=$false;observedAt=[DateTime]::UtcNow.ToString('o')}
[IO.File]::WriteAllText((Join-Path $work 'result.json'),($receipt|ConvertTo-Json -Depth 5),$utf8)
$receipt|ConvertTo-Json -Depth 5
