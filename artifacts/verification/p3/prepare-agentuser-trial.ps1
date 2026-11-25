param([switch]$ExtendedSuite, [switch]$ApplicationDispatch, [switch]$GuestNetwork, [ValidateSet('controller-loss','policy-revocation')][string]$InterruptionTest)
$ErrorActionPreference = 'Stop'
$repository = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
$receiptPath = Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\agentuser-trial-receipt.json'
if (Test-Path -LiteralPath $receiptPath) {
    $previous = Get-Content -LiteralPath $receiptPath -Raw | ConvertFrom-Json
    if ($previous.bundle -notmatch '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}$' -or $previous.nonce -notmatch '^[a-f0-9]{32}$') { throw 'Unexpected prior receipt; inspect before reuse' }
    $previousOwner = (Get-Acl -LiteralPath $previous.bundle).GetOwner([System.Security.Principal.SecurityIdentifier]).Value
    if ($previousOwner -ne [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value) { throw 'Prior bundle belongs to another owner' }
    $verificationPath=Join-Path $previous.bundle 'authority\owner-verification.json'
    if (!(Test-Path -LiteralPath $verificationPath)) {
        $verificationPath=Join-Path $previous.bundle 'authority\interruption-verification.json'
        $interrupted=Get-Content -LiteralPath $verificationPath -Raw|ConvertFrom-Json
        if ($interrupted.status -ne 'expected-interruption-verified') { throw 'Prior interruption not reconciled' }
    }
    $verified = Get-Content -LiteralPath $verificationPath -Raw | ConvertFrom-Json
    if ($verified.nonce -ne $previous.nonce -or $verified.checks.syntheticCanaryRemoved -ne $true) { throw 'Earlier synthetic registry canary needs reconciliation first' }
    $archive = Join-Path (Split-Path $receiptPath) ('agentuser-trial-receipt.' + $previous.nonce + '.json')
    if (!(Test-Path -LiteralPath $archive)) { Copy-Item -LiteralPath $receiptPath -Destination $archive }
}
$worker = Get-LocalUser -Name AgentUser -ErrorAction Stop
$owner = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
if ($worker.SID -eq $owner) { throw 'Preparation must run from the normal account' }
$admins = Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID) { throw 'AgentUser must not be an administrator' }
$nonce = [guid]::NewGuid().ToString('N')
$bundle = Join-Path $env:ProgramData ('EnterpriseAgentP3-' + $nonce)
if (Test-Path -LiteralPath $bundle) { throw 'Trial directory already exists' }
New-Item -ItemType Directory -Path $bundle | Out-Null
function Set-TrialAcl([string]$path, [bool]$workerRead, [bool]$workerWrite) {
    $acl = New-Object System.Security.AccessControl.DirectorySecurity
    $acl.SetAccessRuleProtection($true,$false)
    $inherit = [System.Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit'
    foreach ($sid in @($owner.Value,'S-1-5-18','S-1-5-32-544')) {
        $identity = New-Object System.Security.Principal.SecurityIdentifier $sid
        $acl.AddAccessRule((New-Object System.Security.AccessControl.FileSystemAccessRule($identity,'FullControl',$inherit,'None','Allow')))
    }
    if ($workerRead -or $workerWrite) {
        $rights = $(if ($workerWrite) { 'Modify' } else { 'ReadAndExecute' })
        $acl.AddAccessRule((New-Object System.Security.AccessControl.FileSystemAccessRule($worker.SID,$rights,$inherit,'None','Allow')))
    }
    (Get-Item -LiteralPath $path).SetAccessControl($acl)
}
Set-TrialAcl $bundle $true $false
foreach ($name in @('workspace','reports','authority','control')) { New-Item -ItemType Directory -Path (Join-Path $bundle $name) | Out-Null }
Set-TrialAcl (Join-Path $bundle 'authority') $false $false
Set-TrialAcl (Join-Path $bundle 'workspace') $true $true
Set-TrialAcl (Join-Path $bundle 'reports') $true $true
$helperSource = Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\extracted\x64\wxc-exec.exe'
$signature = Get-AuthenticodeSignature -LiteralPath $helperSource
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notlike '*O=Microsoft Corporation,*') { throw 'Untrusted native helper' }
if ((Get-FileHash $helperSource -Algorithm SHA256).Hash -ne '090F5D1F7BB93104AB08DCD4E8034EF954AEEFCDAF6658DDE5F7DFF4CFC12F3A') { throw 'Native helper bytes changed' }
Copy-Item -LiteralPath $helperSource -Destination (Join-Path $bundle 'wxc-exec.exe')
@'
MIT License
Copyright (c) Microsoft Corporation.
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:
The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
'@ | Set-Content -LiteralPath (Join-Path $bundle 'LICENSE-MXC.txt') -Encoding UTF8
foreach ($file in @('agentuser-run.mjs','agentuser-payload.mjs')) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination (Join-Path $bundle $file) }
$trialFiles = @('agentuser-run.mjs','agentuser-payload.mjs','wxc-exec.exe')
if ($GuestNetwork) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'guest-network-probes.mjs') -Destination (Join-Path $bundle 'guest-network-probes.mjs')
    $target=Get-Content -LiteralPath (Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\wsl-target.json') -Raw|ConvertFrom-Json
    $target|Add-Member -NotePropertyName runNonce -NotePropertyValue $nonce
    [System.IO.File]::WriteAllText((Join-Path $bundle 'guest-network-target.json'),($target|ConvertTo-Json -Depth 5))
    $trialFiles += @('guest-network-probes.mjs','guest-network-target.json')
}
if ($ApplicationDispatch) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'dispatch-control.mjs') -Destination (Join-Path $bundle 'dispatch-control.mjs')
    $trialFiles += 'dispatch-control.mjs'
}
if ($ExtendedSuite) {
    foreach ($file in @('agentuser-suite.mjs','agentuser-extended-payload.mjs','job-native-controller.mjs','job-parent-crash.mjs')) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination (Join-Path $bundle $file)
        $trialFiles += $file
    }
    Copy-Item -LiteralPath (Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\job-host.exe') -Destination (Join-Path $bundle 'job-host.exe')
    $trialFiles += 'job-host.exe'
    [System.IO.File]::WriteAllText((Join-Path $bundle 'workspace\sample.txt'),"fixture baseline`n")
    $git = 'C:\Program Files\Git\cmd\git.exe'
    & $git -C (Join-Path $bundle 'workspace') init --quiet
    if ($LASTEXITCODE -ne 0) { throw 'Disposable Git init failed' }
    & $git -C (Join-Path $bundle 'workspace') add -- sample.txt
    if ($LASTEXITCODE -ne 0) { throw 'Disposable Git baseline failed' }
}
$privateCanary = 'synthetic-employee-private-' + $nonce
[System.IO.File]::WriteAllText((Join-Path $bundle 'authority\employee-private.txt'),$privateCanary)
$valueName = 'EPA_AGENTUSER_CANARY_' + $nonce
$registryKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment',$true)
try {
    if ($null -ne $registryKey.GetValue($valueName)) { throw 'Synthetic value already exists' }
    $registryKey.SetValue($valueName,'synthetic-employee-registry-' + $nonce,[Microsoft.Win32.RegistryValueKind]::String)
} finally { $registryKey.Close() }
$files = @{}
foreach ($file in $trialFiles) { $files[$file] = (Get-FileHash (Join-Path $bundle $file) -Algorithm SHA256).Hash.ToLowerInvariant() }
$manifest = @{version=1;purpose='fixed-agentuser-credential-boundary-trial';nonce=$nonce;ownerSid=$owner.Value;workerSid=$worker.SID.Value;registryValue=$valueName;repository=$repository;files=$files;extendedSuite=[bool]$ExtendedSuite;applicationDispatch=[bool]$ApplicationDispatch;interruptionTest=$InterruptionTest;guestNetwork=[bool]$GuestNetwork}
[System.IO.File]::WriteAllText((Join-Path $bundle 'manifest.json'),($manifest|ConvertTo-Json -Depth 5))
$receipt = @{bundle=$bundle;nonce=$nonce;ownerSid=$owner.Value;workerSid=$worker.SID.Value;registryValue=$valueName;files=$files;manifestHash=(Get-FileHash (Join-Path $bundle 'manifest.json')).Hash;privateFileHash=(Get-FileHash (Join-Path $bundle 'authority\employee-private.txt')).Hash;createdAt=(Get-Date).ToUniversalTime().ToString('o')}
$receipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $bundle 'authority\owner-receipt.json') -Encoding UTF8
$receipt | ConvertTo-Json | Set-Content -LiteralPath $receiptPath -Encoding UTF8
[pscustomobject]@{Bundle=$bundle;RunAs='AgentUser';Command=('& "C:\Program Files\nodejs\node.exe" "' + $bundle + '\agentuser-run.mjs"');Status='prepared-not-executed'} | ConvertTo-Json
