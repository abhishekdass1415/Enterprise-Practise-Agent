param([ValidateSet('inspect','start','status','stop','verify','cleanup','cleanup-interrupted')][string]$Operation='inspect')
$ErrorActionPreference = 'Stop'
if ($PSScriptRoot -notmatch '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}\\authority$') { throw 'Use the protected staged bridge only' }
$bundle = Split-Path -Parent $PSScriptRoot
$receipt = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'owner-receipt.json') -Raw | ConvertFrom-Json
$owner = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if ($receipt.bundle -ne $bundle -or $receipt.ownerSid -ne $owner -or $receipt.nonce -notmatch '^[a-f0-9]{32}$' -or $bundle -ne ('C:\ProgramData\EnterpriseAgentP3-' + $receipt.nonce)) { throw 'Protected owner binding mismatch' }
if ((Get-Acl -LiteralPath $bundle).GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $owner) { throw 'Bundle owner changed' }
if ((Get-FileHash -LiteralPath (Join-Path $bundle 'manifest.json')).Hash -ne $receipt.manifestHash) { throw 'Manifest changed' }
foreach ($file in $receipt.files.PSObject.Properties) {
    if ($file.Name -match '[/\\:]' -or (Get-FileHash -LiteralPath (Join-Path $bundle $file.Name)).Hash.ToLowerInvariant() -ne $file.Value) { throw 'Fixed workload changed' }
}
$worker = Get-LocalUser -Name AgentUser
if (!$worker.Enabled -or $worker.SID.Value -ne $receipt.workerSid) { throw 'Worker identity changed' }
$admins = Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID) { throw 'Worker is an administrator' }
$service=New-Object -ComObject 'Schedule.Service'; $service.Connect(); $folder=$service.GetFolder('\')
$taskName='EnterpriseAgentP3-' + $receipt.nonce
$task=$folder.GetTask($taskName); $definition=$task.Definition
$action=$definition.Actions.Item(1)
$taskSid = $definition.Principal.UserId
if ($taskSid -notmatch '^S-1-') { $taskSid = (New-Object System.Security.Principal.NTAccount $taskSid).Translate([System.Security.Principal.SecurityIdentifier]).Value }
if ($definition.Actions.Count -ne 1 -or $definition.Triggers.Count -ne 0 -or $taskSid -ne $receipt.workerSid -or $definition.Principal.LogonType -ne 3 -or $definition.Principal.RunLevel -ne 0 -or $action.Path -ne 'C:\Program Files\nodejs\node.exe' -or $action.Arguments -ne ('"' + (Join-Path $bundle 'agentuser-run.mjs') + '"') -or $action.WorkingDirectory -ne $bundle) { throw 'Task definition does not match the fixed qualification workload' }
$running=@($task.GetInstances(0)).Count
switch ($Operation) {
    'start' {
        if ($running -ne 0 -or !$task.Enabled -or (Test-Path -LiteralPath (Join-Path $bundle 'reports\result.json')) -or (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'application-start.json'))) { throw 'Already attempted or unavailable task; no replay' }
        [System.IO.File]::WriteAllText((Join-Path $PSScriptRoot 'application-start.json'),(@{nonce=$receipt.nonce;stage='intent';at=(Get-Date).ToUniversalTime().ToString('o')}|ConvertTo-Json))
        $instance=$task.Run($null)
        $task.Enabled=$false # Prevent later demand launches; the current instance continues.
        [pscustomobject]@{nonce=$receipt.nonce;status='started';instance=$instance.InstanceGuid}|ConvertTo-Json
    }
    'stop' { $task.Enabled=$false; $task.Stop(0); [pscustomobject]@{nonce=$receipt.nonce;status='stop-requested'}|ConvertTo-Json }
    'verify' {
        if ($running -ne 0) { throw 'Worker still running; verification cannot release ownership' }
        & (Join-Path $PSScriptRoot 'verify-agentuser-trial.ps1')
    }
    'cleanup' {
        if ($running -ne 0) { throw 'Worker still running; retain task and ownership' }
        $verification=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'owner-verification.json') -Raw|ConvertFrom-Json
        if ($verification.nonce -ne $receipt.nonce -or $verification.status -ne 'owner-verified-local-trial-pass') { throw 'Owner verification required before cleanup' }
        $folder.DeleteTask($taskName,0)
        [pscustomobject]@{nonce=$receipt.nonce;status='removed'}|ConvertTo-Json
    }
    'cleanup-interrupted' {
        if ($running -ne 0) { throw 'Worker still running; cleanup blocked' }
        $verification=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'interruption-verification.json') -Raw|ConvertFrom-Json
        if ($verification.nonce -ne $receipt.nonce -or $verification.status -ne 'expected-interruption-verified' -or $verification.checks.syntheticCanaryRemoved -ne $true) { throw 'Protected interruption verification required' }
        $folder.DeleteTask($taskName,0)
        [pscustomobject]@{nonce=$receipt.nonce;status='removed';ownership='remains uncertain'}|ConvertTo-Json
    }
    default { [pscustomobject]@{nonce=$receipt.nonce;status='observed';running=$running;enabled=$task.Enabled;lastResult=$task.LastTaskResult}|ConvertTo-Json }
}
