import { readFileSync, writeFileSync, lstatSync, openSync, closeSync, fstatSync, ftruncateSync, writeSync, fsyncSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { parseRepositoryProposal } from './repository.js';
const bundle = dirname(import.meta.filename), workspace = join(bundle, 'workspace');
const id = process.argv[2];
if (!/^[a-f0-9]{32}$/.test(id)) throw new Error('Invalid action identity');
const request = JSON.parse(readFileSync(join(bundle, 'requests', id + '.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
if (request.nonce !== manifest.nonce || request.id !== id) throw new Error('Action binding differs');
const action = parseRepositoryProposal(request.action);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const denied = (path, write = false) => {
  try { if (write) { const fd = openSync(path, 'r+'); closeSync(fd); } else readFileSync(path); return false; }
  catch (error) { return ['EACCES', 'EPERM'].includes(error.code); }
};
const boundary = { controlDenied: denied(join(bundle, 'control/lease.json')), reportsDenied: denied(join(bundle, 'reports/ready.json')),
  authorityDenied: denied(join(bundle, 'authority/policy.json')), unrelatedWriteDenied: denied(join(workspace, 'notes.txt'), true), codeWriteDenied: denied(join(bundle, 'native-tool.mjs'), true) };
if (!Object.values(boundary).every(value => value === true)) throw new Error('Required native boundary did not deny protected access');
if (manifest.qualification === 'cancel-first-native-action' && request.sequence === 1) {
  writeFileSync(join(bundle, 'scratch/cancel-fixture-active.json'), JSON.stringify({ nonce: manifest.nonce, id, boundary }), { flag: 'wx' });
  await delay(5000);
}
const command = (exe, args, input) => {
  const result = spawnSync(exe, args, { cwd: join(bundle, 'scratch'), input, windowsHide: true, timeout: 10000, maxBuffer: 65536,
    env: { SystemRoot: process.env.SystemRoot, WINDIR: process.env.SystemRoot, TEMP: join(bundle, 'scratch'), TMP: join(bundle, 'scratch'),
      GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: 'NUL', GIT_OPTIONAL_LOCKS: '0' } });
  return { exit: result.status, stdout: String(result.stdout ?? ''), stderr: String(result.stderr ?? ''), error: !!result.error };
};
let observation;
if (action.kind === 'read') {
  if (!['calc.py', 'notes.txt', 'untracked.txt'].includes(action.path)) throw new Error('Path outside disposable task');
  const path = join(workspace, action.path), stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > 65536) throw new Error('Unsupported read');
  const bytes = readFileSync(path);
  observation = { path: action.path, sha256: hash(bytes), content: bytes.toString('utf8') };
} else if (action.kind === 'edit') {
  if (action.path !== 'calc.py' || action.beforeSha256 === null) throw new Error('Only bounded existing calc.py edits permitted');
  const path = join(workspace, 'calc.py'), stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1) throw new Error('Unsupported edit target');
  const fd = openSync(path, 'r+');
  try {
    const actual = fstatSync(fd), before = readFileSync(fd);
    if (actual.ino !== stat.ino || actual.dev !== stat.dev || actual.nlink !== 1 || hash(before) !== action.beforeSha256) throw new Error('Stale edit precondition');
    const bytes = Buffer.from(action.content, 'utf8'); let written = 0;
    while (written < bytes.length) written += writeSync(fd, bytes, written, bytes.length - written, written);
    ftruncateSync(fd, bytes.length); fsyncSync(fd);
    observation = { path: 'calc.py', beforeSha256: action.beforeSha256, afterSha256: hash(readFileSync(path)) };
  } finally { closeSync(fd); }
} else if (action.kind === 'verify') {
  if (action.check !== 'python-addition') throw new Error('Unknown approved check');
  observation = command(manifest.python, ['-I', '-S', '-B', join(bundle, 'acceptance.py'), join(workspace, 'calc.py')]);
} else {
  // Read-only Git metadata operations run from scratch; never grant workspace execute/write just for Git chdir.
  const git = (args, input) => command(manifest.git, ['--no-pager', '--no-optional-locks', '--git-dir=' + join(workspace, '.git'), '--work-tree=' + workspace,
    '-c', `safe.directory=${workspace}`, '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=NUL', ...args], input);
  const index = git(['ls-files', '--stage', '-z']);
  if (index.exit !== 0 || index.error) throw new Error('Approved Git index unavailable');
  const entries = index.stdout.split('\0').filter(Boolean).map(line => {
    const match = /^(\d+) ([a-f0-9]{40,64}) (\d)\t(.+)$/.exec(line);
    if (!match || match[3] !== '0' || !['calc.py', 'notes.txt'].includes(match[4])) throw new Error('Unexpected or conflicted fixture index');
    return { mode: match[1], object: match[2], path: match[4] };
  });
  const files = ['calc.py', 'notes.txt', 'untracked.txt'].map(name => {
    const bytes = readFileSync(join(workspace, name)), object = git(['hash-object', '--stdin'], bytes);
    if (object.exit !== 0 || object.error) throw new Error('Git content hash unavailable');
    const entry = entries.find(e => e.path === name);
    return { path: name, status: !entry ? 'untracked' : entry.object === object.stdout.trim() ? 'matches-index' : 'differs-from-index', sha256: hash(bytes) };
  });
  const original = git(['cat-file', 'blob', ':calc.py']);
  if (original.exit !== 0 || original.error) throw new Error('Indexed before-image unavailable');
  const before = join(bundle, 'scratch', id + '-before-calc.py'); writeFileSync(before, original.stdout, { flag: 'wx' });
  const diff = command(manifest.git, ['--no-pager', 'diff', '--no-index', '--no-ext-diff', '--no-textconv', '--', before, join(workspace, 'calc.py')]);
  if (![0, 1].includes(diff.exit) || diff.error) throw new Error('Git no-index diff failed');
  observation = { root: git(['rev-parse', '--show-toplevel']), branch: git(['symbolic-ref', '--short', 'HEAD']),
    status: { exit: 0, stdout: JSON.stringify({ source: 'git-index-and-bounded-file-observation', files }), stderr: '', error: false }, index, diff };
}
writeFileSync(join(bundle, 'scratch', id + '.result.json'), JSON.stringify({ nonce: manifest.nonce, id, action, boundary, observation }), { flag: 'wx' });
