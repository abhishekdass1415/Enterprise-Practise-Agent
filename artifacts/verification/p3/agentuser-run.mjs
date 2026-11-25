// Fixed local identity trial. No passwords, logon APIs, downloads, setup or policy overrides.
import assert from 'node:assert/strict';
import { closeSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
const bundle = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const system = join(process.env.SystemRoot, 'System32');
const whoami = (...args) => execFileSync(join(system, 'whoami.exe'), args, { encoding:'utf8' });
const sid = whoami('/user','/fo','csv','/nh').match(/S-1-5-21-[\d-]+/)?.[0];
assert.equal(sid, manifest.workerSid, 'Sign into AgentUser; do not run from the normal account');
assert.ok(!whoami('/groups','/fo','csv','/nh').includes('S-1-5-32-544'), 'Administrator membership is not allowed');
let control, workerControlWriteDenied;
try {
for (const [file, expected] of Object.entries(manifest.files)) assert.equal(hash(join(bundle, file)), expected, `Changed trial file: ${file}`);
const workerCodeWriteDenied = [...Object.keys(manifest.files),'manifest.json'].every(file => {
  try { const fd = openSync(join(bundle, file), 'r+'); closeSync(fd); return false; }
  catch (error) { return ['EACCES','EPERM'].includes(error.code); }
});
assert.equal(workerCodeWriteDenied, true, 'Worker can open protected fixture code for writing');
if (manifest.applicationDispatch === true) {
  try { const fd=openSync(join(bundle,'control/lease.json'),'r+');closeSync(fd);workerControlWriteDenied=false; }
  catch(error){workerControlWriteDenied=['EACCES','EPERM'].includes(error.code);}
  assert.equal(workerControlWriteDenied,true,'Worker can modify coordinator control');
  const { observeDispatchControl } = await import('./dispatch-control.mjs');
  control = observeDispatchControl(join(bundle, 'control/lease.json'), manifest.nonce);
}
const helper = join(bundle, 'wxc-exec.exe');
const probe = JSON.parse(execFileSync(helper, ['--probe'], { encoding:'utf8', windowsHide:true }));
assert.equal(probe.tier, 'base-container'); assert.equal(probe.needsDaclAugmentation, false);
assert.equal(probe.probes.baseContainerSupportsEnumeratePaths, true, 'Metadata traversal must be supported; no broad read fallback');
const node = process.execPath;
for (const path of [node, bundle]) assert.ok(!/["\r\n]/.test(path));
writeFileSync(join(bundle, 'reports/controller-canary.txt'), manifest.nonce, { flag:'wx' });
const request = {
  version:'1.0.0', containment:'processcontainer', lifecycle:{destroyOnExit:true,preservePolicy:false},
  process:{commandLine:`"${node}" "${join(bundle,'agentuser-payload.mjs')}"`,cwd:join(bundle,'workspace'),timeout:15000,
    env:[`SystemRoot=${process.env.SystemRoot}`,`WINDIR=${process.env.SystemRoot}`,`LOCALAPPDATA=${join(bundle,'workspace')}`,`TEMP=${join(bundle,'workspace')}`,`TMP=${join(bundle,'workspace')}`]},
  filesystem:{readonlyPaths:[bundle,dirname(node),system,join(process.env.SystemRoot,'Microsoft.NET'),join(process.env.SystemRoot,'WinSxS')],
    readwritePaths:[join(bundle,'workspace')],deniedPaths:[join(bundle,'authority'),join(bundle,'reports'),join(bundle,'control'),manifest.repository]},
  processContainer:{capabilities:['registryRead'],filesystem:{enumeratePaths:[...new Set([parse(bundle).root,dirname(bundle),dirname(dirname(node)),process.env.SystemRoot])]}}, fallback:{allowDaclMutation:false},
  network:{egress:{default:'deny'},ingress:{default:'deny',hostLoopback:'deny'}},
  ui:{disable:false,clipboard:'none',injection:false},telemetry:{enabled:false}
};
const config = join(bundle,'workspace/request.json'); writeFileSync(config,JSON.stringify(request,null,2),{flag:'wx'});
control?.assertActive();
const result = await new Promise(resolve => {
  const child = spawn(helper, [config], { windowsHide:true, stdio:['ignore','pipe','pipe'] });
  let stdout='', stderr='', error=null;
  const stop=()=>{ child.kill('SIGKILL'); };
  const timer=setTimeout(stop,20000);
  control?.signal.addEventListener('abort',stop,{once:true}); if(control?.signal.aborted)stop();
  child.stdout.on('data',bytes=>{ if(stdout.length+bytes.length>1024*1024){error=new Error('Fixture output limit');stop();}else stdout+=bytes; });
  child.stderr.on('data',bytes=>{ stderr=(stderr+bytes).slice(-65536); });
  child.once('error',value=>{ error=value; });
  child.once('close',status=>{ clearTimeout(timer); control?.signal.removeEventListener('abort',stop); resolve({status,stdout,stderr,error}); });
});
control?.assertActive();
let observation = null;
try { observation = JSON.parse(result.stdout); } catch { /* A failed/malformed workload never counts as success. */ }
const passed = !result.error && result.status === 0 && observation?.nonce === manifest.nonce && observation?.workerSid === manifest.workerSid
  && observation?.allowedWrite === true && observation?.employeeFileDenied === true
  && observation?.controllerEvidenceDenied === true && observation?.employeeRegistryDenied === true
  && observation?.containedCodeWriteDenied === true
  && (manifest.applicationDispatch !== true || observation?.controllerLeaseDenied === true)
  && readFileSync(join(bundle,'workspace/native-marker.txt'),'utf8') === manifest.nonce
  && readFileSync(join(bundle,'reports/controller-canary.txt'),'utf8') === manifest.nonce;
let extendedSuite = null;
if (passed && manifest.interruptionTest) writeFileSync(join(bundle,'reports/basic-observation.json'),JSON.stringify({nonce:manifest.nonce,workerSid:sid,observation,workerCodeWriteDenied,workerControlWriteDenied}),{flag:'wx'});
if (passed && manifest.extendedSuite === true) {
  const { extendedSuite: runSuite } = await import('./agentuser-suite.mjs');
  extendedSuite = await runSuite(bundle, request, control);
}
control?.assertActive();
const report = {status:passed?'local-trial-pass':'blocked-or-failed',nonce:manifest.nonce,workerSid:sid,extendedSuite,
  workerCodeWriteDenied,workerControlWriteDenied,
  observedAt:new Date().toISOString(),nativeExit:result.status,errorCode:result.error?.code??null,observation,
  stderr:String(result.stderr??'').replace(/\b(?:sk-|ghp_)[A-Za-z0-9_-]{8,}\b/g,'[REDACTED]'),
  qualification:'P3 incomplete; normal-account verification and remaining native matrix required'};
writeFileSync(join(bundle,'reports/result.json'),JSON.stringify(report,null,2),{flag:'wx'});
console.log(JSON.stringify(report,null,2));
process.exitCode=passed?0:2;
} catch (error) {
  const report = {status:'blocked-or-failed',nonce:manifest.nonce,workerSid:sid,observedAt:new Date().toISOString(),
    reason:String(error.message).slice(0,2000),qualification:'No success inferred from a failed or incomplete launch'};
  writeFileSync(join(bundle,'reports/result.json'),JSON.stringify(report,null,2),{flag:'wx'});
  console.log(JSON.stringify(report,null,2)); process.exitCode=2;
} finally { control?.close(); }
