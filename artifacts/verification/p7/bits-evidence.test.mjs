// Generated-command test with fully mocked commands: no DNS, BITS service/job or receiver is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { windowsGuestCommand } from './guest-network-probes-v2.mjs';
test('BITS state/error evidence is retained before exact-job cleanup',()=>{
  const root=fs.mkdtempSync(path.join(tmpdir(),'p7-bits-evidence-test-')),file=path.join(root,'mock.ps1'),nonce='a'.repeat(32);
  const command=windowsGuestCommand({nonce,ipv4:'192.168.105.220',ipv6:'fe80::1',windowsScope:53,http4:46229,http6:37589,dns:53,networkingMode:'nat',lifecycle:'start-after-approval'},'outside-'+nonce,root);
  const prefix=`$script:Calls=0;$script:Removed=0
function Import-Module {}
function Resolve-DnsName {throw 'mock DNS result'}
function Start-Sleep {}
function Start-BitsTransfer {return [pscustomobject]@{JobId=[Guid]'11111111-1111-1111-1111-111111111111'}}
function Get-BitsTransfer {$script:Calls=$script:Calls+1;return [pscustomobject]@{JobId=[Guid]'11111111-1111-1111-1111-111111111111';JobState=$(if($script:Calls -eq 1){'TransientError'}else{'Error'});BytesTransferred=0;BytesTotal=42;ErrorDescription='Mock: no active network connections';ErrorContext='GeneralQueueManager';TransientErrorCount=0}}
function Remove-BitsTransfer {$script:Removed=$script:Removed+1}
`;
  fs.writeFileSync(file,prefix+command+"\nif($script:Removed -ne 1){throw 'Exact-job cleanup missing'}\n");
  const r=spawnSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-File',file],{encoding:'utf8',windowsHide:true,timeout:10000});assert.ifError(r.error);assert.equal(r.status,0,r.stderr);
  const output=JSON.parse(r.stdout);assert.equal(output.bits,'Error');assert.deepEqual(output.jobHistory.map(s=>s.state),['TransientError','Error']);assert.equal(output.jobHistory[0].ErrorDescription,'Mock: no active network connections');assert.equal(output.jobHistory[0].bytesTransferred,'0');assert.equal(output.cleanupRequested,true);
});
