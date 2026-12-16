import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';

const root = dirname(import.meta.filename);
const read = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const manifest = read(join(root,'contained-manifest-v2.json'));
const system = process.env.SystemRoot;
assert.ok(system);
const who = execFileSync(join(system,'System32','whoami.exe'),['/user','/fo','csv','/nh'],{encoding:'utf8'});
const sid = who.match(/S-1-5-[0-9-]+/)?.[0];
assert.equal(sid,'S-1-5-21-3134828727-3944188594-1380357927-1009');
for(const [name, expected] of Object.entries(manifest.files)) {
  assert.equal(createHash('sha256').update(readFileSync(join(root,name))).digest('hex'),expected,'Staged file changed: '+name);
}
const helper = join(root,'wxc-exec.exe');
const probe = JSON.parse(execFileSync(helper,['--probe'],{encoding:'utf8',timeout:10000}));
assert.equal(probe.tier,'base-container');
assert.equal(probe.needsDaclAugmentation,false);
assert.equal(probe.probes?.baseContainerSupportsEnumeratePaths,true);
const creation = execFileSync(join(system,'System32','WindowsPowerShell','v1.0','powershell.exe'),
  ['-NoProfile','-NonInteractive','-Command',`(Get-Process -Id ${process.pid}).StartTime.ToFileTimeUtc().ToString()`],
  {encoding:'utf8',timeout:10000}).trim();
const config = join(root,'contained-policy-v2.json');
const run = spawnSync(join(root,'job-host.exe'),[helper,'"'+config+'"',root,'50000',String(process.pid),creation],
  {encoding:'utf8',timeout:55000,windowsHide:true,stdio:['pipe','pipe','pipe']});
assert.ifError(run.error);
const lifecycle = run.stdout.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
if (run.status !== 0) {
  let diagnostic = null;
  try { diagnostic = read(join(root,'reports','contained-a2-error-v2.json')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  console.log(JSON.stringify({sid,status:'unverified',exit:run.status,lifecycle,stderr:run.stderr,diagnostic},null,2));
  process.exit(1);
}
assert.equal(lifecycle.length,2);
assert.equal(lifecycle[0].event,'started');
assert.equal(lifecycle[1].event,'drained');
assert.equal(lifecycle[1].activeProcesses,0);
assert.equal(lifecycle[1].primaryExit,0);
const checks = read(join(root,'reports','contained-a2.json'));
assert.deepEqual(checks.map(item=>item.exit),[1,0]);
console.log(JSON.stringify({sid,checks,lifecycle},null,2));
