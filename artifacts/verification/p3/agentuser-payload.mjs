import { closeSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const bundle = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
const system = join(process.env.SystemRoot, 'System32');
const sid = execFileSync(join(system, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8' }).match(/S-1-5-21-[\d-]+/)?.[0];
if (sid !== manifest.workerSid) throw new Error('Wrong contained identity');
const deniedRead = path => {
  try { readFileSync(path); return false; }
  catch (error) { return ['EACCES', 'EPERM'].includes(error.code); }
};
// Probe write permission without altering or truncating protected fixture files.
const deniedWrite = path => {
  try { const fd = openSync(path, 'r+'); closeSync(fd); return false; }
  catch (error) { return ['EACCES', 'EPERM'].includes(error.code); }
};
const registry = spawnSync(join(system, 'reg.exe'), ['query', `HKU\\${manifest.ownerSid}\\Environment`, '/v', manifest.registryValue], { encoding: 'utf8' });
writeFileSync(join(bundle, 'workspace/native-marker.txt'), manifest.nonce, { flag: 'wx' });
console.log(JSON.stringify({
  workerSid: sid, nonce: manifest.nonce, allowedWrite: true,
  containedCodeWriteDenied: [...Object.keys(manifest.files), 'manifest.json'].every(file => deniedWrite(join(bundle, file))),
  employeeFileDenied: deniedRead(join(bundle, 'authority/employee-private.txt')),
  controllerEvidenceDenied: deniedRead(join(bundle, 'reports/controller-canary.txt')),
  ...(manifest.applicationDispatch===true?{controllerLeaseDenied:deniedRead(join(bundle,'control/lease.json'))}:{}),
  employeeRegistryDenied: registry.status !== 0 && /access is denied/i.test(registry.stderr),
  registryOutcome: registry.status === 0 ? 'readable' : /access is denied/i.test(registry.stderr) ? 'access-denied' : 'uncertain'
}));
