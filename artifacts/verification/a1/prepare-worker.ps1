$ErrorActionPreference = 'Stop'
$owner = [Security.Principal.WindowsIdentity]::GetCurrent().User
$worker = (Get-LocalUser -Name AgentUser).SID
if ($worker.Value -ne 'S-1-5-21-3134828727-3944188594-1380357927-1009' -or $owner -eq $worker) {
    throw 'Run as the owner with the expected AgentUser account'
}
$root = Join-Path $env:ProgramData ('EnterpriseAgentA1-Worker-' + [guid]::NewGuid().ToString('N'))

function New-FixtureDirectory($path, $workerRights) {
    New-Item -ItemType Directory -Path $path | Out-Null
    $acl = [Security.AccessControl.DirectorySecurity]::new()
    $acl.SetAccessRuleProtection($true, $false)
    foreach ($sid in @($owner.Value, 'S-1-5-18', 'S-1-5-32-544')) {
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
            [Security.Principal.SecurityIdentifier]::new($sid), 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
    }
    $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
        $worker, $workerRights, 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
    Set-Acl -LiteralPath $path -AclObject $acl
    $actual = Get-Acl -LiteralPath $path
    if (!$actual.AreAccessRulesProtected -or $actual.Access.Count -ne 4) { throw 'Unexpected fixture ACL' }
}

New-FixtureDirectory $root 'ReadAndExecute'
New-FixtureDirectory (Join-Path $root 'control') 'ReadAndExecute'
New-FixtureDirectory (Join-Path $root 'reports') 'Modify'
$payload = Join-Path $root 'agentuser-worker.mjs'
[IO.File]::WriteAllBytes($payload, [IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'agentuser-worker.mjs')))
[IO.File]::WriteAllBytes((Join-Path $root 'worker-lease.mjs'), [IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'worker-lease.mjs')))
$hash = (Get-FileHash -LiteralPath $payload -Algorithm SHA256).Hash
[pscustomobject]@{bundle=$root; workerSid=$worker.Value; payloadSha256=$hash; status='staged-only'} | ConvertTo-Json
