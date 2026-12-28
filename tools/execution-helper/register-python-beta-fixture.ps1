[CmdletBinding(DefaultParameterSetName='Provision')]
param(
    [Parameter(Mandatory, ParameterSetName='Provision')][switch]$Provision,
    [Parameter(Mandatory, ParameterSetName='Provision')][string]$Python,
    [Parameter(Mandatory, ParameterSetName='Run')][switch]$Run,
    [Parameter(Mandatory, ParameterSetName='Inspect')][switch]$Inspect,
    [Parameter(Mandatory, ParameterSetName='Run')]
    [Parameter(Mandatory, ParameterSetName='Inspect')][string]$Bundle
)
$ErrorActionPreference = 'Stop'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$owner = $identity.User.Value
if (![Environment]::Is64BitProcess -or
    !([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Run from the owner account in elevated 64-bit Windows PowerShell'
}
if ($Run -and ([Console]::IsInputRedirected -or [Console]::IsOutputRedirected)) {
    throw 'Run the interactive fixture in an elevated console with keyboard input'
}
$worker = Get-LocalUser -Name AgentUser
$administrators = Get-LocalGroup -SID 'S-1-5-32-544'
if (!$worker.Enabled -or $worker.SID.Value -eq $owner -or
    (Get-LocalGroupMember $administrators.Name | Where-Object SID -eq $worker.SID)) {
    throw 'A separate enabled standard AgentUser account is required'
}
$workerSid = $worker.SID.Value
$service = New-Object -ComObject Schedule.Service
$service.Connect()
$folder = $service.GetFolder('\')
$commandHost = Join-Path $env:SystemRoot 'System32\cmd.exe'

function Set-FixtureAcl([string]$path, [string]$workerRights) {
    $acl = [Security.AccessControl.DirectorySecurity]::new()
    $acl.SetOwner($identity.User)
    $acl.SetAccessRuleProtection($true, $false)
    foreach ($sid in @($owner, 'S-1-5-18', 'S-1-5-32-544')) {
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
            [Security.Principal.SecurityIdentifier]::new($sid), 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
    }
    if ($workerRights) {
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
            $worker.SID, $workerRights, 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
    }
    Set-Acl -LiteralPath $path -AclObject $acl
}

function Write-NewJson([string]$path, $value) {
    $file = [IO.File]::Open($path, 'CreateNew', 'Write', 'None')
    try {
        $bytes = [Text.Encoding]::UTF8.GetBytes(($value | ConvertTo-Json -Depth 22))
        $file.Write($bytes, 0, $bytes.Length)
        $file.Flush($true)
    } finally { $file.Dispose() }
}

function Assert-Physical([string]$path) {
    $item = Get-Item -LiteralPath $path -Force
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Reparse path refused: $path" }
}

function Invoke-FixtureNode([string]$script, [string]$mode, [string]$value) {
    $savedNodeOptions = $env:NODE_OPTIONS
    $savedNodePath = $env:NODE_PATH
    try {
        $env:NODE_OPTIONS = $null
        $env:NODE_PATH = $null
        & 'C:\Program Files\nodejs\node.exe' --no-global-search-paths $script $mode $value
    } finally {
        $env:NODE_OPTIONS = $savedNodeOptions
        $env:NODE_PATH = $savedNodePath
    }
}

function Assert-FixtureAcl([string]$path, [string]$workerRights, [switch]$AllowInheritedProgram) {
    Assert-Physical $path
    $acl = Get-Acl -LiteralPath $path
    $sidType = [Security.Principal.SecurityIdentifier]
    $actualOwner = $acl.GetOwner($sidType).Value
    $legacyProgram = $AllowInheritedProgram -and $actualOwner -eq 'S-1-5-32-544' -and !$acl.AreAccessRulesProtected
    if (!$legacyProgram -and ($actualOwner -ne $owner -or !$acl.AreAccessRulesProtected)) {
        throw "Fixture directory owner or inheritance changed: $path ($actualOwner)"
    }
    $expected = @{}
    foreach ($sid in @($owner, 'S-1-5-18', 'S-1-5-32-544')) {
        $expected[$sid] = [Security.AccessControl.FileSystemRights]::FullControl
    }
    if ($workerRights) {
        $expected[$workerSid] = [Security.AccessControl.FileSystemRights]$workerRights -bor
            [Security.AccessControl.FileSystemRights]::Synchronize
    }
    $rules = @($acl.GetAccessRules($true, $true, $sidType))
    if ($rules.Count -ne $expected.Count) { throw "Unexpected fixture ACL rule count: $path" }
    foreach ($rule in $rules) {
        $sid = $rule.IdentityReference.Value
        if (!$expected.ContainsKey($sid) -or $rule.FileSystemRights -ne $expected[$sid] -or
            $rule.AccessControlType -ne 'Allow' -or $rule.InheritanceFlags -ne 'ContainerInherit,ObjectInherit' -or
            $rule.PropagationFlags -ne 'None' -or $rule.IsInherited -ne [bool]$legacyProgram) {
            throw "Unexpected fixture ACL rule: $path ($sid)"
        }
        $expected.Remove($sid)
    }
}

if ($Provision) {
    $repository = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
    $node = 'C:\Program Files\nodejs\node.exe'
    if ((& $node --version) -ne 'v22.23.3') { throw 'Expected installed Node 22.23.3' }
    $pythonSource = Split-Path -Parent (Resolve-Path -LiteralPath $Python).Path
    $helpers = Join-Path $PSScriptRoot 'mxc-v1.0.1'
    $pins = @{
        (Join-Path $pythonSource 'python.exe') = '42AC541168E97DEDB9AABD8BE335539FC41C682E414B9E8D137B164FB68683B0'
        (Join-Path $pythonSource 'python312.dll') = 'E7890E38256F04EE0B55AC5276BBF3AC61392C3A3CE150BB5497B709803E17CE'
        (Join-Path $helpers 'job-host.exe') = '1A819809AAA807DAE5D8FEB83BE1D20E7B07367C039C3A75BA2C796A870866E5'
        (Join-Path $helpers 'extracted\x64\wxc-exec.exe') = '090F5D1F7BB93104AB08DCD4E8034EF954AEEFCDAF6658DDE5F7DFF4CFC12F3A'
    }
    foreach ($pin in $pins.GetEnumerator()) {
        Assert-Physical $pin.Key
        if ((Get-FileHash -LiteralPath $pin.Key).Hash -ne $pin.Value) { throw "Tool pin changed: $($pin.Key)" }
    }
    $required = @('dist\python-beta-preview.js','node_modules\better-sqlite3\prebuilds\win32-x64.node')
    foreach ($relative in $required) { Assert-Physical (Join-Path $repository $relative) }
    $nonce = [guid]::NewGuid().ToString('N')
    $Bundle = Join-Path $env:ProgramData "EnterpriseAgentPythonBeta-$nonce"
    if (Test-Path -LiteralPath $Bundle) { throw 'Fixture directory already exists' }
    New-Item -ItemType Directory -Path $Bundle | Out-Null
    Set-FixtureAcl $Bundle 'ReadAndExecute'
    $program = Join-Path $Bundle 'program'
    foreach ($directory in @('program','authority','diagnostics','run-1','run-2')) {
        New-Item -ItemType Directory -Path (Join-Path $Bundle $directory) | Out-Null
    }
    Set-FixtureAcl $program 'ReadAndExecute'
    $authority = Join-Path $Bundle 'authority'
    Set-FixtureAcl $authority ''
    [IO.File]::WriteAllText((Join-Path $authority 'owner-canary.txt'), 'Disposable owner-only evidence')
    foreach ($slot in 1,2) { Set-FixtureAcl (Join-Path $Bundle "run-$slot") 'Modify' }
    Set-FixtureAcl (Join-Path $Bundle 'diagnostics') 'Modify'
    $runner = Join-Path $program 'tools\execution-helper'
    $native = Join-Path $runner 'mxc-v1.0.1'
    $sqlite = Join-Path $program 'node_modules\better-sqlite3'
    $pythonStage = Join-Path $program 'python'
    foreach ($directory in @((Join-Path $native 'extracted\x64'), $sqlite, (Join-Path $pythonStage 'Lib'))) {
        New-Item -ItemType Directory -Path $directory -Force | Out-Null
    }
    Copy-Item -LiteralPath (Join-Path $repository 'dist') -Destination $program -Recurse
    [IO.File]::WriteAllText((Join-Path $program 'package.json'), '{"type":"module"}')
    foreach ($item in @('package.json','lib','prebuilds')) {
        Copy-Item -LiteralPath (Join-Path $repository "node_modules\better-sqlite3\$item") -Destination $sqlite -Recurse
    }
    foreach ($item in @('verify-python-beta-fixture.mjs','python-beta-runtime.mjs','python-beta-unittest.py')) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $runner
    }
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'run-python-beta-scheduled-fixture.mjs') -Destination $program
    [IO.File]::WriteAllLines((Join-Path $program 'launch-fixture.cmd'), @(
        '@echo off',
        'set "NODE_OPTIONS="',
        'set "NODE_PATH="',
        '"C:\Program Files\nodejs\node.exe" --no-global-search-paths "%~dp0run-python-beta-scheduled-fixture.mjs" >> "%~dp0..\diagnostics\worker.log" 2>&1',
        'exit /b %ERRORLEVEL%'
    ))
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'verify-python-beta-scheduled-evidence.mjs') -Destination $program
    $operatorHelper = Join-Path $program 'python-beta-operator.mjs'
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'python-beta-operator.mjs') -Destination $program
    Invoke-FixtureNode $operatorHelper 'provision' $owner
    if ($LASTEXITCODE -ne 0) { throw 'Fixture key provisioning failed' }
    Copy-Item -LiteralPath (Join-Path $helpers 'job-host.exe') -Destination $native
    Copy-Item -LiteralPath (Join-Path $helpers 'extracted\x64\wxc-exec.exe') -Destination (Join-Path $native 'extracted\x64')
    foreach ($item in @('python.exe','python3.dll','python312.dll','vcruntime140.dll','vcruntime140_1.dll','DLLs','LICENSE.txt')) {
        Copy-Item -LiteralPath (Join-Path $pythonSource $item) -Destination $pythonStage -Recurse
    }
    Get-ChildItem -LiteralPath (Join-Path $pythonSource 'Lib') -Force |
        Where-Object Name -ne 'site-packages' |
        ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $pythonStage 'Lib') -Recurse }
    $runtime = & $node --no-global-search-paths (Join-Path $runner 'python-beta-runtime.mjs') (Join-Path $pythonStage 'python.exe') | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $runtime.sha256 -ne 'c67796044555d394f1586631983df83ee52bd57e17f5a8eabc3f76e8d0aeaed1') {
        throw 'Staged Python standard-library runtime does not match the qualified inventory'
    }
    $files = [ordered]@{}
    foreach ($item in (Get-ChildItem -LiteralPath $program -Recurse -Force | Sort-Object FullName)) {
        Assert-Physical $item.FullName
        if (!$item.PSIsContainer) { $files[$item.FullName.Substring($program.Length + 1)] = (Get-FileHash -LiteralPath $item.FullName).Hash }
    }
    $task = "EnterpriseAgentPythonBeta-$nonce"
    $arguments = '/d /s /v:off /c ""' + (Join-Path $program 'launch-fixture.cmd') + '""'
    $registration = [ordered]@{bundle=$Bundle; task=$task; ownerSid=$owner; workerSid=$workerSid
        executable=$commandHost; arguments=$arguments; files=$files; preflightVersion=3; runtime=$runtime}
    Write-NewJson (Join-Path $program 'registration.json') $registration
    $definition = $service.NewTask(0)
    $definition.RegistrationInfo.Description = 'Disposable Python beta fixture. Interactive exact-review approvals required.'
    $definition.Principal.UserId = $workerSid
    $definition.Principal.LogonType = 3
    $definition.Principal.RunLevel = 0
    $definition.Settings.Enabled = $true
    $definition.Settings.AllowDemandStart = $true
    $definition.Settings.StartWhenAvailable = $false
    $definition.Settings.MultipleInstances = 2
    $definition.Settings.ExecutionTimeLimit = 'PT15M'
    $definition.Settings.DisallowStartIfOnBatteries = $false
    $definition.Settings.StopIfGoingOnBatteries = $false
    $action = $definition.Actions.Create(0)
    $action.Path = $commandHost
    $action.Arguments = $arguments
    $action.WorkingDirectory = $program
    $sddl = "D:P(A;;GA;;;SY)(A;;GA;;;BA)(A;;GA;;;$owner)"
    $null = $folder.RegisterTaskDefinition($task, $definition, 18, $workerSid, $null, 3, $sddl)
    [pscustomobject]@{status='registered'; bundle=$Bundle; task=$task; workerSid=$workerSid; started=$false} | ConvertTo-Json
    return
}

if ($Bundle -notmatch ('^' + [regex]::Escape($env:ProgramData) + '\\EnterpriseAgentPythonBeta-([a-f0-9]{32})$')) {
    throw 'Specify the exact fresh bundle printed by this script'
}
$task = 'EnterpriseAgentPythonBeta-' + $Matches[1]
$program = Join-Path $Bundle 'program'
$authority = Join-Path $Bundle 'authority'
Assert-FixtureAcl $Bundle 'ReadAndExecute'
Assert-FixtureAcl $program 'ReadAndExecute' -AllowInheritedProgram
Assert-FixtureAcl $authority ''
$receiptPath = Join-Path $program 'registration.json'
Assert-Physical $receiptPath
$receipt = Get-Content -LiteralPath $receiptPath -Raw | ConvertFrom-Json
if ($receipt.task -cne $task -or $receipt.bundle -cne $Bundle -or $receipt.ownerSid -ne $owner -or $receipt.workerSid -ne $workerSid) {
    throw 'Fixture registration receipt changed'
}
if ($receipt.executable -cne $commandHost -or $receipt.preflightVersion -ne 3) {
    throw 'This fixture lacks protected interactive approval. Preserve its records and provision a fresh fixture.'
}
$registered = $folder.GetTask($task)
$definition = $registered.Definition
$principalSid = $definition.Principal.UserId
if ($principalSid -notmatch '^S-1-') {
    $principalSid = [Security.Principal.NTAccount]::new($principalSid).Translate([Security.Principal.SecurityIdentifier]).Value
}
if ($definition.Actions.Count -ne 1 -or $definition.Triggers.Count -ne 0 -or
    $principalSid -ne $workerSid -or $definition.Principal.LogonType -ne 3 -or $definition.Principal.RunLevel -ne 0 -or
    $definition.Settings.MultipleInstances -ne 2 -or $definition.Settings.ExecutionTimeLimit -ne 'PT15M' -or
    $definition.Actions.Item(1).Path -cne $commandHost -or $definition.Actions.Item(1).Arguments -cne $receipt.arguments -or
    $definition.Actions.Item(1).WorkingDirectory -cne $program -or !$registered.Enabled -or @($registered.GetInstances(0)).Count) {
    throw 'Fixture task identity changed or task is unavailable'
}
$interactiveAccount = "$env:COMPUTERNAME\$($worker.Name)"
$session = Get-Process -Name explorer -IncludeUserName -ErrorAction SilentlyContinue |
    Where-Object { $_.SessionId -gt 0 -and $_.UserName -eq $interactiveAccount }
if (!$session) { throw 'Sign in interactively as AgentUser and leave its Explorer session running before approving a fixture run' }
foreach ($file in $receipt.files.PSObject.Properties) {
    Assert-Physical (Join-Path $program $file.Name)
    if ((Get-FileHash -LiteralPath (Join-Path $program $file.Name)).Hash -ne $file.Value) { throw 'Protected fixture files changed' }
}
if ($Inspect) {
    $preflight = Test-Path -LiteralPath (Join-Path $authority 'preflight.json')
    if (!$preflight -and (Test-Path -LiteralPath (Join-Path $program 'preflight-request.json'))) {
        throw 'Fixture startup preflight is unresolved'
    }
    foreach ($slot in 1,2) {
        if ((Test-Path -LiteralPath (Join-Path $program "approval-$slot.json")) -and
            !(Test-Path -LiteralPath (Join-Path $authority "verified-$slot.json"))) {
            throw "Fixture slot $slot is unresolved"
        }
    }
    [pscustomobject]@{status='ready'; task=$task; workerSid=$workerSid; runtime=$receipt.runtime
        verifiedStartup=$preflight; started=$false} | ConvertTo-Json -Depth 4
    return
}
function Start-FixtureTask([string]$stage, [int]$approvalSlot = 0) {
    $before = $folder.GetTask($task)
    if ($before.State -ne 3 -or @($before.GetInstances(0)).Count) { throw 'Fixture task is not idle' }
    $lastRun = $before.LastRunTime
    # Task Scheduler timestamps have one-second resolution.
    while ((Get-Date) - $lastRun -lt [timespan]::FromSeconds(2)) { Start-Sleep -Milliseconds 250 }
    $null = $before.Run($null)
    $deadline = [datetimeoffset]::UtcNow.AddMinutes(16)
    if ($approvalSlot) {
        $helper = Join-Path $program 'python-beta-operator.mjs'
        $savedNodeOptions = $env:NODE_OPTIONS
        $savedNodePath = $env:NODE_PATH
        try {
            $env:NODE_OPTIONS = $null
            $env:NODE_PATH = $null
            $arguments = '--no-global-search-paths "' + $helper + '" confirm ' + $approvalSlot
            $operator = Start-Process -FilePath 'C:\Program Files\nodejs\node.exe' -NoNewWindow -Wait -PassThru -ArgumentList $arguments
            if ($operator.ExitCode -ne 0) { throw 'Interactive fixture approval stopped. Preserve the bundle and allow the worker to exit.' }
        } finally {
            $env:NODE_OPTIONS = $savedNodeOptions
            $env:NODE_PATH = $savedNodePath
        }
    }
    do {
        Start-Sleep -Milliseconds 300
        $observed = $folder.GetTask($task)
        $finished = $observed.LastRunTime -ne $lastRun -and $observed.State -eq 3 -and !@($observed.GetInstances(0)).Count
    } until ($finished -or [datetimeoffset]::UtcNow -ge $deadline)
    if (!$finished -or $observed.LastTaskResult -ne 0) {
        throw "Scheduled $stage failed or is uncertain (last result $($observed.LastTaskResult)). Retain the bundle and inspect diagnostics\worker.log."
    }
    return $observed
}

$diagnostics = Join-Path $Bundle 'diagnostics'
Assert-FixtureAcl $diagnostics 'Modify'
$preflightRecord = Join-Path $authority 'preflight.json'
$preflightRequest = Join-Path $program 'preflight-request.json'
if (!(Test-Path -LiteralPath $preflightRecord)) {
    if (Test-Path -LiteralPath $preflightRequest) { throw 'An earlier startup preflight is unresolved. Preserve the bundle and its diagnostics.' }
    $preflight = [ordered]@{id=[guid]::NewGuid().ToString('N')
        registrationSha256=(Get-FileHash -LiteralPath $receiptPath).Hash; expiresAt=[datetimeoffset]::UtcNow.AddMinutes(3).ToString('o')}
    Write-NewJson $preflightRequest $preflight
    $registered = Start-FixtureTask 'startup preflight'
    $preflightResult = Join-Path $diagnostics 'preflight.json'
    Assert-Physical $preflightResult
    $observed = Get-Content -LiteralPath $preflightResult -Raw | ConvertFrom-Json
    if ($observed.preflightId -ne $preflight.id -or $observed.workerSid -ne $workerSid -or
        $observed.ownerCanaryDenied -ne $true -or $observed.approvalKeyDenied -ne $true -or
        $observed.evidenceKeyWriteDenied -ne $true -or $observed.executionStarted -ne $false -or
        $observed.runtime.sha256 -ne $receipt.runtime.sha256) {
        throw 'Scheduled startup preflight receipt did not match'
    }
    Write-NewJson $preflightRecord $observed
    [pscustomobject]@{status='startup-preflight-pass'; evidence=$preflightRecord} | ConvertTo-Json
}
foreach ($slot in 1,2) {
    $retained = Join-Path $authority "verified-$slot.json"
    if (Test-Path -LiteralPath $retained) { continue }
    $approvalPath = Join-Path $program "approval-$slot.json"
    if (Test-Path -LiteralPath $approvalPath) { throw 'Earlier start is unresolved. Inspect the fresh bundle and do not replay it.' }
    $work = Join-Path $Bundle "run-$slot"
    Assert-FixtureAcl $work 'Modify'
    $approval = [ordered]@{id=[guid]::NewGuid().ToString('N'); slot=$slot
        registrationSha256=(Get-FileHash -LiteralPath $receiptPath).Hash; expiresAt=[datetimeoffset]::UtcNow.AddMinutes(3).ToString('o')}
    Write-NewJson $approvalPath $approval
    $registered = Start-FixtureTask "fixture slot $slot" $slot
    $node = 'C:\Program Files\nodejs\node.exe'
    $ownerVerifier = Join-Path $program 'verify-python-beta-scheduled-evidence.mjs'
    $savedNodeOptions = $env:NODE_OPTIONS
    $savedNodePath = $env:NODE_PATH
    try {
        $env:NODE_OPTIONS = $null
        $env:NODE_PATH = $null
        $verification = & $node --no-global-search-paths $ownerVerifier $slot
        if ($LASTEXITCODE -ne 0) { throw 'Native observation signature or binding was invalid' }
    } finally {
        $env:NODE_OPTIONS = $savedNodeOptions
        $env:NODE_PATH = $savedNodePath
    }
    $evidence = $verification | ConvertFrom-Json
    $result = $evidence.result
    if ($result.approvalId -ne $approval.id -or $result.slot -ne $slot -or $result.workerSid -ne $workerSid -or
        $result.ownerCanaryDenied -ne $true -or $result.exit -ne 0 -or $result.native.status -ne 'native-fixture-components-passed' -or
        $result.native.operatorMode -ne 'interactive-fixture-owner' -or
        (@($result.native.runs | ForEach-Object code) -join ',') -ne '1,0,130,124,125,1,0' -or
        $result.native.runtime.sha256 -ne $receipt.runtime.sha256 -or
        @($result.native.runs | Where-Object { !$_.replayDenied -or !$_.fixtureProcessAbsent -or $_.lifecycle[-1].activeProcesses -ne 0 }).Count) {
        throw 'Scheduled native receipt did not meet the fixture checks'
    }
    Write-NewJson $retained ([ordered]@{task=$task; lastRun=$registered.LastRunTime; lastTaskResult=$registered.LastTaskResult
        result=$result; observations=$evidence.observations; recovery=$evidence.recovery; comparisons=$evidence.comparisons})
    [pscustomobject]@{status='fixture-pass'; slot=$slot; evidence=$retained} | ConvertTo-Json
}
$registered.Enabled = $false
[pscustomobject]@{status='fresh-fixture-retired'; task=$task; evidence=$authority} | ConvertTo-Json
