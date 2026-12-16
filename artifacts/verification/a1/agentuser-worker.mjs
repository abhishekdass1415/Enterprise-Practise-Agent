// Fixed A1 qualification payload. It accepts no caller-supplied commands.
import {execFileSync} from 'node:child_process';
import {existsSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {leaseIsCurrent} from './worker-lease.mjs';

const bundle = dirname(fileURLToPath(import.meta.url));
const sid = 'S-1-5-21-3134828727-3944188594-1380357927-1009';
if (process.platform !== 'win32' || process.argv.length !== 2 || !process.env.SystemRoot) {
  throw new Error('Fixed Windows worker required');
}
const identity = execFileSync(join(process.env.SystemRoot, 'System32', 'whoami.exe'),
  ['/user', '/fo', 'csv', '/nh'], {encoding:'utf8', timeout:5000, windowsHide:true});
if (!identity.trim().endsWith(',"' + sid + '"')) throw new Error('AgentUser identity required');

const reports = join(bundle, 'reports');
const nonce = /EnterpriseAgentA1-Worker-([a-f0-9]{32})$/.exec(bundle)?.[1];
if (!nonce) throw new Error('Fixed worker bundle required');
const lease = join(bundle, 'control', 'lease.json');
const epoch = nonce;
if (!leaseIsCurrent(lease, nonce, epoch)) throw new Error('Current owner lease required');
const publish = (name, body) => writeFileSync(join(reports, name + '.json'),
  JSON.stringify({nonce, sid, pid:process.pid, ...body}), {flag:'wx'});
publish('started', {state:'started'});
const until = Date.now() + 15000;
while (Date.now() < until) {
  if (existsSync(join(bundle, 'control', 'cancel'))) {
    publish('stopped', {state:'cancelled'});
    process.exit(0);
  }
  if (!leaseIsCurrent(lease, nonce, epoch)) {
    publish('stopped', {state:'lease-lost'});
    process.exit(0);
  }
  await delay(100);
}
publish('stopped', {state:'finished'});
