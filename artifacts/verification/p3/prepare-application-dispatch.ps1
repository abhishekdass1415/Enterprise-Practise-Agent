param([ValidateSet('controller-loss','policy-revocation')][string]$InterruptionTest, [switch]$GuestNetwork)
$ErrorActionPreference='Stop'
# Preparation within the owner-approved disposable qualification boundary; no task registration or launch.
if ($InterruptionTest) { & (Join-Path $PSScriptRoot 'prepare-agentuser-trial.ps1') -ExtendedSuite -ApplicationDispatch -InterruptionTest $InterruptionTest }
else { & (Join-Path $PSScriptRoot 'prepare-agentuser-trial.ps1') -ExtendedSuite -ApplicationDispatch -GuestNetwork:$GuestNetwork }
$repository=[System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
$pointerPath=Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\agentuser-trial-receipt.json'
$pointer=Get-Content -LiteralPath $pointerPath -Raw|ConvertFrom-Json
if ($pointer.nonce -notmatch '^[a-f0-9]{32}$' -or $pointer.bundle -ne ('C:\ProgramData\EnterpriseAgentP3-' + $pointer.nonce)) { throw 'Unexpected prepared fixture' }
$authority=Join-Path $pointer.bundle 'authority'
foreach ($file in @('launch-agentuser-task.ps1','scheduled-fixture-bridge.ps1','verify-agentuser-trial.ps1','reconcile-interrupted-trial.ps1')) {
    $target=Join-Path $authority $file
    if (Test-Path -LiteralPath $target) { throw 'Authority script already staged' }
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $target
}
$receiptPath=Join-Path $authority 'owner-receipt.json'
$receipt=Get-Content -LiteralPath $receiptPath -Raw|ConvertFrom-Json
$pins=@{bridge=(Get-FileHash -LiteralPath (Join-Path $authority 'scheduled-fixture-bridge.ps1')).Hash.ToLowerInvariant();verifier=(Get-FileHash -LiteralPath (Join-Path $authority 'verify-agentuser-trial.ps1')).Hash.ToLowerInvariant();reconciler=(Get-FileHash -LiteralPath (Join-Path $authority 'reconcile-interrupted-trial.ps1')).Hash.ToLowerInvariant()}
$receipt|Add-Member -NotePropertyName applicationPins -NotePropertyValue $pins
$receipt|ConvertTo-Json -Depth 10|Set-Content -LiteralPath $receiptPath -Encoding UTF8
$receipt|ConvertTo-Json -Depth 10|Set-Content -LiteralPath $pointerPath -Encoding UTF8
# This expresses the already-approved fixed P3 fixture scope, not permission for production commands.
$policy=@{allow=$true;nonce=$pointer.nonce;revision='P3-fixed-suite-v1';purpose='fixed-native-qualification'}
[System.IO.File]::WriteAllText((Join-Path $authority 'qualification-policy.json'),($policy|ConvertTo-Json))
& 'C:\Program Files\nodejs\node.exe' (Join-Path $PSScriptRoot 'create-native-plan.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Native plan preparation failed; do not provision' }
& (Join-Path $authority 'launch-agentuser-task.ps1')
