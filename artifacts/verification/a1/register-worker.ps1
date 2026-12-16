param([switch]$ProvisionOnly)
$ErrorActionPreference = 'Stop'
$nonce = 'a21b68ac4cf24eb8a8d5fc6600a11539'
$bundle = 'C:\ProgramData\EnterpriseAgentA1-Worker-' + $nonce
$name = 'EnterpriseAgentA1-' + $nonce
$workerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1009'
$ownerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1001'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
if ($identity.User.Value -ne $ownerSid) { throw 'Expected owner account required' }
$worker = Get-LocalUser -Name AgentUser
if (!$worker.Enabled -or $worker.SID.Value -ne $workerSid) { throw 'AgentUser identity unavailable or changed' }
$admins = Get-LocalGroup -SID 'S-1-5-32-544'
if (Get-LocalGroupMember $admins.Name | Where-Object SID -eq $worker.SID) { throw 'AgentUser must remain standard' }
$payload = Join-Path $bundle 'agentuser-worker.mjs'
foreach ($relative in @('', 'control', 'reports', 'agentuser-worker.mjs')) {
    $path = if ($relative) { Join-Path $bundle $relative } else { $bundle }
    $item = Get-Item -LiteralPath $path
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked fixture path refused' }
    $acl = Get-Acl -LiteralPath $path
    $rules = $acl.GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier])
    if ($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $ownerSid -or
        $rules.Count -ne 4 -or @($rules | Where-Object {
            $_.IdentityReference.Value -notin @($ownerSid,'S-1-5-18','S-1-5-32-544',$workerSid)
        }).Count) { throw 'Fixture ACL changed' }
    $rights = @($rules | Where-Object IdentityReference -eq $worker.SID)
    $expected = if ($relative -eq 'reports') { 'Modify, Synchronize' } else { 'ReadAndExecute, Synchronize' }
    if ($rights.Count -ne 1 -or $rights[0].AccessControlType -ne 'Allow' -or
        $rights[0].FileSystemRights -ne [Security.AccessControl.FileSystemRights]$expected) { throw 'Worker access changed' }
}
if ((Get-FileHash -LiteralPath $payload).Hash -ne '0CF2256FF2A0F26EA436884C2DD092C48A5A7491E2BABF46A029FF41AB415E7D') { throw 'Worker payload changed' }
if ((Get-ChildItem -LiteralPath (Join-Path $bundle 'reports') -Force) -or
    (Get-ChildItem -LiteralPath (Join-Path $bundle 'control') -Force)) { throw 'Fixture already used' }
$node = 'C:\Program Files\nodejs\node.exe'
if (!(Test-Path -LiteralPath $node -PathType Leaf)) { throw 'Required Node executable missing' }
if (!$ProvisionOnly) {
    [pscustomobject]@{status='preview';task=$name;workerSid=$workerSid;startsWorker=$false} | ConvertTo-Json
    return
}
if (!([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Administrator PowerShell required for task registration'
}
$service = New-Object -ComObject Schedule.Service
$service.Connect()
$folder = $service.GetFolder('\')
$definition = $service.NewTask(0)
$definition.Principal.UserId = $workerSid
$definition.Principal.LogonType = 3
$definition.Principal.RunLevel = 0
$definition.Settings.Enabled = $true
$definition.Settings.AllowDemandStart = $true
$definition.Settings.MultipleInstances = 2
$definition.Settings.ExecutionTimeLimit = 'PT45S'
$definition.Settings.DisallowStartIfOnBatteries = $false
$definition.Settings.StopIfGoingOnBatteries = $false
$action = $definition.Actions.Create(0)
$action.Path = $node
$action.Arguments = '"' + $payload + '"'
$action.WorkingDirectory = $bundle
$sddl = 'D:P(A;;GA;;;SY)(A;;GA;;;BA)(A;;GA;;;' + $ownerSid + ')'
$null = $folder.RegisterTaskDefinition($name,$definition,18,$workerSid,$null,3,$sddl)
[pscustomobject]@{status='registered';task=$name;workerSid=$workerSid;startsWorker=$false} | ConvertTo-Json
