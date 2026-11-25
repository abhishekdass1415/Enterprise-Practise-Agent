// Read-only inspection of the consumed second P6 attempt. No replay or mutation of its bundle.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
const bundle = 'C:\\ProgramData\\EnterpriseAgentP6-5c9c3a6185ae4cceaf8a1a7106519eed';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const m = json(path.join(bundle, 'manifest.json')), ready = json(path.join(bundle, 'reports/ready.json')), stopped = json(path.join(bundle, 'reports/stopped.json'));
assert.equal(ready.nonce, m.nonce); assert.equal(stopped.nonce, m.nonce); assert.equal(ready.workerSid, m.workerSid); assert.equal(stopped.workerSid, m.workerSid);
const task = new Database(path.join(bundle, 'authority/task.sqlite'), { readonly: true, fileMustExist: true });
let actions, modelCalls, final;
try { actions = task.prepare('SELECT count(*) AS n FROM actions').get().n; modelCalls = task.prepare('SELECT count(*) AS n FROM model_calls').get().n; final = JSON.parse(task.prepare("SELECT body FROM events WHERE kind='final'").get().body); } finally { task.close(); }
const db = new Database(path.join(bundle, 'authority/ownership.sqlite'), { readonly: true, fileMustExist: true });
let owners, history; try { owners = db.prepare('SELECT count(*) AS n FROM owners').get().n; history = db.prepare('SELECT count(*) AS n FROM ownership_history').get().n; } finally { db.close(); }
assert.equal(hash(final.evidence.path), final.evidence.sha256);
const evidence = json(final.evidence.path); assert.equal(evidence.cleanup, true); assert.equal(evidence.sequence, 0); assert.match(evidence.failure, /Unexpected end of JSON input/);
const changedBaseline = Object.entries(m.baseline).filter(([name, expected]) => hash(path.join(bundle, 'workspace', name)) !== expected).map(([name]) => name);
const changedStagedCode = Object.entries(m.files).filter(([name, expected]) => hash(path.join(bundle, name)) !== expected).map(([name]) => name);
const result = { status: 'json-ready-race-inspected-no-replay', bundle, observedAt: new Date().toISOString(), actions, modelCalls, owners, history, ready, stopped, changedBaseline, changedStagedCode, evidence: final.evidence,
  requests: fs.readdirSync(path.join(bundle, 'requests')), scratch: fs.readdirSync(path.join(bundle, 'scratch')),
  diagnosis: 'Ready exists and is valid after the run, but coordinator failed before dispatch. The changing ready file was directly created/written while the coordinator parsed immediately upon existence. Visible-empty JSON publication is a reproduced race; immutable authority JSON is unchanged. Original parse stack was not retained.' };
assert.equal(actions, 0); assert.equal(modelCalls, 0); assert.equal(owners, 0); assert.equal(history, 1); assert.equal(stopped.sequence, 0); assert.deepEqual(changedBaseline, []); assert.deepEqual(changedStagedCode, []); assert.deepEqual(result.requests, []); assert.deepEqual(result.scratch, []);
fs.writeFileSync('.genesis/local/p6-json-failure-inspection.json', JSON.stringify(result, null, 2), { flag: 'wx' });
console.log(JSON.stringify({ status: result.status, actions, modelCalls, owners, history, stoppedSequence: stopped.sequence, changedBaseline, changedStagedCode }));
