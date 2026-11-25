import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { verifyPublicTask } from './verify-public-task.mjs';
import { evaluateStored } from './pilot-records.mjs';
try{
  const pointer=JSON.parse(fs.readFileSync('.genesis/local/p7-checker-v3-runner.json','utf8')),native=verifyPublicTask(pointer.bundle),measurements=evaluateStored();
  const sourceSha256=createHash('sha256').update(fs.readFileSync('src/pilot-task.ts')).digest('hex');
  console.log(JSON.stringify({status:measurements.status==='blocked'?'p7-pilot-blocked':'p7-evidence-ready-for-human-review',sourceSha256,native,measurements,readinessApproved:false}));
  if(measurements.status==='blocked')process.exitCode=2;
}catch(e){console.error(JSON.stringify({status:'p7-pilot-blocked',reason:String(e.message).slice(0,400),readinessApproved:false}));process.exitCode=2;}
