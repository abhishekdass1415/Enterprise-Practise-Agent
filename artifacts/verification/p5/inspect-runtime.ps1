$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
. (Join-Path $PSScriptRoot 'tcp-table-reader.ps1')
$record=Get-Content (Join-Path $repo '.genesis/local/p4/runtime-process.json') -Raw|ConvertFrom-Json
$artifact=Get-Content (Join-Path $repo 'artifacts/verification/p4/runtime-artifact.json') -Raw|ConvertFrom-Json
$model=Get-Content (Join-Path $repo 'artifacts/verification/p4/approved-configuration.json') -Raw|ConvertFrom-Json
function Assert-RuntimeIdentity {
  $observed=Get-Process -Id $record.pid
  if($observed.Path -ne $record.executable -or $observed.StartTime.ToUniversalTime().ToString('o') -ne $record.startedAt -or (Get-FileHash $observed.Path).Hash.ToLowerInvariant() -ne $artifact.executableSha256){throw 'Runtime identity changed'}
}
Assert-RuntimeIdentity
$log=Get-Content (Join-Path $repo '.genesis/local/p4/runtime.stderr.log') -Raw
if($record.noCloud -ne $true -or $log -notmatch 'Ollama cloud disabled: true'){throw 'Cloud-disable confirmation unavailable'}
if($model.endpoint -ne 'http://127.0.0.1:11434'){throw 'Approved model endpoint differs'}
$version=Invoke-RestMethod http://127.0.0.1:11434/api/version -TimeoutSec 5
if($version.version -ne $artifact.version -or $version.version -ne $model.runtimeVersion){throw 'Runtime version differs'}
$tags=Invoke-RestMethod http://127.0.0.1:11434/api/tags -TimeoutSec 5
$matching=@($tags.models|Where-Object name -eq $model.model)
if($matching.Count -ne 1 -or $matching[0].digest -ne $model.digest){throw 'Approved model digest unavailable'}
$controls=@();$samples=@();$canaryProof=@()
try {
  foreach($family in @(2,23)) {
    $address=if($family -eq 2){[Net.IPAddress]::Loopback}else{[Net.IPAddress]::IPv6Loopback}
    $listener=[Net.Sockets.TcpListener]::new($address,0)
    $control=@{family=$family;address=$address.ToString();listener=$listener;client=$null;accepted=$null;port=0};$controls+=,$control
    if($family -eq 23){$listener.Server.DualMode=$false}
    $listener.Start();$control.port=$listener.LocalEndpoint.Port
    $control.client=[Net.Sockets.TcpClient]::new($listener.Server.AddressFamily);$control.client.Connect($address,$control.port)
    $control.accepted=$listener.AcceptTcpClient();$control.accepted.GetStream().ReadTimeout=1000
    $control.client.GetStream().WriteByte(83)
    if($control.accepted.GetStream().ReadByte() -ne 83){throw 'Canary connection did not transfer the expected byte'}
  }
  foreach($sample in 1..2) {
    $rows=@();foreach($family in @(2,23)){foreach($class in @(3,4,5)){$rows+=@([P5TcpTableReader]::Read($family,$class))}}
    foreach($control in $controls) {
      $own=@($rows|Where-Object {$_.Owner -eq $PID -and $_.Family -eq $control.family -and ($_.LocalPort -eq $control.port -or $_.RemotePort -eq $control.port)})
      $listen=@($own|Where-Object TableClass -eq 3);$connected=@($own|Where-Object TableClass -eq 4);$all=@($own|Where-Object TableClass -eq 5)
      if($listen.Count -ne 1 -or $listen[0].LocalAddress -ne $control.address -or $listen[0].LocalPort -ne $control.port -or $connected.Count -ne 2 -or $all.Count -ne 3){throw 'Native table-class canary classification failed'}
      foreach($connection in $connected){if($connection.LocalAddress -ne $control.address -or $connection.RemoteAddress -ne $control.address -or $connection.RemotePort -eq 0){throw 'Canary connection endpoints differ'}}
      $classified=@(@($listen)+@($connected)|ForEach-Object {Get-P5TcpEndpointKey $_}|Sort-Object)
      $allKeys=@($all|ForEach-Object {Get-P5TcpEndpointKey $_}|Sort-Object)
      if(($classified -join "`n") -cne ($allKeys -join "`n")){throw 'Canary table coverage differs'}
      $canaryProof+=@{sample=$sample;family=$control.family;listenerCount=$listen.Count;connectionCount=$connected.Count;allCount=$all.Count;rawListenerState=$listen[0].State;transferredByte=$true}
    }
    $validated=Assert-P5RuntimeTcpTables $rows $record.pid
    $samples+=@{sample=$sample;runtime=$validated}
    if($sample -eq 1){Start-Sleep -Milliseconds 250}
  }
  Assert-RuntimeIdentity
} finally {
  foreach($control in $controls){if($control.accepted){$control.accepted.Dispose()};if($control.client){$control.client.Dispose()};$control.listener.Stop()}
}
foreach($control in $controls){if(@([P5TcpTableReader]::Read($control.family,3)|Where-Object {$_.Owner -eq $PID -and $_.LocalPort -eq $control.port}).Count){throw 'Canary listener cleanup not observed'}}
$proof=[ordered]@{status='p5-local-runtime-inspected';observedAt=[DateTime]::UtcNow.ToString('o');provider='GetExtendedTcpTable explicit listener/connections/all classes with IPv4+IPv6 live controls';processId=$record.pid;startedAt=$record.startedAt;executableSha256=$artifact.executableSha256;version=$version.version;model=$model.model;modelDigest=$model.digest;listener='127.0.0.1:11434';cloudDisabledLogConfirmed=$true;canaryCleanupObserved=$true;canaries=$canaryProof;samples=$samples;sourceSha256=(Get-FileHash $MyInvocation.MyCommand.Path).Hash.ToLowerInvariant();readerSha256=(Get-FileHash (Join-Path $PSScriptRoot 'tcp-table-reader.ps1')).Hash.ToLowerInvariant();limitations='Explicit P5 observer for this development baseline: raw state fields are unreliable and retained as evidence. Table-class selection must pass live IPv4/IPv6 controls; all endpoints must be classified and loopback-only. Point-in-time observation, not continuous network isolation or fleet qualification.'}
$proof|ConvertTo-Json -Depth 9|Set-Content -Encoding UTF8 (Join-Path $repo '.genesis/local/p5-runtime-inspection.json')
$proof|ConvertTo-Json -Depth 9
