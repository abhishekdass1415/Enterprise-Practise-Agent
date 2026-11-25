$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
. (Join-Path $PSScriptRoot 'tcp-table-reader.ps1')
$record=Get-Content (Join-Path $repo '.genesis/local/p4/runtime-process.json') -Raw|ConvertFrom-Json
$process=Get-Process -Id $record.pid
if($process.Path -ne $record.executable -or $process.StartTime.ToUniversalTime().ToString('o') -ne $record.startedAt -or (Get-FileHash $process.Path).Hash.ToLowerInvariant() -ne $record.executableSha256){throw 'Runtime identity differs'}
$listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
$client=$null;$accepted=$null
try {
  $listener.Start();$canaryPort=$listener.LocalEndpoint.Port
  $client=[Net.Sockets.TcpClient]::new([Net.Sockets.AddressFamily]::InterNetwork);$client.Connect([Net.IPAddress]::Loopback,$canaryPort)
  $accepted=$listener.AcceptTcpClient()
  $samples=@()
  foreach($sample in 1..2){
    $runtime=@();$canary=@()
    foreach($family in @(2,23)){foreach($class in @(3,4,5)){
      $rows=[P5TcpTableReader]::Read($family,$class)
      $runtime+=@($rows|Where-Object Owner -eq $record.pid)
      $canary+=@($rows|Where-Object {$_.Owner -eq $PID -and ($_.LocalPort -eq $canaryPort -or $_.RemotePort -eq $canaryPort)})
    }}
    $samples+=@{sample=$sample;runtime=$runtime;canary=$canary}
    if($sample -eq 1){Start-Sleep -Milliseconds 250}
  }
  $cim=@(Get-NetTCPConnection -LocalPort 11434 -ErrorAction SilentlyContinue|ForEach-Object {@{owner=$_.OwningProcess;rawState=$_.CimInstanceProperties['State'].Value;localAddress=$_.LocalAddress;localPort=$_.LocalPort}})
  $proof=@{status='tcp-table-diagnostic';qualification=$false;observedAt=[DateTime]::UtcNow.ToString('o');runtimePid=$record.pid;canaryPid=$PID;canaryPort=$canaryPort;samples=$samples;cim=$cim;tableClasses=@{listener=3;connections=4;all=5};limitations='Temporary loopback-only canary; no firewall/OS/runtime settings changed. Observer diagnostic, not qualification.'}
  $proof|ConvertTo-Json -Depth 9|Set-Content -Encoding UTF8 (Join-Path $repo '.genesis/local/p5-runtime-listener-diagnostic.json')
  $proof|ConvertTo-Json -Depth 9
} finally {if($accepted){$accepted.Dispose()};if($client){$client.Dispose()};$listener.Stop()}
