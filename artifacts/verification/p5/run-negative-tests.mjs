import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
// Select only an explicitly staged approved Python copy; no environment/runtime fallback.
const pointer = json('.genesis/local/p5-runner.json'), m = json(join(pointer.bundle, 'manifest.json'));
if (hash(join(pointer.bundle, 'manifest.json')) !== pointer.manifestSha256 || hash(m.python) !== m.runtimes[m.python]) throw new Error('Author-test runtime pin differs');
const result = spawnSync(process.execPath, ['--test', resolve('dist-test/test/support/repository-negative.test.js')], { encoding: 'utf8', windowsHide: true,
  env: { ...process.env, EPA_P5_TEST_PYTHON: m.python } });
process.stdout.write(result.stdout ?? ''); process.stderr.write(result.stderr ?? '');
const receipt = { status: result.status === 0 ? 'p5-negative-coordinator-fixtures-pass' : 'failed', fixtureTransport: true, nativeIsolationQualification: false,
  observedAt: new Date().toISOString(), exit: result.status, sources: Object.fromEntries(['src/repository-task.ts', 'src/repository.ts', 'src/repository-recovery.ts', 'test/support/repository-negative.test.ts', 'test/support/repository-worker.ts'].map(f => [f, hash(f)])) };
fs.writeFileSync('.genesis/local/p5-negative-tests.json', JSON.stringify(receipt, null, 2));
process.exitCode = result.status === 0 ? 0 : 1;
