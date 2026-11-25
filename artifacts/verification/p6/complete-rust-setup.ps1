$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$local=Join-Path $repo '.genesis/local/p6';$work=Join-Path $local 'rust-manager'
$manager=Join-Path $work 'rustup.exe';$expected='38027d51d69a5d05493627a0634dbea52d6cd793c8f072d2373d3f4163eec7db'
$previous=Get-Content (Join-Path $work 'disable-self-update.process.json') -Raw|ConvertFrom-Json
$priorResult=Get-Content (Join-Path $work 'disable-self-update.result.json') -Raw|ConvertFrom-Json
$download=Get-Content (Join-Path $work 'download.json') -Raw|ConvertFrom-Json
$settings=Join-Path $local 'rustup/settings.toml';$toolchain='1.100.0-x86_64-pc-windows-msvc'
if($priorResult.exitCode -ne $null -or $previous.executable -ne $manager -or $previous.sha256 -ne $expected -or $download.sha256 -ne $expected -or (Get-FileHash $manager).Hash.ToLowerInvariant() -ne $expected){throw 'Expected known manager checkpoint differs'}
if(Get-Process -Id $previous.pid -ErrorAction SilentlyContinue){throw 'Prior manager PID exists; inspect identity/lifetime before proceeding'}
if((Get-Content $settings -Raw) -notmatch '(?m)^auto_self_update = "disable"\r?$'){throw 'Desired local setting not observed'}
foreach($file in @('install-toolchain.intent.json','install-toolchain.process.json','install-toolchain.result.json','result.json','reconciliation.json')){if(Test-Path (Join-Path $work $file)){throw 'Later effects already exist; inspect before replay'}}
if(Test-Path (Join-Path $local ('rustup/toolchains/'+$toolchain))){throw 'Toolchain effects already exist'}
$msvc=Get-Content (Join-Path $repo '.genesis/local/p6-msvc-smoke.json') -Raw|ConvertFrom-Json
foreach($entry in @(@{path=$msvc.compiler;sha=$msvc.compilerSha256},@{path=$msvc.linker;sha=$msvc.linkerSha256},@{path=$msvc.vcvars;sha=$msvc.vcvarsSha256})){if((Get-FileHash $entry.path).Hash.ToLowerInvariant() -ne $entry.sha){throw 'Prerequisite changed'}}
$utf8=[Text.UTF8Encoding]::new($false)
[IO.File]::WriteAllText((Join-Path $work 'reconciliation.json'),(@{source='inspected-known-local-setting-after-null-wrapper-exit';oldResultSha256=(Get-FileHash (Join-Path $work 'disable-self-update.result.json')).Hash.ToLowerInvariant();settingsSha256=(Get-FileHash $settings).Hash.ToLowerInvariant();priorProcessAbsent=$true;toolchainInstallNotStarted=$true;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
$env:RUSTUP_HOME=Join-Path $local 'rustup';$env:CARGO_HOME=Join-Path $local 'cargo'
$env:RUSTUP_DIST_SERVER='https://static.rust-lang.org';$env:RUSTUP_UPDATE_ROOT='https://static.rust-lang.org/rustup';$env:CARGO_NET_OFFLINE='true'
Remove-Item Env:RUSTUP_TOOLCHAIN -ErrorAction SilentlyContinue
$arguments=@('toolchain','install',$toolchain,'--profile','minimal')
[IO.File]::WriteAllText((Join-Path $work 'install-toolchain.intent.json'),(@{source='continuation-of-owner-approved-exact-Rust-setup';approvalReference='DECISION-01c7360c';executable=$manager;sha256=$expected;arguments=$arguments;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
$process=Start-Process -FilePath $manager -ArgumentList $arguments -WorkingDirectory $work -WindowStyle Hidden -PassThru -Wait -RedirectStandardOutput (Join-Path $work 'install-toolchain.stdout.log') -RedirectStandardError (Join-Path $work 'install-toolchain.stderr.log')
[IO.File]::WriteAllText((Join-Path $work 'install-toolchain.result.json'),(@{exitCode=$process.ExitCode;observedAt=[DateTime]::UtcNow.ToString('o')}|ConvertTo-Json),$utf8)
if($process.ExitCode -ne 0){throw 'Pinned toolchain install failed; inspect logs, no automatic substitution/retry'}
$toolchainRoot=Join-Path $env:RUSTUP_HOME ('toolchains/'+$toolchain)
$rustc=Join-Path $toolchainRoot 'bin/rustc.exe';$cargo=Join-Path $toolchainRoot 'bin/cargo.exe'
$rustcVersion=& $rustc --version --verbose
if($LASTEXITCODE -ne 0 -or ($rustcVersion -join "`n") -notmatch '(?m)^release: 1\.100\.0\r?$' -or ($rustcVersion -join "`n") -notmatch '(?m)^host: x86_64-pc-windows-msvc\r?$'){throw 'Rust version/host differs'}
$cargoVersion=& $cargo --version;if($LASTEXITCODE -ne 0){throw 'Installed Cargo unavailable'}
$sysroot=& $rustc --print sysroot
if($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($sysroot.Trim()) -ne [IO.Path]::GetFullPath($toolchainRoot)){throw 'Unexpected Rust sysroot'}
$receipt=@{status='isolated-rust-installed-not-qualified';toolchain=$toolchain;profile='minimal';manager=$manager;managerSha256=$expected;managerVersion=(Get-Content (Join-Path $work 'manager-version.txt') -Raw).Trim();rustc=$rustc;rustcSha256=(Get-FileHash $rustc).Hash.ToLowerInvariant();cargo=$cargo;cargoSha256=(Get-FileHash $cargo).Hash.ToLowerInvariant();rustcVersion=$rustcVersion;cargoVersion=$cargoVersion;sysroot=$sysroot;globalPathChanges=$false;bootstrapperSelfInstall=$false;nativeQualification=$false;observedAt=[DateTime]::UtcNow.ToString('o')}
[IO.File]::WriteAllText((Join-Path $work 'result.json'),($receipt|ConvertTo-Json -Depth 5),$utf8)
$receipt|ConvertTo-Json -Depth 5
