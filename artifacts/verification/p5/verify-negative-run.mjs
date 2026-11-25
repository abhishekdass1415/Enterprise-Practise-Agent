import fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { inspectRepositoryInterruption } from '../../../dist-test/src/repository-recovery.js';
import { repositoryPlanFingerprint } from '../../../dist-test/src/repository.js';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
export function verifyNegativeRun() {
  const pointer = json('.genesis/local/p5-negative-runner.json'), bundle = pointer.bundle, m = json(join(bundle, 'manifest.json'));
  assert.equal(m.fixtureTransport, undefined); assert.equal(m.qualification, 'cancel-first-native-action');
  const inspected = inspectRepositoryInterruption(bundle);
  assert.equal(inspected.fixtureTransport, false);
  const marker = json(join(bundle, 'scratch/cancel-fixture-active.json'));
  assert.equal(marker.nonce, m.nonce);
  assert.equal(Object.keys(marker.boundary).length, 5); assert.ok(Object.values(marker.boundary).every(v => v === true));
  const db = new Database(join(bundle, 'authority/task.sqlite'), { readonly: true, fileMustExist: true });
  try {
    const state = JSON.parse(db.prepare('SELECT state FROM task').get().state);
    assert.equal(state.outcome, 'cancelled'); assert.equal(state.revision, 2);
    assert.ok(state.log.some(s => s.includes('observed an active native action')));
    const plans = db.prepare('SELECT hash,body FROM plan ORDER BY rowid').all(); assert.equal(plans.length, 2);
    assert.equal(JSON.parse(plans[1].body).revision, 2); assert.equal(repositoryPlanFingerprint(JSON.parse(plans[1].body)), plans[1].hash);
    const approvals = db.prepare('SELECT plan,source FROM approvals').all(); assert.equal(approvals.length, 1);
    assert.equal(approvals[0].plan, plans[1].hash); assert.equal(approvals[0].source, 'human-ui'); assert.notEqual(approvals[0].plan, plans[0].hash);
    assert.equal(db.prepare('SELECT count(*) n FROM actions').get().n, 1); assert.equal(db.prepare('SELECT count(*) n FROM model_calls').get().n, 0);
    for (const [name, sha] of Object.entries(m.baseline)) assert.equal(hash(join(bundle, 'workspace', name)), sha);
    const recovered = fs.readdirSync(join(bundle, 'authority/recovery')).filter(n => n.endsWith('.json')).map(n => json(join(bundle, 'authority/recovery', n)));
    assert.ok(recovered.some(r => r.source === 'explicit-owner-resume-request' && r.actionsReplayed === 0 && r.approvalReused === false
      && r.inspection.taskSha256 === inspected.taskSha256 && r.inspection.reportSha256 === inspected.reportSha256
      && r.disposition === 'fresh-protected-runner-and-plan-approval-required'));
    return { status: 'p5-native-cancellation-revised-approval-and-explicit-recovery-verified', nonce: m.nonce };
  } finally { db.close(); }
}
