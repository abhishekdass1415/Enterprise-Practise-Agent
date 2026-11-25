import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash}from'node:crypto';
export function snapshotWorkspace(workspace){
 const files={};function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name),n=path.relative(workspace,f),s=fs.lstatSync(f);if(s.isSymbolicLink())files[n]={kind:'link',target:fs.readlinkSync(f)};else if(s.isDirectory())walk(f);else if(s.isFile())files[n]={kind:'file',sha256:createHash('sha256').update(fs.readFileSync(f)).digest('hex')};else files[n]={kind:'special'};}}walk(workspace);return files;
}
// Observation failures block verification but must not block nonverified reporting.
export function observeFinish(outcome,probes){
 assert.ok(['verified','unverified','blocked','failed','cancelled'].includes(outcome));const errors={},observed={};
 for(const[name,probe]of Object.entries(probes)){try{observed[name]=probe();}catch(e){errors[name]=String(e.message).slice(0,1000);}}
 if(outcome==='verified')assert.deepEqual(errors,{},'Verification requires every integrity/environment observation');
 return {observed,errors,ineligible:outcome!=='verified'||Object.keys(errors).length>0};
}
