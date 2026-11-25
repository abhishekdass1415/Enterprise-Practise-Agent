import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { WorkspaceRegistry } from '../../src/execution.js';
const [directory, root, mode] = process.argv.slice(2);
const registry = new WorkspaceRegistry(join(directory!, 'owners.sqlite'));
const lease = registry.acquire(root!, 'recovery-session', 'recovery-task');
if (mode === 'unknown') lease.beginActivity();
if (mode === 'known-drain') {
  const helper = resolve('tools/execution-helper/mxc-v1.0.1/job-host.exe');
  const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
  const controller = new AbortController(); setTimeout(() => controller.abort(), 700);
  const result = await lease.runJobFixture({ helper, helperSha256: hash(helper), executable: process.execPath,
    executableSha256: hash(process.execPath), args: ['-e', 'setInterval(()=>{},1000)'], timeoutMs: 5000 }, controller.signal);
  if (result.status !== 'uncertain') throw new Error('Expected cancelled drain pending reconciliation');
}
process.send?.({ ready: true }); setInterval(() => {}, 1000);
