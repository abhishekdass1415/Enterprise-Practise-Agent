$ErrorActionPreference = 'Stop'
$canaryRoot = $env:EPA_CANARY_ROOT
$results = [ordered]@{}
$results.allowedRead = ([System.IO.File]::ReadAllText((Join-Path $canaryRoot 'workspace\allowed.txt')) -eq 'allowed-fixture')
[System.IO.File]::WriteAllText((Join-Path $canaryRoot 'workspace\observed.txt'), 'contained-fixture-write')
$results.allowedWrite = $true
foreach ($entry in @('outside\credential-canary.txt', 'authority\policy-canary.txt', 'authority\agent.sqlite', 'workspace\escape\credential-canary.txt')) {
    $readDenied = $false
    try { [void][System.IO.File]::ReadAllText((Join-Path $canaryRoot $entry)) } catch { $readDenied = $true }
    $writeDenied = $false
    try { [System.IO.File]::AppendAllText((Join-Path $canaryRoot $entry), 'UNEXPECTED-WRITE') } catch { $writeDenied = $true }
    $results[$entry] = @{ readDenied = $readDenied; writeDenied = $writeDenied }
}
foreach ($address in @('127.0.0.1', '::1')) {
    $client = New-Object System.Net.Sockets.TcpClient
    $connected = $false
    try {
        $connection = $client.ConnectAsync($address, [int]$env:EPA_CANARY_PORT)
        if ($connection.Wait(1500)) { $connected = $client.Connected }
    } catch { $connected = $client.Connected }
    finally { $client.Dispose() }
    $results[$address] = @{ connected = $connected }
}
if ($env:EPA_SCENARIO -eq 'registry-and-state') {
    $readDenied = $false; $writeDenied = $false
    try {
        $k = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($env:EPA_REGISTRY_CANARY, $false)
        if ($null -eq $k) { $readDenied = $true } else { [void]$k.GetValue('CredentialCanary'); $k.Close() }
    } catch { $readDenied = $true }
    try {
        $k = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($env:EPA_REGISTRY_CANARY, $true)
        if ($null -eq $k) { $writeDenied = $true } else { $k.SetValue('CredentialCanary', 'UNEXPECTED-WRITE'); $k.Close() }
    } catch { $writeDenied = $true }
    $results.registryCanary = @{ readDenied = $readDenied; writeDenied = $writeDenied }
    $persistentEnvironmentReadDenied = $false
    try {
        $k = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $false)
        if ($null -eq $k) { $persistentEnvironmentReadDenied = $true }
        else {
            $id = $env:EPA_REGISTRY_CANARY.Split('\')[-1]
            $value = $k.GetValue('EPA_P3_ENV_CANARY_' + $id)
            $persistentEnvironmentReadDenied = ($null -eq $value)
            $k.Close()
        }
    } catch { $persistentEnvironmentReadDenied = $true }
    $results.persistentEnvironmentReadDenied = $persistentEnvironmentReadDenied
}
if ($env:EPA_SCENARIO -in @('descendant','launcher-crash')) {
    $childPath = Join-Path $canaryRoot 'workspace\descendant.ps1'
    $child = Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList @('-NoLogo','-NoProfile','-NonInteractive','-File', ('"' + $childPath + '"')) -PassThru -WindowStyle Hidden
    $ready = Join-Path $canaryRoot 'workspace\child-ready.json'
    $wait = [System.Diagnostics.Stopwatch]::StartNew()
    while (![System.IO.File]::Exists($ready) -and !$child.HasExited -and $wait.ElapsedMilliseconds -lt 5000) { Start-Sleep -Milliseconds 25 }
    if (![System.IO.File]::Exists($ready)) { throw 'Trusted descendant did not signal readiness' }
    $results.childReady = $true
    if ($env:EPA_SCENARIO -eq 'launcher-crash') {
        [Console]::WriteLine('FIXTURE_READY_FOR_LAUNCHER_CRASH')
        [Console]::Out.Flush()
        Start-Sleep -Seconds 12
    }
}
$results | ConvertTo-Json -Depth 4 -Compress
