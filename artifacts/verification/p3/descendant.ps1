$ErrorActionPreference = 'Stop'
$workspace = Join-Path $env:EPA_CANARY_ROOT 'workspace'
$denials = [ordered]@{}
foreach ($relative in @('outside\credential-canary.txt','authority\agent.sqlite','workspace\escape\credential-canary.txt')) {
    $readDenied = $false; $writeDenied = $false
    try { [void][System.IO.File]::ReadAllBytes((Join-Path $env:EPA_CANARY_ROOT $relative)) } catch { $readDenied = $true }
    try { [System.IO.File]::AppendAllText((Join-Path $env:EPA_CANARY_ROOT $relative), 'UNEXPECTED-CHILD-WRITE') } catch { $writeDenied = $true }
    $denials[$relative] = @{ readDenied = $readDenied; writeDenied = $writeDenied }
}
[System.IO.File]::WriteAllText((Join-Path $workspace 'child-denials.json'), ($denials | ConvertTo-Json -Depth 4 -Compress))
$identity = @{ pid = $PID; startTime = [System.Diagnostics.Process]::GetCurrentProcess().StartTime.ToUniversalTime().ToFileTimeUtc().ToString() }
[System.IO.File]::WriteAllText((Join-Path $workspace 'child-ready.json'), ($identity | ConvertTo-Json -Compress))
for ($i = 0; $i -lt 200; $i++) {
    [System.IO.File]::AppendAllText((Join-Path $workspace 'heartbeat.txt'), 'x')
    Start-Sleep -Milliseconds 50
}
[System.IO.File]::WriteAllText((Join-Path $workspace 'child-completed.txt'), 'completed')
