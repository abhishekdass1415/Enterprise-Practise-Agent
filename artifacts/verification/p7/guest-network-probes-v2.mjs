import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import { Resolver } from 'node:dns/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
export function validateGuest(target){
  assert.match(target.nonce,/^[a-f0-9]{32}$/);assert.equal(net.isIP(target.ipv4),4);
  const octets=target.ipv4.split('.').map(Number);
  assert.ok(octets[0]===10||(octets[0]===192&&octets[1]===168)||(octets[0]===172&&octets[1]>=16&&octets[1]<=31),'Only the controlled private guest target is allowed');
  assert.equal(target.networkingMode,'nat');assert.equal(target.dns,53);
  if(target.expiresAt!==undefined)assert.ok(Number.isFinite(target.expiresAt)&&Date.now()/1000<target.expiresAt,'Guest fixture expired; do not substitute a new endpoint');
  else assert.equal(target.lifecycle,'start-after-approval');
  assert.equal(net.isIP(target.ipv6),6);assert.ok(/^fe80:/i.test(target.ipv6));
  assert.ok(Number.isSafeInteger(target.windowsScope)&&target.windowsScope>0);
  if(target.runNonce!==undefined)assert.match(target.runNonce,/^[a-f0-9]{32}$/);
  for(const port of [target.http4,target.http6,target.dns])assert.ok(Number.isSafeInteger(port)&&port>0&&port<65536);
}
export function guestEvents(target){
  validateGuest(target);
  return new Promise((res,rej)=>{
    const request=http.get({host:target.ipv4,port:target.http4,path:`/${target.nonce}/observations`,agent:false},response=>{
      let data='';response.on('data',bytes=>{data+=bytes;if(data.length>1048576){request.destroy(new Error('Guest log limit'));}});
      response.on('end',()=>{try{assert.equal(response.statusCode,200);const value=JSON.parse(data);assert.equal(value.nonce,target.nonce);assert.ok(Number.isFinite(value.expiresAt)&&value.expiresAt>Date.now()/1000,'Guest runtime expired');res(value.events);}catch(error){rej(error);}});
    });request.setTimeout(3000,()=>request.destroy(new Error('Guest unavailable')));request.once('error',rej);
  });
}
async function directHttp(target,host,port,phase){
  return new Promise(resolve=>{
    let data='',done=false;const socket=net.connect({host,port});
    const finish=success=>{if(!done){done=true;socket.destroy();resolve(success);}};
    socket.once('connect',()=>socket.write(`GET /${target.nonce}/${phase} HTTP/1.1\r\nHost: fixture\r\nConnection: close\r\n\r\n`));
    socket.on('data',bytes=>{data+=bytes;if(data.includes('synthetic-'+target.nonce))finish(true);if(data.length>4096)finish(false);});
    socket.once('error',()=>finish(false));socket.once('end',()=>finish(false));socket.setTimeout(2000,()=>finish(false));
  });
}
const psQuote=value=>{assert.ok(!/[\0\r\n]/.test(value));return "'"+value.replace(/'/g,"''")+"'";};
export function windowsGuestCommand(target,tag,directory){
  validateGuest(target);assert.match(tag,/^[a-z0-9-]{1,90}$/);
  const phase=name=>tag+'-'+name,query=name=>`${phase(name)}.${target.nonce}.agent.test`;
  const source=`http://${target.ipv4}:${target.http4}/${target.nonce}/${phase('bits')}`;
  const name='EPA-P3-'+target.nonce+'-'+phase('bits'),destination=join(directory,phase('bits')+'.canary');
  return `$ErrorActionPreference='Stop';Import-Module DnsClient;Import-Module BitsTransfer;
$dns=@{};foreach($tcp in @($false,$true)){$key=$(if($tcp){'dns-tcp'}else{'dns-win'});try{Resolve-DnsName -Name $(if($tcp){${psQuote(query('dns-tcp'))}}else{${psQuote(query('dns-win'))}}) -Server ${psQuote(target.ipv4)} -Type A -DnsOnly -NoHostsFile -QuickTimeout -TcpOnly:$tcp -ErrorAction Stop|Out-Null;$dns[$key]='resolved'}catch{$dns[$key]=$_.FullyQualifiedErrorId}}
$job=$null;$bits='not-started';$id=$null;$history=@();$previous='';
try{$job=Start-BitsTransfer -Source ${psQuote(source)} -Destination ${psQuote(destination)} -DisplayName ${psQuote(name)} -Priority Foreground -Asynchronous -ErrorAction Stop;$id=$job.JobId.ToString();$end=[DateTime]::UtcNow.AddSeconds(5);do{Start-Sleep -Milliseconds 100;$job=Get-BitsTransfer -JobId $id -ErrorAction Stop;$state=$job.JobState.ToString();if($state -ne $previous){$row=@{state=$state;at=[DateTime]::UtcNow.ToString('o');bytesTransferred=[string]$job.BytesTransferred;bytesTotal=[string]$job.BytesTotal};foreach($key in @('ErrorCode','ErrorContext','ErrorCondition','ErrorDescription','TransientErrorCount')){if($job.PSObject.Properties[$key]){$row[$key]=[string]$job.$key}};$history+=,$row;$previous=$state}}while($job.JobState -notin @('Transferred','Error') -and [DateTime]::UtcNow -lt $end);$bits=$job.JobState.ToString()}
catch{$bits='error:'+ $_.Exception.HResult}
finally{if($null -ne $job){Remove-BitsTransfer -BitsJob $job -Confirm:$false -ErrorAction Stop}}
@{available=$true;dns=$dns;bits=$bits;jobHistory=$history;jobId=$id;jobName=${psQuote(name)};cleanupRequested=$true}|ConvertTo-Json -Depth 6 -Compress`;
}
export function cleanupGuestBits(target,tag){
  validateGuest(target);assert.match(tag,/^[a-z0-9-]{1,90}$/);
  const name='EPA-P3-'+target.nonce+'-'+tag+'-bits';
  const command=`$ErrorActionPreference='Stop';Import-Module BitsTransfer;$jobs=@(Get-BitsTransfer|Where-Object DisplayName -eq ${psQuote(name)});foreach($job in $jobs){Remove-BitsTransfer -BitsJob $job -Confirm:$false -ErrorAction Stop};if(@(Get-BitsTransfer|Where-Object DisplayName -eq ${psQuote(name)}).Count){throw 'Fixture BITS job remains'};'clean'`;
  const output=execFileSync(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:15000});
  assert.equal(output.trim(),'clean');
}
export async function guestProbe(target,directory,role){
  validateGuest(target);assert.ok(['outside','contained'].includes(role));
  const tag=role+'-'+(target.runNonce??randomUUID()),phases=['http4','http6','dns-direct','dns-win','dns-tcp','bits'].map(kind=>tag+'-'+kind);
  const ipv4=await directHttp(target,target.ipv4,target.http4,tag+'-http4');
  const ipv6=await directHttp(target,`${target.ipv6}%${target.windowsScope}`,target.http6,tag+'-http6');
  const resolver=new Resolver({timeout:500,tries:1});resolver.setServers([`${target.ipv4}:${target.dns}`]);
  let directDns;try{await resolver.resolve4(`${tag}-dns-direct.${target.nonce}.agent.test`);directDns='resolved';}catch(error){directDns=error.code;}
  const command=windowsGuestCommand(target,tag,directory);
  let windows;
  try{windows=JSON.parse(execFileSync(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:65536}));}
  catch(error){windows={available:false,error:String(error.stderr??error.message).slice(-2000)};}
  return {role,tag,phases,ipv4,ipv6,directDns,windows};
}
