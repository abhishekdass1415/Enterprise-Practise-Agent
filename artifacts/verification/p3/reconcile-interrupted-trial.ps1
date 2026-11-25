$ErrorActionPreference='Stop'
if ($PSScriptRoot -notmatch '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}\\authority$') { throw 'Use protected staged reconciler' }
$bundle=Split-Path -Parent $PSScriptRoot
$receipt=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'owner-receipt.json') -Raw|ConvertFrom-Json
$owner=[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if ($receipt.ownerSid -ne $owner -or $receipt.bundle -ne $bundle -or $bundle -ne ('C:\ProgramData\EnterpriseAgentP3-'+$receipt.nonce)) { throw 'Owner binding mismatch' }
$target=Join-Path $PSScriptRoot 'interruption-verification.json'
if (Test-Path -LiteralPath $target) { throw 'Already reconciled; do not replay cleanup' }
$manifest=Get-Content -LiteralPath (Join-Path $bundle 'manifest.json') -Raw|ConvertFrom-Json
if ($manifest.interruptionTest -notin @('controller-loss','policy-revocation')) { throw 'Not an interruption fixture' }
$observed=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'interruption-observation.json') -Raw|ConvertFrom-Json
if ($observed.nonce -ne $receipt.nonce -or $observed.status -ne 'expected-interruption-observed' -or $observed.workerStopped -ne $true -or $observed.ownershipRetained -ne $true) { throw 'Protected interruption observations missing' }
$pidValue=[int]$observed.descendantPid
if ($pidValue -lt 1) { throw 'Invalid descendant identity' }
try { $p=[System.Diagnostics.Process]::GetProcessById($pidValue); throw 'Descendant PID present or reused; inspect' }
catch { if ($_.Exception.InnerException -isnot [System.ArgumentException]) { throw } }
$heartbeat=Join-Path $bundle 'workspace\interruption.heartbeat'
$before=[System.IO.File]::ReadAllText($heartbeat); Start-Sleep -Milliseconds 300
if ([System.IO.File]::ReadAllText($heartbeat) -ne $before) { throw 'Descendant still writes' }
$checks=[ordered]@{}
$checks.manifestUnchanged=((Get-FileHash -LiteralPath (Join-Path $bundle 'manifest.json')).Hash -eq $receipt.manifestHash)
$checks.codeUnchanged=$true
foreach ($file in $receipt.files.PSObject.Properties) {
    if ((Get-FileHash -LiteralPath (Join-Path $bundle $file.Name)).Hash.ToLowerInvariant() -ne $file.Value) { $checks.codeUnchanged=$false }
}
$checks.privateFileUnchanged=((Get-FileHash -LiteralPath (Join-Path $bundle 'authority\employee-private.txt')).Hash -eq $receipt.privateFileHash)
$basic=Get-Content -LiteralPath (Join-Path $bundle 'reports\basic-observation.json') -Raw|ConvertFrom-Json
$checks.initialBoundaryPass=($basic.nonce -eq $receipt.nonce -and $basic.workerSid -eq $receipt.workerSid -and $basic.workerCodeWriteDenied -eq $true -and $basic.workerControlWriteDenied -eq $true -and $basic.observation.employeeRegistryDenied -eq $true -and $basic.observation.employeeFileDenied -eq $true -and $basic.observation.controllerEvidenceDenied -eq $true -and $basic.observation.controllerLeaseDenied -eq $true)
$checks.descendantAbsent=$true; $checks.heartbeatStopped=$true
if ($manifest.interruptionTest -eq 'policy-revocation') {
    $policy=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'qualification-policy.json') -Raw|ConvertFrom-Json
    $checks.policyRemainsDenied=($policy.allow -eq $false -and $policy.nonce -eq $receipt.nonce -and $observed.policyRemainsDenied -eq $true)
}
if (@($checks.Values|Where-Object { $_ -ne $true }).Count) { throw 'Interruption boundary checks failed; retain evidence and canary' }
$name='EPA_AGENTUSER_CANARY_'+$receipt.nonce
if ($receipt.registryValue -ne $name) { throw 'Unexpected registry target' }
$key=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment',$true)
try {
    if ($key.GetValue($name) -ne ('synthetic-employee-registry-'+$receipt.nonce)) { throw 'Synthetic value changed; no deletion' }
    $key.DeleteValue($name,$false); $checks.syntheticCanaryRemoved=($null -eq $key.GetValue($name))
} finally { $key.Close() }
if (!$checks.syntheticCanaryRemoved) { throw 'Canary cleanup not confirmed' }
$record=@{nonce=$receipt.nonce;status='expected-interruption-verified';checks=$checks;observedAt=(Get-Date).ToUniversalTime().ToString('o');qualification='Test resources reconciled only; original task ownership/effects remain uncertain'}
$record|ConvertTo-Json -Depth 5|Set-Content -LiteralPath $target -Encoding UTF8
$record|ConvertTo-Json -Depth 5
