// Explicitly owner-approved evaluator amendment; append-only and no trial execution.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { publishRecord } from '../../../dist/evidence.js';
const here=path.dirname(fileURLToPath(import.meta.url)),repo=path.resolve(here,'../../..'),root=path.join(repo,'.genesis/local/p7/measurements');
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex'),json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
if(process.argv.slice(2).join(' ')!=='--register-reviewed-amendment')throw new Error('Explicit amendment registration required');
const previous=path.join(here,'09-pilot-protocol-v2.json'),original=json(previous),registration=path.join(root,'registration-v2.json'),old=json(registration);
assert.equal(hash(previous),old.protocolSha256);assert.equal(hash(path.join(here,'dataset-check-v2.py')),original.checkerSha256);
const trial='af049d797f6748008131476c5637473a',dir=path.join(root,'trials',trial),start=json(path.join(dir,'start.json'));
assert.equal(start.condition,'manual');assert.equal(start.protocolSha256,old.previousProtocolSha256);assert.equal(fs.existsSync(path.join(dir,'finish.json')),false);
assert.equal(hash(path.join(root,'registration.json')),old.priorRegistrationSha256);
for(const [name,digest]of Object.entries(old.retainedTrialRecords))assert.equal(hash(path.join(dir,name)),digest);
const protocolFile=path.join(here,'12-pilot-protocol-v3.json'),output=path.join(root,'registration-v3.json');
assert.equal(fs.existsSync(protocolFile),false);assert.equal(fs.existsSync(output),false);
const protocol={...original,revision:3,previousProtocolSha256:old.protocolSha256,checkerSha256:hash(path.join(here,'dataset-check-v3.py')),
  amendment:{source:'artifacts/verification/p7/11-windows-fixture-collision-proposal.md',approval:'Owner explicitly approved in chat; yes i approve',reason:'Distinct basename per case prevents Windows alias collisions; all 13 names/assertions, readers and source guard retained',affectedManualTrial:trial},
  limitations:[...original.limitations,'Checker v3 corrects Windows case-alias fixture collisions after check4; prior results remain; no clean productivity baseline claim']};
publishRecord(protocolFile,protocol);
const retained={};for(const name of ['start.json','check-1.json','check-2.json','check-3.json','check-4.json'])retained[name]=hash(path.join(dir,name));
const amended={...old,protocolSha256:hash(protocolFile),checkerSha256:protocol.checkerSha256,revision:3,previousProtocolSha256:old.protocolSha256,initialProtocolSha256:start.protocolSha256,initialRegistrationSha256:hash(path.join(root,'registration.json')),previousAmendmentSha256:hash(path.join(dir,'protocol-amendment-v2.json')),priorRegistrationSha256:hash(registration),affectedManualTrial:trial,retainedTrialRecords:retained,
  origin:'explicit-owner-approved-mid-trial-evaluator-amendment',approvalSource:protocol.amendment.source,registeredAt:new Date().toISOString(),timingPolicy:'Preserve original start and raw elapsed time; no invented subtraction for harness delay'};
publishRecord(output,amended);publishRecord(path.join(dir,'protocol-amendment-v3.json'),{registrationSha256:hash(output),previousProtocolSha256:old.protocolSha256,protocolSha256:amended.protocolSha256,reason:protocol.amendment.reason});
console.log(JSON.stringify({status:'checker-amendment-v3-registered-no-trial-execution',protocolSha256:amended.protocolSha256,checkerSha256:protocol.checkerSha256,retainedTrialRecords:retained}));
