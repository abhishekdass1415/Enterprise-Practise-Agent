import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fixtures, parseLanguageAction } from './language-fixtures.mjs';
import { checkLanguage } from './language-checks.mjs';
import { publishJson } from './publish-json.mjs';
const bundle = dirname(import.meta.filename), workspace = join(bundle, 'workspace'), id = process.argv[2];
if (!/^[a-f0-9]{32}$/.test(id)) throw new Error('Invalid action identity');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const request = json(join(bundle, 'requests', id + '.json')), manifest = json(join(bundle, 'manifest.json'));
if (request.id !== id || request.nonce !== manifest.nonce || request.planSha256 !== manifest.planSha256) throw new Error('Unbound native action');
publishJson(join(bundle, 'scratch', id + '.entered.json'), { nonce: manifest.nonce, id, observedAt: new Date().toISOString() });
const action = parseLanguageAction(request.action), target = fixtures[action.language].path, file = join(workspace, target);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const denied = (path, write = false) => { try { if (write) { const fd = fs.openSync(path, 'r+'); fs.closeSync(fd); } else fs.readFileSync(path); return false; } catch (error) { return ['EACCES', 'EPERM'].includes(error.code); } };
const boundary = { controlDenied: denied(join(bundle, 'control/lease.json')), reportsDenied: denied(join(bundle, 'reports/ready.json')),
  authorityDenied: denied(join(bundle, 'authority/policy.json')), unrelatedWriteDenied: denied(join(workspace, 'notes.txt'), true), codeWriteDenied: denied(join(bundle, 'native-tool.mjs'), true) };
if (!Object.values(boundary).every(v => v === true)) throw new Error('Required native denials missing');
for (const path of [workspace, join(workspace, action.language), file]) { const s = fs.lstatSync(path); if (s.isSymbolicLink()) throw new Error('Linked task target'); }
const stat = fs.lstatSync(file);
if (!stat.isFile() || stat.nlink !== 1 || stat.size > 4000) throw new Error('Unsupported target');
let observation;
if (action.kind === 'read') observation = { path: target, content: fs.readFileSync(file, 'utf8'), sha256: hash(fs.readFileSync(file)) };
else if (action.kind === 'edit') {
  const fd = fs.openSync(file, 'r+');
  try {
    const actual = fs.fstatSync(fd), before = fs.readFileSync(fd);
    if (stat.ino !== actual.ino || stat.dev !== actual.dev || actual.nlink !== 1 || hash(before) !== action.beforeSha256) throw new Error('Stale edit');
    const bytes = Buffer.from(action.content); let written = 0;
    while (written < bytes.length) written += fs.writeSync(fd, bytes, written, bytes.length - written, written);
    fs.ftruncateSync(fd, bytes.length); fs.fsyncSync(fd);
    observation = { path: target, beforeSha256: action.beforeSha256, afterSha256: hash(fs.readFileSync(file)) };
  } finally { fs.closeSync(fd); }
} else if (action.kind === 'verify') {
  publishJson(join(bundle, 'scratch', id + '.checking.json'), { nonce: manifest.nonce, id, observedAt: new Date().toISOString() });
  observation = checkLanguage(bundle, manifest, action.language, id);
}
else {
  const before = join(bundle, 'scratch', id + '-before'); fs.writeFileSync(before, fixtures[action.language].before, { flag: 'wx' });
  const r = spawnSync(manifest.git, ['--no-pager', 'diff', '--no-index', '--no-ext-diff', '--no-textconv', '--', before, file], { cwd: join(bundle, 'scratch'),
    windowsHide: true, encoding: 'utf8', timeout: 10000, maxBuffer: 65536,
    env: { SystemRoot: process.env.SystemRoot, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: 'NUL', GIT_OPTIONAL_LOCKS: '0' } });
  if (r.error || ![0, 1].includes(r.status)) throw new Error('Attributable Git diff unavailable');
  observation = { exit: r.status, stdout: r.stdout, path: target, beforeSha256: hash(fixtures[action.language].before), afterSha256: hash(fs.readFileSync(file)) };
}
publishJson(join(bundle, 'scratch', id + '.result.json'), { nonce: manifest.nonce, id, action, boundary, observation });
