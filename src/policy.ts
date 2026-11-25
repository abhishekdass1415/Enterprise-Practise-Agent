import type { FixtureAction, Snapshot } from './contracts.js';
import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';

type NativeBinding = { nonce: string; workspaceKey: string; workspaceRoot: string; session: string; task: string;
  manifestSha256: string; bridgeSha256: string; verifierSha256: string; executorSha256: string; policyModuleSha256: string; workerSid: string; ownerSid: string; repository: string };
// Loads only application-owned records. No request/model field can act as an approval.
export function nativeQualificationPermission(authority: string, binding: NativeBinding): string {
  const read = (name: string): { bytes: Buffer; value: Record<string, unknown> } => {
    const bytes=readFileSync(join(authority,name)); if(bytes.length>16384)throw new Error('Oversized permission record');
    const value: unknown=JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));
    if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid permission record');
    return {bytes,value:value as Record<string,unknown>};
  };
  const plan=read('execution-plan.json'), approval=read('execution-approval.json');
  const policySha256=qualificationPolicy(join(authority,'qualification-policy.json'),binding.nonce);
  const expected={version:1,purpose:'fixed-native-qualification',nonce:binding.nonce,workspaceKey:binding.workspaceKey,
    workspaceRoot:binding.workspaceRoot,session:binding.session,task:binding.task,manifestSha256:binding.manifestSha256,
    bridgeSha256:binding.bridgeSha256,verifierSha256:binding.verifierSha256,workerSid:binding.workerSid,policySha256,
    executorSha256:binding.executorSha256,policyModuleSha256:binding.policyModuleSha256,
    nativeWritableRoots:[binding.workspaceRoot],nativeDeniedRoots:[authority,join(authority,'..','control'),join(authority,'..','reports'),binding.repository],network:'deny-all'};
  if(Object.keys(plan.value).sort().join(',')!==Object.keys(expected).sort().join(',')
    || Object.entries(expected).some(([key,value])=>JSON.stringify(plan.value[key])!==JSON.stringify(value)))throw new Error('Native plan scope or revision changed');
  const digest=createHash('sha256').update(plan.bytes).digest('hex'), a=approval.value;
  if(Object.keys(a).sort().join(',')!=='approvedAt,approverSid,nonce,planSha256,source,version' || a['version']!==1
    || a['source']!=='interactive-administrator' || a['nonce']!==binding.nonce || a['planSha256']!==digest
    || a['approverSid']!==binding.ownerSid || typeof a['approvedAt']!=='string' || !Number.isFinite(Date.parse(a['approvedAt'])))throw new Error('Current native plan has no matching human approval');
  return createHash('sha256').update(plan.bytes).update(approval.bytes).digest('hex');
}

// Protected operator configuration for one fixed qualification suite, never a production permit.
export function qualificationPolicy(path: string, nonce: string): string {
  const bytes = readFileSync(path);
  if (bytes.length > 16384) throw new Error('Qualification policy too large');
  const value: unknown = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid qualification policy');
  const policy = value as Record<string, unknown>;
  if (Object.keys(policy).sort().join(',') !== 'allow,nonce,purpose,revision' || policy['purpose'] !== 'fixed-native-qualification'
    || policy['nonce'] !== nonce || !/^[a-f0-9]{32}$/.test(nonce) || typeof policy['revision'] !== 'string'
    || !policy['revision'].trim() || policy['revision'].length > 128) throw new Error('Qualification policy scope mismatch');
  if (policy['allow'] !== true) throw new Error('Enterprise policy denies qualification');
  return createHash('sha256').update(bytes).digest('hex');
}

export type FixturePolicy = { allowFixtureChecks: boolean; sanitizationAvailable: boolean };
export function requirePermit(state: Snapshot, action: FixtureAction, policy: FixturePolicy): void {
  if (!policy.sanitizationAvailable) throw new Error('Required sanitization control unavailable');
  if (!policy.allowFixtureChecks) throw new Error('Enterprise policy denies fixture checks');
  if (state.mode !== 'fixture' || action.kind !== 'fixture-check') throw new Error('Real tools disabled');
  if (state.phase !== 'executing' || !state.plan) throw new Error('Execution is not approved');
  const approval = state.approvals.find(a => a.revision === state.plan?.revision);
  if (!approval || approval.source !== 'human-ui' || JSON.stringify(approval.scope) !== JSON.stringify(state.plan.scope)) {
    throw new Error('Current plan has no applicable human approval');
  }
}
export function productionReadiness(): { status: 'blocked'; reason: string } {
  return { status: 'blocked', reason: 'General repository execution is not enabled in this qualification build. Fixed demos require their own protected setup and approval. No fallback or download.' };
}

// Preflight only: root must come from the application-owned fixture plan, never model/repository text.
// The qualified OS boundary must still enforce file access when this is used by a native worker.
export function localSqliteFixtureTarget(root: string, proposed: unknown): string {
  if (typeof proposed !== 'string' || proposed.length > 4096 || proposed.includes('\0')) throw new Error('Unapproved SQLite fixture target');
  const canonical = realpathSync(root), expected = join(canonical, 'fixture.sqlite');
  if (canonical.toLowerCase() !== resolve(root).toLowerCase() || lstatSync(root).isSymbolicLink() || !lstatSync(root).isDirectory()
    || resolve(proposed).toLowerCase() !== expected.toLowerCase()) throw new Error('Unapproved SQLite fixture target');
  const info = lstatSync(expected);
  if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1 || info.size > 1048576) throw new Error('Unsupported SQLite fixture file');
  return expected;
}
