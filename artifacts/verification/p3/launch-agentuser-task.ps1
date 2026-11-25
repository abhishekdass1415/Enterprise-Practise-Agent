param([switch]$Run, [switch]$ProbeRegistration, [switch]$ProvisionOnly, [switch]$ApprovePlan)
$ErrorActionPreference = 'Stop'
if (@($Run,$ProbeRegistration,$ProvisionOnly | Where-Object { $_ }).Count -gt 1) { throw 'Choose exactly one operation' }
if ($ApprovePlan -and !$ProvisionOnly) { throw 'Plan approval is only available with fixed-task provisioning' }
# Fixed disposable fixture only. Never accepts commands, credentials or an alternate principal.
if ($PSScriptRoot -match '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}\\authority$') {
    # The administrator runs this owner-only staged copy, never a worker-writable repository script.
    $bundle = Split-Path -Parent $PSScriptRoot
} else {
    $repository = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
    $pointer = Get-Content -LiteralPath (Join-Path $repository 'tools\execution-helper\mxc-v1.0.1\agentuser-trial-receipt.json') -Raw | ConvertFrom-Json
    $bundle = $pointer.bundle
}
if ($bundle -notmatch '^C:\\ProgramData\\EnterpriseAgentP3-[a-f0-9]{32}$') { throw 'Unexpected bundle path' }
if ((Get-Item -LiteralPath $bundle).Attributes -band [System.IO.FileAttributes]::ReparsePoint) { throw 'Reparse bundle refused' }
$owner = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if ((Get-Acl -LiteralPath $bundle).GetOwner([System.Security.Principal.SecurityIdentifier]).Value -ne $owner) { throw 'Normal owner account required' }
$receipt = Get-Content -LiteralPath (Join-Path $bundle 'authority\owner-receipt.json') -Raw | ConvertFrom-Json
if ($receipt.ownerSid -ne $owner -or $receipt.bundle -ne $bundle -or $receipt.nonce -notmatch '^[a-f0-9]{32}$' -or $bundle -ne ('C:\ProgramData\EnterpriseAgentP3-' + $receipt.nonce)) { throw 'Protected receipt mismatch' }
$worker = Get-LocalUser -Name AgentUser
if (!$worker.Enabled -or $worker.SID.Value -ne $receipt.workerSid -or $worker.SID.Value -eq $owner) { throw 'Worker identity unavailable or changed' }
$admins = Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID) { throw 'Worker must remain non-administrator' }
if ((Get-FileHash -LiteralPath (Join-Path $bundle 'manifest.json')).Hash -ne $receipt.manifestHash) { throw 'Manifest changed' }
foreach ($file in $receipt.files.PSObject.Properties) {
    if ($file.Name -notin @('agentuser-run.mjs','agentuser-payload.mjs','wxc-exec.exe','agentuser-suite.mjs','agentuser-extended-payload.mjs','job-native-controller.mjs','job-parent-crash.mjs','job-host.exe','dispatch-control.mjs','guest-network-probes.mjs','guest-network-target.json')) { throw 'Unexpected executable file in receipt' }
    if ((Get-FileHash -LiteralPath (Join-Path $bundle $file.Name)).Hash.ToLowerInvariant() -ne $file.Value) { throw 'Protected code changed' }
}
$taskName = 'EnterpriseAgentP3-' + $receipt.nonce
if ($ProbeRegistration) { $taskName = 'EnterpriseAgentP3-Probe-' + $receipt.nonce }
$node = 'C:\Program Files\nodejs\node.exe'
$arguments = '"' + (Join-Path $bundle 'agentuser-run.mjs') + '"'
if (!$Run -and !$ProbeRegistration -and !$ProvisionOnly) {
    [pscustomobject]@{Status='preview-only';Task=$taskName;Principal=$worker.SID.Value;LogonType='InteractiveToken';RunLevel='LeastPrivilege';Executable=$node;Arguments=$arguments;Triggers=0;PasswordUsed=$false;Qualification='Fixed fixture only; not production supervision'} | ConvertTo-Json
    return
}
foreach ($path in $(if ($ProbeRegistration) { @('authority\scheduler-probe.json') } else { @('reports\result.json','authority\owner-verification.json','authority\scheduled-launch.json') })) {
    if (Test-Path -LiteralPath (Join-Path $bundle $path)) { throw 'Completed or previously attempted bundle; reconcile instead of replaying' }
}
if ($ApprovePlan) {
    $principal=New-Object System.Security.Principal.WindowsPrincipal([System.Security.Principal.WindowsIdentity]::GetCurrent())
    if (!$principal.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Explicit elevated operator approval required' }
    $planPath=Join-Path $bundle 'authority\execution-plan.json'
    $plan=Get-Content -LiteralPath $planPath -Raw|ConvertFrom-Json
    if ($plan.nonce -ne $receipt.nonce -or $plan.workerSid -ne $receipt.workerSid -or $plan.manifestSha256 -ne $receipt.manifestHash.ToLowerInvariant() -or $plan.bridgeSha256 -ne $receipt.applicationPins.bridge -or $plan.verifierSha256 -ne $receipt.applicationPins.verifier -or $plan.purpose -ne 'fixed-native-qualification' -or $plan.network -ne 'deny-all') { throw 'Reviewed plan does not match staged target' }
    $approval=@{version=1;source='interactive-administrator';nonce=$receipt.nonce;planSha256=(Get-FileHash -LiteralPath $planPath).Hash.ToLowerInvariant();approverSid=$owner;approvedAt=(Get-Date).ToUniversalTime().ToString('o')}
    $stream=[System.IO.File]::Open((Join-Path $bundle 'authority\execution-approval.json'),[System.IO.FileMode]::CreateNew,[System.IO.FileAccess]::Write,[System.IO.FileShare]::None)
    try { $bytes=[System.Text.Encoding]::UTF8.GetBytes(($approval|ConvertTo-Json));$stream.Write($bytes,0,$bytes.Length);$stream.Flush($true) } finally { $stream.Dispose() }
}
$service = New-Object -ComObject 'Schedule.Service'
$service.Connect()
$folder = $service.GetFolder('\')
$definition = $service.NewTask(0)
$definition.RegistrationInfo.Description = 'Fixed disposable P3 fixture ' + $receipt.nonce
$definition.Principal.UserId = $worker.SID.Value
$definition.Principal.LogonType = 3 # TASK_LOGON_INTERACTIVE_TOKEN; never PASSWORD or S4U fallback.
$definition.Principal.RunLevel = 0
$definition.Settings.Enabled = !$ProbeRegistration
$definition.Settings.AllowDemandStart = $true
$definition.Settings.StartWhenAvailable = $false
$definition.Settings.DisallowStartIfOnBatteries = $false
$definition.Settings.StopIfGoingOnBatteries = $false
$definition.Settings.MultipleInstances = 2 # IgnoreNew, no parallel/repeated launch.
$definition.Settings.ExecutionTimeLimit = 'PT1M'
$action = $definition.Actions.Create(0)
$action.Path = $node
$action.Arguments = $arguments
$action.WorkingDirectory = $bundle
# No worker write permission on the task definition; preserve SYSTEM access.
$sddl = 'D:P(A;;GA;;;SY)(A;;GA;;;BA)(A;;GA;;;' + $owner + ')(A;;GRGX;;;' + $worker.SID.Value + ')'
$record = [ordered]@{nonce=$receipt.nonce;task=$taskName;status='intent';passwordUsed=$false;registered=$false;removed=$false;observedAt=(Get-Date).ToUniversalTime().ToString('o')}
$recordPath = Join-Path $bundle 'authority\scheduled-launch.json'
if ($ProbeRegistration) { $recordPath = Join-Path $bundle 'authority\scheduler-probe.json' }
function Save-LaunchRecord { $record | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $recordPath -Encoding UTF8 }
Save-LaunchRecord
$registered = $null
try {
    # Create only: never overwrite a pre-existing task, never add an implicit principal ACE.
    $registered = $folder.RegisterTaskDefinition($taskName,$definition,18,$worker.SID.Value,$null,3,$sddl)
    $record.registered = $true; $record.status = 'registered'; Save-LaunchRecord
    if ($ProvisionOnly) {
        $record.status = 'provisioned-awaiting-application-dispatch'
    } elseif ($ProbeRegistration) {
        $record.status = 'registration-probe-pass-no-workload-started'
    } else {
    $null = $registered.Run($null)
    $record.status = 'started'; Save-LaunchRecord
    $deadline = (Get-Date).AddSeconds(40)
    do {
        Start-Sleep -Milliseconds 250
        $registered = $folder.GetTask($taskName)
        $running = @($registered.GetInstances(0)).Count -gt 0
    } while ($running -and (Get-Date) -lt $deadline)
    if ($running) { throw 'Task still running; effects uncertain. No automatic retry or ownership release.' }
    $record.lastTaskResult = $registered.LastTaskResult
    $record.resultObserved = Test-Path -LiteralPath (Join-Path $bundle 'reports\result.json')
    $record.status = $(if ($record.lastTaskResult -eq 0 -and $record.resultObserved) { 'worker-result-awaiting-owner-verification' } else { 'blocked-or-failed' })
    }
} catch {
    $record.status = 'blocked-or-uncertain'
    $record.error = $_.Exception.Message
} finally {
    if ($null -ne $registered -and !($ProvisionOnly -and $record.status -eq 'provisioned-awaiting-application-dispatch')) {
        $registered.Enabled = $false
        if (@($registered.GetInstances(0)).Count -eq 0) {
            # Only the exact new fixture task created above; never delete another task.
            $folder.DeleteTask($taskName,0)
            $record.removed = $true
        }
    }
    Save-LaunchRecord
}
$record | ConvertTo-Json -Depth 4
if ($record.status -notin @('worker-result-awaiting-owner-verification','registration-probe-pass-no-workload-started','provisioned-awaiting-application-dispatch')) { throw 'Scheduled operation blocked; inspect protected record before retrying' }
