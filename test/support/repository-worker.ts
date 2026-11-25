// Author-test transport only. It does not emulate or qualify Windows isolation.
import fs from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
const bundle = process.argv[2]!;
const json = (file: string): any => JSON.parse(fs.readFileSync(file, 'utf8'));
const m = json(join(bundle, 'manifest.json'));
if (m.fixtureTransport !== true) throw new Error('Explicit author fixture required');
const hash = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');
const workspace = join(bundle, 'workspace');
let sequence = 0;
const active = (): boolean => {
  try { const lease = json(join(bundle, 'control/lease.json')); return lease.active === true && lease.expiresAt > Date.now() && !fs.existsSync(join(bundle, 'control/stop.json')); }
  catch { return false; }
};
fs.writeFileSync(join(bundle, 'reports/ready.json'), JSON.stringify({ nonce: m.nonce, workerSid: m.workerSid }));
try {
  while (active()) {
    const request = fs.readdirSync(join(bundle, 'requests')).map(n => json(join(bundle, 'requests', n))).find(r => r.sequence === sequence + 1);
    if (!request) { await delay(20); continue; }
    const action = request.action;
    let observation: any; let code = 0;
    if (action.kind === 'diff') observation = { root: { exit: 0, stdout: workspace }, branch: { exit: 0, stdout: 'master' }, status: { exit: 0, stdout: '{"fixture":true}' }, diff: { exit: 1, stdout: 'fixture calc.py diff' } };
    else if (action.kind === 'read') { const content = fs.readFileSync(join(workspace, action.path), 'utf8'); observation = { content, sha256: hash(content), path: action.path }; }
    else if (action.kind === 'edit') {
      if (hash(fs.readFileSync(join(workspace, action.path))) !== action.beforeSha256) throw new Error('Stale fixture edit');
      fs.writeFileSync(join(workspace, action.path), action.content);
      observation = { beforeSha256: action.beforeSha256, afterSha256: hash(action.content) };
    } else if (action.kind === 'verify') {
      const held = m.fixtureMode === 'cancel';
      const child = held ? spawn(process.execPath, ['-e', 'setTimeout(()=>{},60000)'], { windowsHide: true })
        : spawn(m.python, ['-I', '-S', '-B', m.acceptance, join(workspace, 'calc.py')], { windowsHide: true });
      let stdout = '', stderr = '';
      child.stdout!.on('data', b => { stdout += b; }); child.stderr!.on('data', b => { stderr += b; });
      await new Promise<void>((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
      if (held) fs.writeFileSync(join(bundle, 'reports/fixture-child-started.json'), JSON.stringify({ pid: child.pid, nonce: m.nonce }));
      const cancel = setInterval(() => { if (!active()) child.kill(); }, 20);
      const exit = await new Promise<number | null>((resolve, reject) => { child.once('close', resolve); child.once('error', reject); });
      clearInterval(cancel);
      if (held) code = 1;
      observation = { exit, stdout, stderr, error: false };
    }
    // Synthetic access observations: these must never count as native qualification.
    const boundary = Object.fromEntries(['controlDenied', 'reportsDenied', 'authorityDenied', 'unrelatedWriteDenied', 'codeWriteDenied'].map(k => [k, true]));
    fs.writeFileSync(join(bundle, 'reports', request.id + '.json'), JSON.stringify({ nonce: m.nonce, id: request.id, sequence: request.sequence,
      workerSid: m.workerSid, drained: true, code, fixtureTransport: true,
      result: code === 0 ? { nonce: m.nonce, id: request.id, action, observation, boundary } : null }));
    sequence++;
  }
} finally { fs.writeFileSync(join(bundle, 'reports/stopped.json'), JSON.stringify({ nonce: m.nonce, sequence, workerSid: m.workerSid })); }
