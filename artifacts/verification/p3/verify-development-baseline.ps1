$ErrorActionPreference='Stop'
$repository=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
$os=Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$worker=Get-LocalUser -Name AgentUser
$admins=Get-LocalGroup -SID 'S-1-5-32-544'
$native=Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\extracted\x64\wxc-exec.exe'
$job=Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\job-host.exe'
$checks=[ordered]@{}
$checks.edition=($os.EditionID -eq 'CoreSingleLanguage')
$checks.displayVersion=($os.DisplayVersion -eq '26H2')
$checks.build=($os.CurrentBuildNumber -eq '26300' -and $os.UBR -eq 9711)
$checks.architecture=($env:PROCESSOR_ARCHITECTURE -eq 'AMD64' -and [Environment]::Is64BitProcess)
$checks.node=((& 'C:\Program Files\nodejs\node.exe' --version) -eq 'v22.23.3')
$checks.workerStandard=($worker.Enabled -and @(Get-LocalGroupMember -Group $admins.Name|Where-Object SID -eq $worker.SID).Count -eq 0)
$checks.executionPolicyUnchanged=((Get-ExecutionPolicy).ToString() -eq 'RemoteSigned')
$checks.nativePowerShell=($PSVersionTable.PSVersion.Major -eq 5 -and $PSVersionTable.PSVersion.Minor -eq 1)
$checks.git=((& 'C:\Program Files\Git\cmd\git.exe' --version) -eq 'git version 2.47.0.windows.1')
$checks.mxcBytes=((Get-FileHash -LiteralPath $native).Hash -eq '090F5D1F7BB93104AB08DCD4E8034EF954AEEFCDAF6658DDE5F7DFF4CFC12F3A')
$signature=Get-AuthenticodeSignature -LiteralPath $native
$checks.mxcPublisher=($signature.Status -eq 'Valid' -and $signature.SignerCertificate.Subject -like '*O=Microsoft Corporation,*')
$checks.jobSource=((Get-FileHash -LiteralPath (Join-Path $repository 'tools\execution-helper\JobHost.cs')).Hash -eq 'EBB01F9D14105BE0657B9A58E6ADFD9AB6DC6063AA754CE8DF13AA14CB14DF72')
$checks.jobBytes=((Get-FileHash -LiteralPath $job).Hash -eq '1A819809AAA807DAE5D8FEB83BE1D20E7B07367C039C3A75BA2C796A870866E5')
# Never execute a substituted candidate to discover whether it works.
if ($checks.mxcBytes -and $checks.mxcPublisher) {
    $raw=& $native --probe
    if ($LASTEXITCODE -ne 0) { throw 'Native readiness probe failed' }
    $probe=$raw|ConvertFrom-Json
    $checks.nativeTier=($probe.tier -eq 'base-container' -and $probe.needsDaclAugmentation -eq $false -and $probe.probes.baseContainerSupportsEnumeratePaths -eq $true)
} else { $checks.nativeTier=$false }
$passed=@($checks.Values|Where-Object { $_ -ne $true }).Count -eq 0
[pscustomobject]@{status=$(if($passed){'accepted-development-baseline-match'}else{'blocked-baseline-mismatch'});observedAt=(Get-Date).ToUniversalTime().ToString('o');checks=$checks;qualification='Owner-accepted single development target only; no fleet, production distribution or P3 completion inferred'}|ConvertTo-Json -Depth 5
if (!$passed) { exit 2 }
