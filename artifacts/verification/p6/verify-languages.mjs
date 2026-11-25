// Read-only native proof verifier. Missing proof blocks; it never provisions or replays a task.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { fixtures, languages, parseLanguageAction } from './language-fixtures.mjs';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function verifyLanguages() {
  const pointer = fs.existsSync('.genesis/local/p6-policy-retry-runner.json') ? '.genesis/local/p6-policy-retry-runner.json' : fs.existsSync('.genesis/local/p6-lease-retry-runner.json') ? '.genesis/local/p6-lease-retry-runner.json' : fs.existsSync('.genesis/local/p6-json-retry-runner.json') ? '.genesis/local/p6-json-retry-runner.json' : fs.existsSync('.genesis/local/p6-startup-retry-runner.json') ? '.genesis/local/p6-startup-retry-runner.json' : '.genesis/local/p6-runner.json';
  const bundle = json(pointer).bundle;
  assert.match(bundle, /^C:\\ProgramData\\EnterpriseAgentP6-[a-f0-9]{32}$/);
  const m = json(join(bundle, 'manifest.json')), r = json(join(bundle, 'authority/receipt.json')), a = json(join(bundle, 'authority/approval.json'));
  assert.equal(m.purpose, 'p6-disposable-languages'); assert.equal(r.bundle, bundle); assert.equal(r.nonce, m.nonce);
  assert.equal(hash(join(bundle, 'manifest.json')), r.manifestSha256); assert.equal(hash(join(bundle, 'authority/plan.json')), m.planSha256);
  assert.equal(hash(join(bundle, 'authority/review.md')), r.reviewSha256);
  assert.equal(a.source, 'interactive-administrator'); assert.equal(a.approverSid, m.ownerSid); assert.equal(a.nonce, m.nonce);
  assert.equal(a.planSha256, m.planSha256); assert.equal(a.manifestSha256, r.manifestSha256);
  const policy = json(join(bundle, 'authority/policy.json')); assert.equal(policy.allow, true); assert.equal(policy.nonce, m.nonce); assert.equal(policy.purpose, m.purpose);
  assert.equal(hash(join(bundle, 'authority/policy.json')), m.policySha256);
  for (const [name, expected] of Object.entries(m.files)) assert.equal(hash(join(bundle, name)), expected);
  for (const [path, expected] of Object.entries({ ...m.runtimes, ...m.coordinator, ...json(join(bundle, 'dependency-inventory.json')) })) assert.equal(hash(path), expected, 'Source/runtime/dependency changed');
  const db = new Database(join(bundle, 'authority/task.sqlite'), { readonly: true, fileMustExist: true });
  try {
    const events = db.prepare('SELECT * FROM events ORDER BY seq').all().map(e => ({ ...e, body: JSON.parse(e.body) }));
    const approvals = events.filter(e => e.kind === 'human-approval'); assert.equal(approvals.length, 1);
    assert.equal(approvals[0].body.source, 'human-terminal'); assert.equal(approvals[0].body.revision, 1);
    assert.equal(approvals[0].body.planSha256, m.planSha256); assert.deepEqual(approvals[0].body.model, m.model);
    const finals = events.filter(e => e.kind === 'final'); assert.equal(finals.length, 1); assert.equal(finals[0].body.outcome, 'verified');
    const final = finals[0].body; assert.equal(final.cleanup, true); assert.equal(hash(final.evidence.path), final.evidence.sha256);
    const evidence = json(final.evidence.path); assert.equal(evidence.outcome, 'verified'); assert.equal(evidence.cleanup, true); assert.equal(evidence.results.length, 8);
    const actions = db.prepare('SELECT * FROM actions ORDER BY rowid').all().map(a => ({ id: a.id, intent: JSON.parse(a.intent), report: JSON.parse(a.result) }));
    assert.equal(actions.length, evidence.sequence);
    const expected = { ...m.baseline };
    actions.forEach((row, i) => {
      const { intent, report } = row; parseLanguageAction(intent.action);
      assert.equal(intent.sequence, i + 1); assert.equal(intent.id, row.id); assert.equal(intent.nonce, m.nonce); assert.equal(intent.planSha256, m.planSha256);
      assert.equal(report.nonce, m.nonce); assert.equal(report.id, row.id); assert.equal(report.sequence, i + 1); assert.equal(report.workerSid, m.workerSid);
      assert.equal(report.drained, true); assert.equal(report.code, 0); assert.deepEqual(report.result.action, intent.action);
      assert.equal(Object.keys(report.result.boundary).length, 5); assert.ok(Object.values(report.result.boundary).every(v => v === true));
      if (intent.action.kind === 'edit') {
        const f = fixtures[intent.action.language]; assert.equal(intent.action.beforeSha256, expected[f.path]);
        const call = db.prepare('SELECT intent,result FROM model_calls WHERE id=?').get(intent.modelCall); assert.ok(call?.result);
        const model = JSON.parse(call.result); assert.deepEqual(model.configuration, m.model);
        assert.deepEqual(model.action, { kind: 'edit', path: f.path, beforeSha256: intent.action.beforeSha256, content: intent.action.content });
        expected[f.path] = digest(intent.action.content); assert.equal(report.result.observation.afterSha256, expected[f.path]);
      }
    });
    for (const language of languages) {
      const rows = actions.filter(a => a.intent.action.language === language);
      assert.equal(rows[0].intent.action.kind, 'verify'); assert.equal(rows[0].report.result.observation.exit, 1);
      assert.deepEqual(rows[0].report.result.observation.checks, [false, false, true, false]);
      assert.ok(rows.some(r => r.intent.action.kind === 'edit'));
      const checks = rows.filter(r => r.intent.action.kind === 'verify').at(-1).report.result.observation;
      assert.equal(checks.exit, 0); assert.deepEqual(checks.checks, [true, true, true, true]);
      const diff = rows.at(-1); assert.equal(diff.intent.action.kind, 'diff'); assert.equal(diff.report.result.observation.exit, 1);
      assert.equal(diff.report.result.observation.beforeSha256, m.baseline[fixtures[language].path]); assert.equal(diff.report.result.observation.afterSha256, expected[fixtures[language].path]);
      assert.deepEqual(evidence.results.find(r => r.language === language)?.checks, [true, true, true, true]);
    }
    for (const [name, value] of Object.entries(expected)) assert.equal(hash(join(bundle, 'workspace', name)), value, 'Unexpected source, employee-file, database or Git metadata change');
    const stopped = json(join(bundle, 'reports/stopped.json')); assert.equal(stopped.nonce, m.nonce); assert.equal(stopped.workerSid, m.workerSid); assert.equal(stopped.sequence, actions.length);
    const ownership = new Database(join(bundle, 'authority/ownership.sqlite'), { readonly: true, fileMustExist: true });
    try { assert.equal(ownership.prepare('SELECT count(*) AS n FROM owners').get().n, 0); assert.equal(ownership.prepare('SELECT count(*) AS n FROM ownership_history').get().n, 1); } finally { ownership.close(); }
    return { status: 'p6-eight-fixed-language-native-model-tasks-verified', nonce: m.nonce, evidence: final.evidence, languages, humanReview: 'pending', limitations: ['Named development toolchains only; general enterprise build systems remain unqualified'] };
  } finally { db.close(); }
}
if (process.argv[1] && import.meta.filename.toLowerCase() === process.argv[1].toLowerCase()) {
  try { console.log(JSON.stringify(verifyLanguages())); }
  catch (e) { console.error(JSON.stringify({ status: 'p6-blocked-or-unverified', reason: String(e.message).slice(0, 400), skippedLanguagesCountAsPass: false })); process.exitCode = 2; }
}

