// Keep the discovered VM address stable while waiting for operator approval; no listener/root/config change.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { publishRecord } from '../../../dist/evidence.js';
const r=JSON.parse(fs.readFileSync('.genesis/local/p7-os-requalification-runner.json','utf8'));
assert.equal(r.nonce,'026b110d638c4bf39b30fe8ae48275d4');assert.equal(fs.existsSync('.genesis/local/p7/wsl-address-hold-intent.json'),false);
publishRecord('.genesis/local/p7/wsl-address-hold-intent.json',{nonce:r.nonce,at:new Date().toISOString(),purpose:'Non-root idle VM hold only; no network listener',maximumSeconds:3600});
const marker='/mnt/c/ProgramData/EnterpriseAgentP7Check-'+r.nonce+'/control/wsl-hold-stop';
const code=`i=0; while [ "$i" -lt 3600 ] && [ ! -e '${marker}' ]; do /bin/sleep 1; i=$((i+1)); done`;
const child=spawn('wsl.exe',['-d','Ubuntu','--exec','/bin/sh','-c',code],{stdio:'ignore',windowsHide:true});
await new Promise((resolve,reject)=>{child.once('spawn',resolve);child.once('error',reject);});
publishRecord('.genesis/local/p7/wsl-address-hold.json',{nonce:r.nonce,hostPid:child.pid,at:new Date().toISOString(),maximumSeconds:3600,stopMarker:marker,root:false,networkListener:false});child.unref();
console.log(JSON.stringify({status:'bounded-nonroot-wsl-hold-started',hostPid:child.pid,maximumSeconds:3600,networkListener:false}));
