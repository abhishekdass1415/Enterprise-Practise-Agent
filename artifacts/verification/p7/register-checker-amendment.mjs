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
const previous=path.join(here,'05-pilot-protocol.json'),original=json(previous),registration=path.join(root,'registration.json'),old=json(registration);
assert.equal(hash(previous),old.protocolSha256);assert.equal(hash(path.join(here,'dataset-check.py')),original.checkerSha256);
const trial='af049d797f6748008131476c5637473a',dir=path.join(root,'trials',trial),start=json(path.join(dir,'start.json'));
assert.equal(start.condition,'manual');assert.equal(start.protocolSha256,old.protocolSha256);assert.equal(fs.existsSync(path.join(dir,'finish.json')),false);
const protocolFile=path.join(here,'09-pilot-protocol-v2.json'),output=path.join(root,'registration-v2.json');
assert.equal(fs.existsSync(protocolFile),false);assert.equal(fs.existsSync(output),false);
const protocol={...original,revision:2,previousProtocolSha256:old.protocolSha256,checkerSha256:hash(path.join(here,'dataset-check-v2.py')),
  amendment:{source:'artifacts/verification/p7/08-manual-source-guard-amendment-proposal.md',approval:'Owner explicitly approved in chat; yes do it',reason:'Accept exact lower().endswith predicates without changing reader paths, unrelated AST or 13 functional cases',affectedManualTrial:trial},
  limitations:[...original.limitations,'Checker amended during manual trial after evaluator rejected reasonable syntax; setup/evaluator delay remains in raw elapsed time; no clean productivity baseline claim']};
publishRecord(protocolFile,protocol);
const retained={};for(const name of ['start.json','check-1.json','check-2.json','check-3.json'])retained[name]=hash(path.join(dir,name));
const amended={...old,protocolSha256:hash(protocolFile),checkerSha256:protocol.checkerSha256,revision:2,previousProtocolSha256:old.protocolSha256,priorRegistrationSha256:hash(registration),affectedManualTrial:trial,retainedTrialRecords:retained,
  origin:'explicit-owner-approved-mid-trial-evaluator-amendment',approvalSource:protocol.amendment.source,registeredAt:new Date().toISOString(),timingPolicy:'Preserve original start and raw elapsed time; no invented subtraction for harness delay'};
publishRecord(output,amended);publishRecord(path.join(dir,'protocol-amendment-v2.json'),{registrationSha256:hash(output),previousProtocolSha256:old.protocolSha256,protocolSha256:amended.protocolSha256,reason:protocol.amendment.reason});
console.log(JSON.stringify({status:'checker-amendment-v2-registered-no-trial-execution',protocolSha256:amended.protocolSha256,checkerSha256:protocol.checkerSha256,retainedTrialRecords:retained}));
