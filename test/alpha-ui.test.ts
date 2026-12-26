import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {PassThrough} from 'node:stream';
import {setTimeout as delay} from 'node:timers/promises';
import * as ink from 'ink';
import * as setupPolicy from '../src/a3-policy.js';
import * as diagnostics from '../src/a3-diagnostics.js';
import * as coding from '../src/a2-coding-run.js';
import {AlphaStore} from '../src/alpha-store.js';
import {configurationFingerprint, type ModelConfiguration} from '../src/model.js';

test('completed alpha terminal keeps its outcome visible and explains stale commands', async t => {
  const root = mkdtempSync(join(tmpdir(), 'alpha-terminal-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const repository = join(root, 'repo');
  mkdirSync(repository);
  writeFileSync(join(repository, 'sample.py'), 'value = 1\n');
  execFileSync('git', ['init', '--quiet'], {cwd: repository});
  execFileSync('git', ['-c', 'core.autocrlf=false', 'add', 'sample.py'], {cwd: repository});

  const config: ModelConfiguration = {
    endpoint: 'http://127.0.0.1:11434', model: 'fixture', digest: 'a'.repeat(64),
    runtimeVersion: 'test', contextTokens: 4096, approvalReference: 'test',
    protocol: 'ollama-json-alpha-plan-v1',
  };
  const policy = setupPolicy.resolveSetupPolicy({
    version: 1, modelContext: true, nativeWorker: true,
    modelFingerprints: [configurationFingerprint(config)],
  });
  const ready = {status: 'ready', reason: 'Local fixture', nextStep: 'Continue'} as const;
  t.mock.module('../src/a3-policy.js', {namedExports: {...setupPolicy, readEffectiveSetupPolicy: () => policy}});
  t.mock.module('../src/a3-diagnostics.js', {namedExports: {
    ...diagnostics, readSetupModel: () => config, currentSetupPolicy: () => policy,
    inspectSetupModel: async () => ready,
  }});
  const run = t.mock.fn(async () => ({verification: 'verified', diff: '+value = 2'}));
  t.mock.module('../src/a2-coding-run.js', {namedExports: {...coding, runA2CodingCheck: run}});

  const stdin = Object.assign(new PassThrough(), {isTTY: true, setRawMode() {}, ref() {}, unref() {}});
  const stdout = Object.assign(new PassThrough(), {columns: 160});
  t.mock.getter(process, 'stdin', () => stdin);
  let frame = '';
  stdout.on('data', chunk => { frame = chunk.toString(); });
  let app: ReturnType<typeof ink.render> | undefined;
  t.mock.module('ink', {namedExports: {...ink, render: (...[view, options]: Parameters<typeof ink.render>) => {
    app = ink.render(view, {...options, stdin, stdout, debug: true, patchConsole: false});
    return app;
  }}});
  const {startAlpha} = await import('../src/alpha-ui.js');
  const plan = {outcome: 'Update the sample', paths: ['sample.py'], actions: ['Edit'],
    checks: ['Check the value'], uncertainties: [], questions: [], research: 'sample.py',
    design: 'One line', implementation: 'Replace the value'};
  const prepare = t.mock.fn(async (proposal: Parameters<NonNullable<Parameters<typeof startAlpha>[3]>['prepare']>[0]) => ({
    request: {
      repository, scratch: root, proposal,
      edit: {kind: 'edit', path: 'sample.py', beforeSha256: proposal.baseline.files[0]!.sha256, content: 'value = 2\n'},
      expectedCheck: {actionId: 'fixture', checkId: 'sample', workerSid: 'fixture'},
      checkApproval: () => { throw new Error('No native dispatch in the terminal test'); },
    },
    worker: {
      evidenceKey: null!,
      verify: async () => { throw new Error('No native worker in the terminal test'); },
    },
  }));
  const state = join(root, 'state');
  const session = startAlpha(repository, state, 'unused', {inspect: () => ready, prepare}, plan);

  async function waitFor(expected: RegExp) {
    for (let attempt = 0; attempt < 100 && !expected.test(frame); attempt++) await delay(20);
    assert.match(frame, expected);
  }
  async function enter(command: string) {
    stdin.write(command);
    await waitFor(new RegExp('> ' + command + ' *$'));
    stdin.write('\r');
  }
  try {
    await waitFor(/approve \| cancel \| quit >/);
    await enter('approve');
    await waitFor(/review-execution \| quit >/);
    await enter('review-execution');
    await waitFor(/execute \| quit >/);
    assert.match(frame, /\+ value = 2/);
    assert.equal(run.mock.callCount(), 0);
    await enter('execute');
    await waitFor(/Coding result: verified/);
    assert.match(frame, /Execution ended\. Enter quit to exit\./);
    assert.match(frame, /quit >/);
    const task = /Task: ([\w-]+)/.exec(frame)![1]!;
    for (const stale of ['approve', 'cancel', 'review-execution']) {
      await enter(stale);
      await waitFor(/Command unavailable in this state\. Enter quit to exit\.[\s\S]*quit > *$/);
      assert.match(frame, /Coding result: verified[\s\S]*\+value = 2/);
    }
    await enter('quit');
    await session;
    assert.equal(prepare.mock.callCount(), 1);
    assert.equal(run.mock.callCount(), 1);
    const store = new AlphaStore(join(state, 'alpha.sqlite'), true);
    try {
      assert.deepEqual(store.inspect(task).events.map(event => event.kind),
        ['plan', 'human-approval', 'a2-execution-intent', 'a2-coding-result']);
    } finally { store.close(); }
  } finally {
    app?.unmount();
    await session;
    stdin.destroy();
    stdout.destroy();
  }
});
