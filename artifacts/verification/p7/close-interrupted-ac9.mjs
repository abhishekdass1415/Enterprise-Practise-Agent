// One-trial reporting recovery. Does not modify frozen measurement rules or workspace.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {ready,root,trialDirectory,json,hash,publish,workspacePreserved} from './solo-records.mjs';
const id='ac9f346a8a774d7bb37dc3c5f10e6c7c';
const {registration:r,protocol:p}=ready(),directory=trialDirectory(id),start=json(path.join(directory,'start.json'));
assert.equal(start.id,id);assert.equal(start.condition,'manual');assert.equal(start.protocolSha256,r.protocolSha256);
assert.equal(start.workspace,path.join(directory,'workspace'));assert.equal(fs.existsSync(path.join(directory,'finish.json')),false,'Already closed; do not replay');
const interruptionFile=path.join(directory,'interruption.json'),interruption=json(interruptionFile);
assert.equal(interruption.origin,'operator-command');assert.equal(interruption.reason,'Session interruption and unexpected Python cache file');
const files={};function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);assert.equal(entry.isSymbolicLink(),false);if(entry.isDirectory())walk(file);else{assert.ok(entry.isFile());files[path.relative(start.workspace,file)]=hash(file);}}}walk(start.workspace);
let workspaceError=null;try{workspacePreserved(directory,start,p);}catch(e){workspaceError=String(e.message).slice(0,2000);}assert.ok(workspaceError,'Expected deviation absent; inspect before recovery');
const expected=json(path.join(directory,'workspace-baseline.json'));const added=Object.keys(files).filter(n=>!(n in expected));assert.deepEqual(added,['backend\\services\\__pycache__\\dataset_service.cpython-312.pyc']);
const target=path.join(start.workspace,p.target);assert.ok(fs.existsSync(target));
const finish={id,origin:'operator-requested-recovery',outcome:'blocked',finishedAt:new Date().toISOString(),humanReworkSeconds:null,humanReviewNotes:'Owner requested blocked stop with unknown rework: interrupted session and extra Python cache file. Normal stop failed its preservation precondition.',protocolSha256:r.protocolSha256,sourceSha256:hash(target),interrupted:true,unassistedAndUninterrupted:false,measurementEligible:false,recoveryScriptSha256:hash(import.meta.filename),interruptionSha256:hash(interruptionFile),workspaceObservation:{files,added,validationError:workspaceError},limitations:['Recovery closure time is not task completion time','No verification pass or clean baseline claimed; source and cache retained']};finish.durationSeconds=(Date.parse(finish.finishedAt)-Date.parse(start.startedAt))/1000;assert.ok(finish.durationSeconds>0);
if(process.argv[2]==='--close-blocked'&&process.argv.length===3){publish(path.join(directory,'finish.json'),finish);console.log(JSON.stringify({status:'interrupted-trial-closed',id,outcome:finish.outcome,measurementEligible:false,workspaceChanged:false,evidence:path.join(directory,'finish.json')}));}
else{assert.equal(process.argv.length,2);console.log(JSON.stringify({status:'recovery-preview',id,added,filesObserved:Object.keys(files).length,measurementEligible:false,willWriteOnly:path.join(directory,'finish.json')}));}
