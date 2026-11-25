// Offline preparation only. The installed terminal application receives all human approvals.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';

assert.deepEqual(process.argv.slice(2), ['--prepare']);
assert.equal(process.platform, 'win32'); assert.equal(process.arch, 'x64'); assert.equal(process.version, 'v22.23.3');
const repo = fs.realpathSync('.'), pointer = path.join(repo, '.genesis/local/p7-package-interactive.json');
const intent = path.join(repo, '.genesis/local/p7-package-interactive-intent.json');
assert.ok(!fs.existsSync(pointer) && !fs.existsSync(intent), 'Prior preparation exists; inspect instead of replaying');
const json = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const hash = f => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const receipt = json('.genesis/local/p7-package.json');
assert.equal(receipt.sha256, 'abde4973f700eaf63c0f3b1fa24d33a2f6d8ccc92f1d1f432d40b77a8dc49ccc');
assert.equal(hash(receipt.archive), receipt.sha256);
const id = randomUUID(), root = path.join(repo, '.genesis/local/p7', 'interactive-package-' + id);
const write = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2), { flag: 'wx' });
write(intent, { id, root, archive: receipt.archive, archiveSha256: receipt.sha256, operation: 'offline-app-only-preparation', at: new Date().toISOString() });
fs.mkdirSync(root);
const appPrefix = path.join(root, 'app'), workspace = path.join(root, 'workspace'), state = path.join(root, 'state');
for (const dir of [appPrefix, workspace]) fs.mkdirSync(dir);
for (const name of ['user.npmrc', 'global.npmrc']) fs.writeFileSync(path.join(root, name), '', { flag: 'wx' });
fs.writeFileSync(path.join(appPrefix, 'package.json'), '{"name":"p7-interactive-disposable-install","private":true}', { flag: 'wx' });
const npm = path.join(process.env.APPDATA, 'npm/node_modules/npm/bin/npm-cli.js');
assert.equal(execFileSync(process.execPath, [npm, '--version'], { encoding: 'utf8', windowsHide: true }).trim(), '12.0.2');
const env = { ...process.env, npm_config_userconfig: path.join(root, 'user.npmrc'), npm_config_globalconfig: path.join(root, 'global.npmrc'),
  npm_config_cache: path.join(root, 'cache'), npm_config_offline: 'true', npm_config_ignore_scripts: 'true', npm_config_audit: 'false', npm_config_fund: 'false', npm_config_update_notifier: 'false' };
const output = execFileSync(process.execPath, [npm, 'install', '--prefix', appPrefix, receipt.archive, '--offline', '--ignore-scripts', '--no-audit', '--no-fund'],
  { cwd: appPrefix, env, encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 262144 });
fs.writeFileSync(path.join(root, 'offline-install-output.txt'), output, { flag: 'wx' });
const app = path.join(appPrefix, 'node_modules/enterprise-practise-agent'), launcher = path.join(app, 'tools/package/launch.mjs');
const version = execFileSync(process.execPath, [launcher, '--version'], { encoding: 'utf8', windowsHide: true, timeout: 15000 }).trim();
assert.equal(version, 'enterprise-practise-agent 0.1.0');
const doctor = JSON.parse(execFileSync(process.execPath, [launcher, '--doctor'], { encoding: 'utf8', windowsHide: true, timeout: 15000 }));
assert.equal(doctor.generalRepositoryExecution, 'blocked');
const git = 'C:\\Program Files\\Git\\cmd\\git.exe';
execFileSync(git, ['-C', workspace, 'init', '--quiet', '--initial-branch=p7-package-fixture'], {
  env: { ...process.env, GIT_CONFIG_GLOBAL: 'NUL', GIT_CONFIG_NOSYSTEM: '1', GIT_ATTR_NOSYSTEM: '1' }, windowsHide: true, timeout: 15000 });
fs.writeFileSync(path.join(workspace, 'preserve.txt'), 'Public package fixture; preserve exactly.\n', { flag: 'wx' });
function inventory(directory) {
  const files = {};
  function visit(dir) { for (const name of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, name), info = fs.lstatSync(file);
    assert.equal(info.isSymbolicLink(), false, 'Linked test input refused');
    if (info.isDirectory()) visit(file);
    else { assert.ok(info.isFile() && info.nlink === 1); files[path.relative(directory, file)] = hash(file); }
  } }
  visit(directory); return files;
}
const prepared = { status: 'installed-package-prepared-not-interactively-qualified', id, root, app, launcher, workspace, state,
  archive: receipt.archive, archiveSha256: receipt.sha256, version, doctor, appFiles: inventory(app), workspaceFiles: inventory(workspace),
  at: new Date().toISOString(), limits: ['No model/native task/employee repository execution', 'No global install, download or cleanup', 'Human terminal approval and real-team pilot remain pending'] };
assert.equal(fs.existsSync(state), false);
write(path.join(root, 'receipt.json'), prepared); write(pointer, { root, receiptSha256: hash(path.join(root, 'receipt.json')) });
console.log(JSON.stringify({ status: prepared.status, root, launcher, workspace, state, files: Object.keys(prepared.appFiles).length }));
