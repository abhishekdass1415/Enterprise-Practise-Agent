import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { LocalModel, configurationFingerprint, modelConfiguration } from '../src/model.js';

test('actual approved local model proposes sequential harmless checks with recorded identity', async () => {
  const path = 'artifacts/verification/p4/approved-configuration.json';
  assert.ok(fs.existsSync(path), 'P4 blocked: owner-approved local runtime/model configuration is unavailable; no automatic setup or substitution');
  const bytes = fs.readFileSync(path, 'utf8');
  const config = modelConfiguration(JSON.parse(bytes));
  const model = new LocalModel(config, () => fs.readFileSync(path, 'utf8') === bytes ? configurationFingerprint(config) : null);
  const challenge = randomUUID();
  const messages: import('../src/model.js').ModelMessage[] = [
    { role: 'system', content: 'You are testing a synthetic fixture only. Propose exactly one fixture_check tool call. Tool arguments must contain kind fixture-check, a nonempty hypothesis and a nonempty nextStep. Never grant approval or propose commands.' },
    { role: 'user', content: `Propose a harmless check that synthetic value ${challenge} is present. Include that exact value in hypothesis.` }
  ];
  const first = await model.propose(messages);
  assert.ok(first.action.hypothesis.includes(challenge), 'Actual proposal must address the current synthetic challenge');
  messages.push(first.message, { role: 'user', content: 'Application synthetic tool observation: ' + JSON.stringify({ passed: true, evidence: `Synthetic value ${challenge} present` }) },
    { role: 'user', content: 'Using that result, propose one further harmless synthetic verification check.' });
  const second = await model.propose(messages);
  assert.equal(second.fingerprint, first.fingerprint);
  // Lifecycle checks never download a replacement or execute a proposed tool.
  const missing = { ...config, model: 'p4-deliberately-absent:qualification' };
  await assert.rejects(new LocalModel(missing, () => configurationFingerprint(missing)).propose(messages), /missing or changed/);
  const changed = { ...config, runtimeVersion: config.runtimeVersion + '-changed' };
  await assert.rejects(new LocalModel(changed, () => configurationFingerprint(changed)).propose(messages), /missing or changed/);
  let current: string | null = first.fingerprint;
  const lifecycle = new LocalModel(config, () => current);
  current = null;
  await assert.rejects(lifecycle.propose(messages), /approval changed/);
  current = first.fingerprint;
  const cancellation = new AbortController();
  const started = Date.now();
  const pending = lifecycle.propose([{ role: 'user', content: 'Use fixture_check with a long hypothesis listing the first 200 positive integers in order, and nextStep observe. Use kind fixture-check.' }], cancellation.signal);
  const timer = setTimeout(() => cancellation.abort(), 100);
  try { await assert.rejects(pending, /cancelled|aborted/i); }
  finally { clearTimeout(timer); }
  const cancelledInMs = Date.now() - started;
  assert.ok(cancelledInMs < 5000, 'Client cancellation must promptly release dependent work');
  const replacement = { ...config, contextTokens: 2048 };
  current = configurationFingerprint(replacement);
  await assert.rejects(lifecycle.propose(messages), /approval changed/);
  const replacementModel = new LocalModel(replacement, () => current);
  const resumed = await replacementModel.propose([{ role: 'user', content: 'Propose one fixture_check for a harmless synthetic value. Use kind fixture-check and nonempty hypothesis and nextStep.' }]);
  assert.notEqual(resumed.fingerprint, first.fingerprint);
  assert.equal(first.fingerprint, configurationFingerprint(config), 'Historical proposal keeps its original identity');
  const sourceHashes = Object.fromEntries(['src/model.ts', 'src/contracts.ts', 'test/model.integration.test.ts', 'package.json', 'package-lock.json', path,
    'artifacts/verification/p4/inspect-runtime.ps1', 'artifacts/verification/p4/runtime-artifact.json']
    .map(file => [file, createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
  fs.mkdirSync('.genesis/local/p4/runs', { recursive: true });
  const receipt = `.genesis/local/p4/runs/${randomUUID()}.json`;
  fs.writeFileSync(receipt, JSON.stringify({
    status: 'actual-synthetic-proposals-pass', observedAt: new Date().toISOString(), configuration: config,
    fingerprint: first.fingerprint, sourceHashes, first: first.action, second: second.action,
    lifecycle: { absentModelRejected: true, runtimeMismatchRejected: true, revokedConfigurationRejected: true, clientCancellationMs: cancelledInMs,
      explicitlySelectedContextVariant: { configuration: replacement, fingerprint: resumed.fingerprint, action: resumed.action }, historicalIdentityPreserved: true },
    limitations: ['Synthetic proposal qualification only; no tool execution or task approval', 'Transport identity checks trust the separately managed local runtime; not attestation', 'HTTP cancellation does not alone prove server-side generation drain', 'Internal-only runtime configuration and final human review require separate evidence']
  }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'actual-synthetic-proposals-pass', receipt, fingerprint: first.fingerprint, sourceHashes }));
});
