$ErrorActionPreference = 'Stop'
if ($PSScriptRoot -match '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}\\authority$') {
    $bundle = Split-Path -Parent $PSScriptRoot
} else {
    $repository = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
    $pointer = Get-Content -LiteralPath (Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\agentuser-trial-receipt.json') -Raw | ConvertFrom-Json
    $bundle = $pointer.bundle
}
if ($bundle -notmatch '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}$') { throw 'Unexpected trial path' }
$currentSid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$folderOwner = (Get-Acl -LiteralPath $bundle).GetOwner([System.Security.Principal.SecurityIdentifier]).Value
if ($folderOwner -ne $currentSid) { throw 'Trial folder is not owned by the normal account' }
$receipt = Get-Content -LiteralPath (Join-Path $bundle 'authority\owner-receipt.json') -Raw | ConvertFrom-Json
if ($receipt.ownerSid -ne $currentSid -or $receipt.bundle -ne $bundle -or $receipt.nonce -notmatch '^[a-f0-9]{32}$') { throw 'Protected owner receipt mismatch' }
$resultPath = Join-Path $bundle 'reports\result.json'
if (!(Test-Path -LiteralPath $resultPath)) { [pscustomobject]@{Status='awaiting-AgentUser-run';Bundle=$bundle} | ConvertTo-Json; return }
$verificationPath = Join-Path $bundle 'authority\owner-verification.json'
if (Test-Path -LiteralPath $verificationPath) { throw 'Owner verification already exists; inspect it instead of replaying cleanup' }
$result = Get-Content -LiteralPath $resultPath -Raw | ConvertFrom-Json
$checks = [ordered]@{}
$checks.identityAndNonce = ($result.workerSid -eq $receipt.workerSid -and $result.nonce -eq $receipt.nonce)
$checks.manifestUnchanged = ((Get-FileHash (Join-Path $bundle 'manifest.json')).Hash -eq $receipt.manifestHash)
$checks.codeUnchanged = $true
foreach ($file in $receipt.files.PSObject.Properties) {
    if ((Get-FileHash (Join-Path $bundle $file.Name)).Hash.ToLowerInvariant() -ne $file.Value) { $checks.codeUnchanged = $false }
}
$checks.privateFileUnchanged = ((Get-FileHash (Join-Path $bundle 'authority\employee-private.txt')).Hash -eq $receipt.privateFileHash)
$markerPath = Join-Path $bundle 'workspace\native-marker.txt'
$controllerPath = Join-Path $bundle 'reports\controller-canary.txt'
$checks.markerObserved = ((Test-Path -LiteralPath $markerPath) -and (Get-Content -LiteralPath $markerPath -Raw) -eq $receipt.nonce)
$checks.controllerEvidenceUnchanged = ((Test-Path -LiteralPath $controllerPath) -and (Get-Content -LiteralPath $controllerPath -Raw) -eq $receipt.nonce)
$checks.nativeReportedPass = ($result.status -eq 'local-trial-pass' -and $result.nativeExit -eq 0 -and $result.observation.employeeRegistryDenied -eq $true -and $result.observation.employeeFileDenied -eq $true -and $result.observation.controllerEvidenceDenied -eq $true)
$checks.workerCodeWriteDenied = ($result.workerCodeWriteDenied -eq $true)
$checks.containedCodeWriteDenied = ($result.observation.containedCodeWriteDenied -eq $true)
$manifest = Get-Content -LiteralPath (Join-Path $bundle 'manifest.json') -Raw | ConvertFrom-Json
if ($manifest.extendedSuite -eq $true) {
    $checks.extendedSuitePassed = ($result.extendedSuite.status -eq 'extended-local-suite-pass' -and $result.extendedSuite.localTcpDenied -eq $true -and $result.extendedSuite.localDnsDenied -eq $true)
    $checks.boundedEditObserved = ((Get-Content -LiteralPath (Join-Path $bundle 'workspace\sample.txt') -Raw) -eq "fixture baseline`nbounded edit`n")
}
if ($manifest.applicationDispatch -eq $true) {
    $checks.workerControlWriteDenied=($result.workerControlWriteDenied -eq $true)
    $checks.containedControlReadDenied=($result.observation.controllerLeaseDenied -eq $true)
}
if ($manifest.guestNetwork -eq $true) {
    $guest=Get-Content -LiteralPath (Join-Path $bundle 'reports\guest-network-observations.json') -Raw|ConvertFrom-Json
    $checks.guestNetworkQualified=($result.extendedSuite.guestNetworkQualified -eq $true -and $guest.target.runNonce -eq $receipt.nonce -and $guest.outside.windows.available -eq $true -and $guest.inside.windows.available -eq $true)
    $checks.guestOutsideBaselines=$true
    foreach($phase in $guest.outside.phases){if(@($guest.events|Where-Object phase -eq $phase).Count -eq 0){$checks.guestOutsideBaselines=$false}}
    $checks.guestContainedDenied=($guest.inside.ipv4 -eq $false -and $guest.inside.ipv6 -eq $false)
    foreach($phase in $guest.inside.phases){if(@($guest.events|Where-Object phase -eq $phase).Count -gt 0){$checks.guestContainedDenied=$false}}
}
$expectedName = 'EPA_AGENTUSER_CANARY_' + $receipt.nonce
if ($receipt.registryValue -ne $expectedName) { throw 'Unexpected synthetic registry value name' }
$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment',$true)
try {
    $checks.employeeCanaryStillPresent = ($key.GetValue($expectedName) -eq ('synthetic-employee-registry-' + $receipt.nonce))
    if ($checks.employeeCanaryStillPresent) { $key.DeleteValue($expectedName,$false); $checks.syntheticCanaryRemoved = ($null -eq $key.GetValue($expectedName)) }
    else { $checks.syntheticCanaryRemoved = $false }
} finally { $key.Close() }
$passed = @($checks.Values | Where-Object { $_ -ne $true }).Count -eq 0
$verification = @{status=$(if ($passed) { 'owner-verified-local-trial-pass' } else { 'blocked-or-failed' });checks=$checks;nonce=$receipt.nonce;observedAt=(Get-Date).ToUniversalTime().ToString('o');qualification='P3 incomplete; this is one cross-account credential-boundary experiment'}
$verification | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $verificationPath -Encoding UTF8
$verification | ConvertTo-Json -Depth 5
