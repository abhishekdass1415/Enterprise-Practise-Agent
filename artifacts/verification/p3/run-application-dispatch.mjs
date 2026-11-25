// Normal-owner application qualification driver. Does not register tasks or elevate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { WorkspaceRegistry } from '../../../dist/execution.js';
import { backendFingerprint } from './backend-fingerprint.mjs';
import { execFileSync } from 'node:child_process';
import { guestEvents } from './guest-network-probes.mjs';
const privilege=execFileSync(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
  ['-NoProfile','-NonInteractive','-Command',"$p=New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent());$p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)"],{encoding:'utf8',windowsHide:true}).trim();
assert.equal(privilege,'False','Application must not run elevated');
const implementation=backendFingerprint();
const pointer = JSON.parse(readFileSync(resolve('tools/execution-helper/mxc-v1.0.1/agentuser-trial-receipt.json'), 'utf8').replace(/^\uFEFF/, ''));
assert.match(pointer.nonce, /^[a-f0-9]{32}$/); assert.equal(pointer.bundle, `C:\\ProgramData\\EnterpriseAgentP3-${pointer.nonce}`);
const receipt = JSON.parse(readFileSync(join(pointer.bundle, 'authority/owner-receipt.json'), 'utf8').replace(/^\uFEFF/, ''));
assert.equal(receipt.nonce, pointer.nonce); assert.equal(receipt.bundle, pointer.bundle);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const authority = join(pointer.bundle, 'authority');
assert.equal(existsSync(join(authority,'owner-verification.json')) || existsSync(join(pointer.bundle,'reports/result.json')),false,'Completed/attempted fixture must not be replayed');
const bridge = join(authority, 'scheduled-fixture-bridge.ps1'), verifier = join(authority, 'verify-agentuser-trial.ps1');
assert.equal(hash(bridge), receipt.applicationPins.bridge); assert.equal(hash(verifier), receipt.applicationPins.verifier);
const registry = new WorkspaceRegistry(join(authority, 'application-owners.sqlite'));
try {
  const lease = registry.acquire(join(pointer.bundle, 'workspace'), 'P3-application-' + pointer.nonce, 'P3-' + pointer.nonce);
  let result;
  try {
    result = await lease.runScheduledFixture({ bundle: pointer.bundle, nonce: pointer.nonce,
      bridgeSha256: receipt.applicationPins.bridge, verifierSha256: receipt.applicationPins.verifier }, new AbortController().signal);
  } catch (error) {
    // Preflight failure can release an empty lease. A recorded uncertain intent prevents release.
    try { lease.release(); } catch { /* retain uncertain ownership */ }
    throw error;
  }
  if (result.status === 'drained') lease.release();
  const report = { nonce: pointer.nonce, ...result, qualification: 'Application-to-fixed-AgentUser-suite only; no production command authorization.' };
  writeFileSync(join(authority, 'application-dispatch-result.json'), JSON.stringify(report, null, 2), { flag: 'wx' });
  if(result.status==='drained'){
    let guestObserverSha256;
    if(existsSync(join(pointer.bundle,'guest-network-target.json'))){
      const target=JSON.parse(readFileSync(join(pointer.bundle,'guest-network-target.json'),'utf8'));
      const worker=JSON.parse(readFileSync(join(pointer.bundle,'reports/guest-network-observations.json'),'utf8'));
      const events=await guestEvents(target);
      for(const phase of worker.outside.phases)assert.ok(events.some(event=>event.phase===phase));
      for(const phase of worker.inside.phases)assert.equal(events.filter(event=>event.phase===phase).length,0);
      const path=join(authority,'guest-observer-snapshot.json');
      writeFileSync(path,JSON.stringify({nonce:pointer.nonce,targetNonce:target.nonce,events,observedAt:new Date().toISOString()},null,2),{flag:'wx'});
      guestObserverSha256=hash(path);
    }
    assert.equal(backendFingerprint().sha256,implementation.sha256,'Backend changed during execution');
    writeFileSync(join(authority,'backend-execution-proof.json'),JSON.stringify({version:1,nonce:pointer.nonce,status:'native-fixed-plan-pass',
      implementation,nonElevated:true,planSha256:hash(join(authority,'execution-plan.json')),approvalSha256:hash(join(authority,'execution-approval.json')),
      ...(existsSync(join(authority,'../reports/guest-network-observations.json'))?{guestNetworkEvidenceSha256:hash(join(authority,'../reports/guest-network-observations.json'))}:{}),
      ...(guestObserverSha256?{guestObserverSha256}:{}),
      ownerVerificationSha256:hash(join(authority,'owner-verification.json')),observedAt:new Date().toISOString()},null,2),{flag:'wx'});
  }
  console.log(JSON.stringify(report, null, 2)); if (result.status !== 'drained') process.exitCode = 2;
} finally { registry.close(); }
