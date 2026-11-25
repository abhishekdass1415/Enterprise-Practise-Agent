// Read-only installed-state validation. Never submits input, approves, resumes or repairs a task.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const stage = process.argv[2]; assert.ok(['approved', 'cancelled', 'resumed'].includes(stage));
const cancellationCase = process.argv[3] === '--cancellation-case';
assert.equal(process.argv.length, cancellationCase ? 4 : 3);
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
try {
  const p = json('.genesis/local/p7-package-interactive.json'), receiptFile = path.join(p.root, 'receipt.json');
  assert.equal(hash(receiptFile), p.receiptSha256); const r = json(receiptFile);
  assert.equal(r.root, p.root); assert.equal(hash(r.archive), r.archiveSha256);
  const state = cancellationCase ? path.join(r.root, 'cancellation-state') : r.state;
  for (const [root, files] of [[r.app, r.appFiles], [r.workspace, r.workspaceFiles]]) {
    assert.equal(fs.realpathSync(root), root);
    for (const [name, expected] of Object.entries(files)) {
      const file = path.resolve(root, name); assert.ok(file.startsWith(root + path.sep));
      const info = fs.lstatSync(file); assert.ok(info.isFile() && !info.isSymbolicLink() && info.nlink === 1); assert.equal(hash(file), expected);
    }
  }
  const database = path.join(state, 'fixture.sqlite'), before = hash(database);
  const require = createRequire(path.join(r.app, 'package.json')), Database = require('better-sqlite3');
  const db = new Database(database, { readonly: true, fileMustExist: true }); let row, plans, approvals, attempts;
  try {
    const rows = db.prepare('SELECT id,snapshot FROM tasks').all(); assert.equal(rows.length, 1); row = rows[0];
    plans = db.prepare('SELECT revision FROM plans WHERE task_id=? ORDER BY revision').all(row.id).map(v => v.revision);
    approvals = db.prepare('SELECT revision FROM approvals WHERE task_id=?').all(row.id).map(v => v.revision);
    attempts = db.prepare('SELECT stage,result FROM attempts WHERE task_id=?').all(row.id);
  } finally { db.close(); }
  const { Store } = await import(pathToFileURL(path.join(r.app, 'dist/store.js'))), store = new Store(database, { readOnly: true }); let inspected;
  try { inspected = store.inspectRecovery(row.id, path.join(state, 'reports')); } finally { store.close(); }
  assert.equal(hash(database), before, 'Inspection must not alter source state'); assert.deepEqual(inspected.issues, []);
  const snapshot = inspected.snapshot; assert.equal(snapshot.repository, r.workspace); assert.equal(snapshot.branch, 'p7-package-fixture');
  if (stage === 'cancelled') {
    assert.equal(snapshot.phase, 'cancelled'); assert.equal(snapshot.outcome, 'cancelled');
    assert.deepEqual(plans, [1, 2]); assert.deepEqual(approvals, []); assert.deepEqual(attempts, []);
  } else {
    assert.equal(snapshot.phase, 'finished'); assert.equal(snapshot.outcome, 'verified');
    assert.deepEqual(plans, stage === 'approved' ? [1] : [1, 2, 3]);
    assert.deepEqual(approvals, stage === 'approved' ? [1] : [3]); assert.equal(attempts.length, 1);
    assert.equal(attempts[0].stage, 'observed'); assert.equal(JSON.parse(attempts[0].result).passed, true);
  }
  console.log(JSON.stringify({ status: 'p7-installed-fixture-' + stage + '-observed', task: row.id, state, root: r.root,
    phase: snapshot.phase, outcome: snapshot.outcome, plans, approvalRevisions: approvals, attempts: attempts.length, databaseSha256: before,
    report: snapshot.report, scope: 'Installed public synthetic fixture only; human review and real-team pilot remain pending' }));
} catch (e) { console.error(JSON.stringify({ status: 'package-interaction-check-blocked', reason: String(e.message).slice(0, 900), action: 'Inspect preserved state; no automatic repair/replay' })); process.exitCode = 2; }
