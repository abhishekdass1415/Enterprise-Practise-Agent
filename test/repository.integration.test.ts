import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, linkSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { LocalModel, configurationFingerprint } from '../src/model.js';
import { captureRepositoryBaseline, repositoryPlanFingerprint, assessRepositoryProposal, parseRepositoryProposal, type RepositoryPlan } from '../src/repository.js';

test('P5 preflight preserves dirty/untracked bytes and rejects stale plans, overlaps, denied controls and arbitrary commands', () => {
  const root = mkdtempSync(join(tmpdir(), 'enterprise-agent-p5-preflight-'));
  writeFileSync(join(root, 'calc.py'), 'def add(a, b): return a - b\n');
  writeFileSync(join(root, 'notes.txt'), 'employee pre-existing modified work\n');
  writeFileSync(join(root, 'untracked.txt'), 'employee untracked work\n');
  const paths = ['calc.py', 'notes.txt', 'untracked.txt', 'new.py'];
  const baseline = captureRepositoryBaseline(root, paths, ['notes.txt', 'untracked.txt']);
  const plan: RepositoryPlan = { revision: 1, root: baseline.root, baselineFingerprint: baseline.fingerprint, writablePaths: ['calc.py', 'notes.txt'], checks: ['python-tests'], approvedOverlap: [] };
  const approval = { source: 'human-ui' as const, planFingerprint: repositoryPlanFingerprint(plan) };
  const policy = { allow: true, controlsAvailable: true };
  const action = { kind: 'edit', path: 'calc.py', beforeSha256: baseline.files.find(f => f.path === 'calc.py')!.sha256, content: 'def add(a, b): return a + b\n' };
  assert.equal(assessRepositoryProposal(action, plan, baseline, baseline, approval, policy).kind, 'edit');
  assert.throws(() => assessRepositoryProposal({ ...action, path: 'notes.txt' }, plan, baseline, baseline, approval, policy), /overlaps/);
  assert.throws(() => assessRepositoryProposal(action, { ...plan, revision: 2 }, baseline, baseline, approval, policy), /approval/);
  assert.throws(() => assessRepositoryProposal(action, plan, baseline, baseline, approval, { ...policy, allow: false }), /deny/);
  assert.throws(() => assessRepositoryProposal(action, plan, baseline, baseline, approval, { ...policy, controlsAvailable: false }), /deny/);
  const forged = structuredClone(baseline); forged.files[0]!.sha256 = 'f'.repeat(64);
  assert.throws(() => assessRepositoryProposal(action, plan, baseline, forged, approval, policy), /record changed/);
  assert.throws(() => parseRepositoryProposal({ kind: 'shell', command: 'anything' }), /Unapproved/);
  assert.throws(() => parseRepositoryProposal({ ...action, approved: true }), /Unapproved/);
  writeFileSync(join(root, 'calc.py'), 'developer changed this after inspection\n');
  assert.throws(() => assessRepositoryProposal(action, plan, baseline, captureRepositoryBaseline(root, paths, baseline.preexistingChanges), approval, policy), /baseline changed/);
  assert.equal(readFileSync(join(root, 'notes.txt'), 'utf8'), 'employee pre-existing modified work\n');
  assert.equal(readFileSync(join(root, 'untracked.txt'), 'utf8'), 'employee untracked work\n');
});

test('recorded approved effects advance preconditions without granting authority over unrelated work', () => {
  const root = mkdtempSync(join(tmpdir(), 'enterprise-agent-p5-transitions-'));
  writeFileSync(join(root, 'calc.py'), 'old'); writeFileSync(join(root, 'notes.txt'), 'employee work');
  const original = captureRepositoryBaseline(root, ['calc.py', 'notes.txt'], ['notes.txt']);
  const plan: RepositoryPlan = { revision: 1, root: original.root, baselineFingerprint: original.fingerprint, writablePaths: ['calc.py'], checks: ['python-addition'], approvedOverlap: [] };
  const approval = { source: 'human-ui' as const, planFingerprint: repositoryPlanFingerprint(plan) }, policy = { allow: true, controlsAvailable: true };
  writeFileSync(join(root, 'calc.py'), 'new known content');
  const known = captureRepositoryBaseline(root, ['calc.py', 'notes.txt'], original.preexistingChanges);
  assert.throws(() => assessRepositoryProposal({ kind: 'verify', check: 'python-addition' }, plan, original, known, approval, policy), /baseline changed/);
  assert.equal(assessRepositoryProposal({ kind: 'verify', check: 'python-addition' }, plan, original, known, approval, policy, known).kind, 'verify');
  writeFileSync(join(root, 'notes.txt'), 'unexpected change');
  const invalid = captureRepositoryBaseline(root, ['calc.py', 'notes.txt'], original.preexistingChanges);
  assert.throws(() => assessRepositoryProposal({ kind: 'diff' }, plan, original, invalid, approval, policy, invalid), /baseline changed/);
});

test('explicit repository model protocol emits only the pinned file/edit precondition and cannot fall back to fixture mode', async () => {
  let body: any;
  const sourceSha = 'a'.repeat(64);
  const server = http.createServer((req, res) => {
    let input = ''; req.on('data', chunk => { input += chunk; }); req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url === '/api/version') res.end(JSON.stringify({ version: 'test' }));
      else if (req.url === '/api/tags') res.end(JSON.stringify({ models: [{ name: 'fixture:1', digest: 'b'.repeat(64) }] }));
      else { body = JSON.parse(input); res.end(JSON.stringify({ model: 'fixture:1', done: true, done_reason: 'stop', message: { role: 'assistant', content: JSON.stringify({ kind: 'edit', path: 'calc.py', beforeSha256: sourceSha, content: 'def add(a,b): return a+b\n' }) } })); }
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as import('node:net').AddressInfo;
  const config = { endpoint: `http://127.0.0.1:${address.port}`, model: 'fixture:1', digest: 'b'.repeat(64), runtimeVersion: 'test', contextTokens: 4096, approvalReference: 'test-only', protocol: 'ollama-json-repository-v1' as const };
  const model = new LocalModel(config, () => configurationFingerprint(config));
  try {
    await assert.rejects(model.propose([{ role: 'user', content: 'test' }]), /fixture protocol/);
    const proposed = await model.proposeRepositoryEdit([{ role: 'user', content: 'test' }], sourceSha, new AbortController().signal);
    assert.equal(proposed.action.kind, 'edit');
    assert.deepEqual(body.format.properties.path.enum, ['calc.py']);
    assert.deepEqual(body.format.properties.beforeSha256.enum, [sourceSha]);
    assert.equal(body.tools, undefined);
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});

test('fixed Python acceptance rejects unsafe source before execution and observes actual sums', () => {
  const python = process.env['EPA_P5_TEST_PYTHON'];
  assert.ok(python, 'Explicit author-test Python path required; no automatic interpreter fallback');
  const root = mkdtempSync(join(tmpdir(), 'enterprise-agent-p5-python-'));
  const source = join(root, 'calc.py');
  for (const [code, expected] of [['def add(a,b): return a-b\n', 1], ['def add(a,b): return a+b\n', 0], ['raise SystemExit(0)\n', 1]] as const) {
    writeFileSync(source, code);
    const result: import('node:child_process').SpawnSyncReturns<string> = spawnSync(python, ['-I', '-S', '-B', 'artifacts/verification/p5/acceptance.py', source], { encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, expected, result.stderr);
    if (expected === 0) assert.deepEqual(JSON.parse(result.stdout).checks, [true, true, true, true]);
  }
});

test('P5 preflight rejects Windows path aliases, metadata, missing parents, case collisions and hardlinks', () => {
  const root = mkdtempSync(join(tmpdir(), 'enterprise-agent-p5-paths-'));
  for (const path of ['../escape', 'C:/escape', '\\\\server\\share', 'file:stream', '.git/config', 'CON.txt', 'dir/NUL', 'trailing.', 'x//y']) assert.throws(() => parseRepositoryProposal({ kind: 'read', path }));
  assert.throws(() => captureRepositoryBaseline(root, ['missing/child.py'], []));
  assert.throws(() => captureRepositoryBaseline(root, ['case.py', 'CASE.py'], []), /case-ambiguous/);
  mkdirSync(join(root, 'sub'));
  writeFileSync(join(root, 'original.py'), 'unchanged');
  linkSync(join(root, 'original.py'), join(root, 'sub/alias.py'));
  assert.throws(() => captureRepositoryBaseline(root, ['sub/alias.py'], []), /Hardlinked/);
  assert.equal(readFileSync(join(root, 'original.py'), 'utf8'), 'unchanged');
  const target = mkdtempSync(join(tmpdir(), 'enterprise-agent-p5-link-target-'));
  writeFileSync(join(target, 'outside.py'), 'outside');
  symlinkSync(target, join(root, 'linked'), 'junction');
  assert.throws(() => captureRepositoryBaseline(root, ['linked/outside.py'], []), /Linked/);
});
