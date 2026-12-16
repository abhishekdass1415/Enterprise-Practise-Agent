param([switch]$ProvisionOnly)
$ErrorActionPreference = 'Stop'
$nonce = '5a40820cf3924bf58d7009a7c99b9e99'
$root = 'C:\ProgramData\EnterpriseAgentA1-Worker-' + $nonce
$task = 'EnterpriseAgentA2-' + $nonce + '-v7'
$owner = 'S-1-5-21-3134828727-3944188594-1380357927-1001'
$worker = 'S-1-5-21-3134828727-3944188594-1380357927-1009'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
if ($identity.User.Value -ne $owner) { throw 'Owner session required' }
$account = Get-LocalUser -Name AgentUser
if (!$account.Enabled -or $account.SID.Value -ne $worker) { throw 'Expected AgentUser required' }
$admins = Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $account.SID) { throw 'Standard worker required' }
$payload = Join-Path $root 'contained-smoke-v7.mjs'
$manifest = Join-Path $root 'contained-manifest-v7.json'
foreach ($path in @($root,$payload,$manifest,(Join-Path $root 'reports'))) {
    if ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked fixture path refused' }
}
if ((Get-FileHash -LiteralPath $payload).Hash -ne 'd3a4d7f3dfd16beff7c813a0a868900fbcdfaf5c68856fe5e52d5554d7960bd7' -or
    (Get-FileHash -LiteralPath $manifest).Hash -ne '0dc16bdeee7f9f999993ba4bd881fd3d0160735d9fb91b464740f8226b13e32d') { throw 'Fixture pins changed' }
if (Test-Path -LiteralPath (Join-Path $root 'reports\contained-a2-observation-v7.json')) { throw 'Fixture already used' }
if (!$ProvisionOnly) {
    [pscustomobject]@{status='preview';task=$task;workerSid=$worker;startsWorker=$false} | ConvertTo-Json
    return
}
if (!([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Administrator PowerShell required for registration'
}
$service = New-Object -ComObject Schedule.Service
$service.Connect()
$folder = $service.GetFolder('\')
$definition = $service.NewTask(0)
$definition.Principal.UserId = $worker
$definition.Principal.LogonType = 3
$definition.Principal.RunLevel = 0
$definition.Settings.Enabled = $true
$definition.Settings.AllowDemandStart = $true
$definition.Settings.MultipleInstances = 2
$definition.Settings.ExecutionTimeLimit = 'PT75S'
$definition.Settings.DisallowStartIfOnBatteries = $false
$definition.Settings.StopIfGoingOnBatteries = $false
$action = $definition.Actions.Create(0)
$action.Path = 'C:\Program Files\nodejs\node.exe'
$action.Arguments = '"' + $payload + '"'
$action.WorkingDirectory = $root
$sddl = 'D:P(A;;GA;;;SY)(A;;GA;;;' + $owner + ')(A;;GA;;;BA)'
$null = $folder.RegisterTaskDefinition($task,$definition,18,$worker,$null,3,$sddl)
[pscustomobject]@{status='registered';task=$task;workerSid=$worker;startsWorker=$false} | ConvertTo-Json
