// Enforce current attributable controlled-guest proof; never turn missing endpoints into a pass.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const result=spawnSync(process.execPath,[resolve('artifacts/verification/p3/verify-selected-backend.mjs')],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1048576});
let report;
try{report=JSON.parse(result.stdout);}catch{}
const qualified=!result.error&&result.status===0&&report?.status==='selected-backend-proof-pass'&&report?.guestNetworkQualified===true;
console.log(JSON.stringify({status:qualified?'controlled-development-network-qualified':'blocked',phase:'P3',
  remaining:qualified?[]:['Current implementation-bound native Windows-to-WSL2 guest network proof required'],
  scope:'Controlled WSL2 NAT peer: IPv4, IPv6 link-local, UDP/TCP DNS, native Windows DNS API and BITS. No enterprise fleet or physical external-network coverage inferred.',
  independentReview:'pending; separate human approval required'},null,2));
if(!qualified){if(result.stderr)console.error(result.stderr.slice(-4000));process.exitCode=2;}
