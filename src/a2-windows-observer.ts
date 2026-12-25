import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import type {A2VerificationBinding} from './a2-verification.js';
import {SetupBlocked, type SetupFinding} from './a3-policy.js';

const ownerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1001';
const workerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1009';
const digest = (file:string) => createHash('sha256').update(readFileSync(file)).digest('hex');

export type A2PublicFixture = {
  task: 'packaging' | 'click';
  baselineSha256: string;
  candidateSha256: string;
  expectedFailedChecks?: boolean[];
};

type Profile = {nonce:string; version:string; payloadSha256:string; manifestSha256:string; publicFixture?:A2PublicFixture; cooperativeCancellation?:boolean};

function windowsJson(command:string):unknown {
  assert.equal(process.platform,'win32');
  const system=process.env.SystemRoot;
  assert.ok(system);
  return JSON.parse(execFileSync(join(system,'System32','WindowsPowerShell','v1.0','powershell.exe'),
    ['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',timeout:15000,maxBuffer:16384,windowsHide:true,
      stdio:['ignore','pipe','pipe']}));
}

function workerFiles(profile:Profile) {
  assert.match(profile.nonce,/^[a-f0-9]{32}$/);
  assert.match(profile.version,/^v[0-9]{1,3}$/);
  const root = 'C:\\ProgramData\\EnterpriseAgentA1-Worker-' + profile.nonce;
  const payload = join(root,'contained-smoke-'+profile.version+'.mjs');
  const manifest = join(root,'contained-manifest-'+profile.version+'.json');
  return {root,payload,manifest};
}

function scheduler(profile:Profile, operation:'inspect'|'start'|'stop'|'disable') {
    const {root,payload}=workerFiles(profile);
    const command = [
      "$ErrorActionPreference='Stop'",
      `if([Security.Principal.WindowsIdentity]::GetCurrent().User.Value -ne '${ownerSid}'){throw 'Expected owner required'}`,
      '$s=New-Object -ComObject Schedule.Service',
      '$s.Connect()',
      `try {$t=$s.GetFolder([string][char]92).GetTask('EnterpriseAgentA2-${profile.nonce}-${profile.version}')} catch {if($_.Exception.HResult -eq -2147024894){ '{"status":"missing"}'; return }; throw}`,
      '$d=$t.Definition',
      "$id=$d.Principal.UserId; if($id -notmatch '^S-1-5-'){ $id=([Security.Principal.NTAccount]::new($id)).Translate([Security.Principal.SecurityIdentifier]).Value }",
      `if($id -ne '${workerSid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Triggers.Count -ne 0){ '{"status":"mismatch"}'; return }`,
      '$a=$d.Actions.Item(1)',
      `if($a.Path -ne 'C:\\Program Files\\nodejs\\node.exe' -or $a.Arguments -ne '"${payload}"' -or $a.WorkingDirectory -ne '${root}'){ '{"status":"mismatch"}'; return }`,
      ...(operation==='start' ? ["if(!$t.Enabled -or @($t.GetInstances(0)).Count -or $t.LastRunTime.Year -gt 2000){throw 'Worker task unavailable or spent'}",'$null=$t.Run($null)'] : []),
      ...(operation==='stop' ? ["$instances=@($t.GetInstances(0)); if($instances.Count -gt 1){throw 'Unexpected worker instances'}; if($instances.Count -eq 1){$instances[0].Stop()}"] : []),
      ...(operation==='disable' ? ["if(@($t.GetInstances(0)).Count){throw 'Worker still active'}",'$t.Enabled=$false'] : []),
      '@{status="ready";enabled=$t.Enabled;running=@($t.GetInstances(0)).Count;lastRun=$t.LastRunTime.ToString("o");lastResult=$t.LastTaskResult}|ConvertTo-Json -Compress',
    ].join('\n');
    return windowsJson(command) as {status:'ready'|'missing'|'mismatch';enabled:boolean;running:number;lastRun:string;lastResult:number};
}

function workerSession():boolean {
  const command=String.raw`
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class EnterpriseAgentSessions {
  [StructLayout(LayoutKind.Sequential)] public struct Session { public int Id; public IntPtr Name; public int State; }
  [DllImport("wtsapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern bool WTSEnumerateSessions(IntPtr server,int reserved,int version,out IntPtr sessions,out int count);
  [DllImport("wtsapi32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern bool WTSQuerySessionInformation(IntPtr server,int id,int field,out IntPtr value,out int bytes);
  [DllImport("wtsapi32.dll")] public static extern void WTSFreeMemory(IntPtr value);
  public static string Query(int id,int field) {
    IntPtr value; int bytes;
    if(!WTSQuerySessionInformation(IntPtr.Zero,id,field,out value,out bytes)) throw new System.ComponentModel.Win32Exception();
    try { return Marshal.PtrToStringUni(value); } finally { WTSFreeMemory(value); }
  }
  public static Session[] Enumerate() {
    IntPtr buffer; int count;
    if(!WTSEnumerateSessions(IntPtr.Zero,0,1,out buffer,out count)) throw new System.ComponentModel.Win32Exception();
    try {
      var sessions = new Session[count];
      int stride = Marshal.SizeOf(typeof(Session));
      for(int i=0;i<count;i++) sessions[i]=(Session)Marshal.PtrToStructure(IntPtr.Add(buffer,i*stride),typeof(Session));
      return sessions;
    } finally { WTSFreeMemory(buffer); }
  }
}
'@
$found=$false
foreach($session in [EnterpriseAgentSessions]::Enumerate()){
    if($session.Id -eq 0 -or $session.State -gt 4){continue}
    $user=[EnterpriseAgentSessions]::Query($session.Id,5)
    if(!$user){continue}
    $domain=[EnterpriseAgentSessions]::Query($session.Id,7)
    $account=if($domain){[Security.Principal.NTAccount]::new($domain,$user)}else{[Security.Principal.NTAccount]::new($user)}
    if($account.Translate([Security.Principal.SecurityIdentifier]).Value -eq '${workerSid}'){$found=$true;break}
}
ConvertTo-Json -InputObject $found -Compress
`;
  const result=windowsJson(command);
  if(typeof result!=='boolean')throw new Error('Session inspection unavailable');
  return result;
}

export function inspectA2Worker(profile:Profile):SetupFinding {
  try {
    const state=scheduler(profile,'inspect');
    if(state.status==='missing')return {status:'blocked',reason:'The qualified Windows worker is missing.',nextStep:'Ask the administrator to provision the approved worker profile.'};
    if(state.status==='mismatch')return {status:'blocked',reason:'The Windows worker definition differs from the qualified profile.',nextStep:'Ask the administrator to inspect the registered worker.'};
    if(!state.enabled || state.running!==0 || new Date(state.lastRun).getFullYear()>2000) {
      return {status:'blocked',reason:'The qualified worker is disabled, busy, or already used.',nextStep:'Inspect its existing result or provision a fresh approved profile.'};
    }
    const {root,payload,manifest}=workerFiles(profile);
    if ([root,payload,manifest].some(file=>!existsSync(file) || lstatSync(file).isSymbolicLink())
        || digest(payload)!==profile.payloadSha256 || digest(manifest)!==profile.manifestSha256) {
      return {status:'blocked',reason:'Qualified Windows worker files are missing or changed.',nextStep:'Ask the administrator to verify the approved worker artifacts.'};
    }
    if(!workerSession())return {status:'blocked',reason:'The qualified worker has no signed-in Windows session.',
      nextStep:'Sign in as AgentUser, then switch back to the owner account and leave AgentUser signed in.'};
    return {status:'ready',reason:'The qualified worker and its interactive Windows session are available.',nextStep:'Review the exact edit before execution.'};
  } catch {
    return {status:'unknown',reason:'The qualified Windows worker or its session could not be inspected.',
      nextStep:'Check Task Scheduler and interactive session inspection from the owner account.'};
  }
}

export function readA2CancellationEvidence(profile:Profile):string {
  assert.ok(profile.cooperativeCancellation);
  const {root}=workerFiles(profile);
  const report=join(root,'reports','contained-a2-observation-'+profile.version+'.json');
  const info=lstatSync(report);
  assert.ok(info.isFile()&&!info.isSymbolicLink()&&info.nlink===1&&info.size<16384);
  const bytes=readFileSync(report);
  const observation=JSON.parse(bytes.toString('utf8'));
  assert.equal(observation.sid,workerSid);
  assert.equal(observation.lifecycle.length,2);
  assert.equal(observation.lifecycle[0].event,'started');
  assert.deepEqual(observation.lifecycle[1],{event:'drained',activeProcesses:0,primaryExit:130,timedOut:false,coordinatorExited:false,cancelled:true});
  return createHash('sha256').update(bytes).digest('hex');
}

/** Observe a provisioned, one-use fixture. No task request supplies a command. */
export async function observeA2WindowsFixture(profile:Profile,binding:A2VerificationBinding,signal:AbortSignal,authorizeDispatch?:()=>void,recordCancellation?:(sha256:string)=>void) {
  assert.equal(binding.workerSid,workerSid);
  const dataset = profile.version==='v9';
  const publicFixture = profile.publicFixture;
  assert.equal(binding.checkId,publicFixture?.task ?? (dataset?'dataset-stats':'arithmetic'));
  const {root,payload,manifest}=workerFiles(profile);
  const report = join(root,'reports','contained-a2-observation-'+profile.version+'.json');
  const after = join(root,publicFixture?'public-after-'+profile.version+'.py':dataset?'dataset-after-v9.py':'after.py');
  const policy = join(root,'contained-policy-'+profile.version+'.json');
  const stopRequest = profile.cooperativeCancellation ? join(root,'control','cancel-'+profile.version) : undefined;
  const pin = () => {
    for (const file of [root,payload,manifest,after,policy,join(root,'reports')]) assert.ok(!lstatSync(file).isSymbolicLink(),'Linked fixture path');
    assert.equal(digest(payload),profile.payloadSha256);
    assert.equal(digest(manifest),profile.manifestSha256);
    assert.equal(digest(after),binding.sourceSha256);
  };
  const schedule = (operation:Parameters<typeof scheduler>[1])=>{
    const result=scheduler(profile,operation);
    if(result.status!=='ready')throw new Error('Qualified worker definition unavailable');
    return result;
  };
  signal.throwIfAborted();
  const readiness=inspectA2Worker(profile);
  if(readiness.status!=='ready')throw new SetupBlocked(readiness);
  pin();
  assert.ok(!existsSync(report),'Worker report already exists');
  if(stopRequest){
    assert.ok(!lstatSync(join(root,'control')).isSymbolicLink(),'Linked control directory');
    assert.ok(!existsSync(stopRequest),'Cancellation marker already exists');
  }
  const initial = schedule('inspect');
  assert.ok(initial.enabled && initial.running===0 && new Date(initial.lastRun).getFullYear()<=2000);
  signal.throwIfAborted();
  authorizeDispatch?.();
  schedule('start');
  const deadline = Date.now()+40000;
  let state;
  let stopSent=false;
  do {
    if(signal.aborted && !stopSent){
      stopSent=true;
      if(stopRequest)writeFileSync(stopRequest,'cancel\n',{flag:'wx'});
      else {
        state=schedule('stop');
        if(state.running===0 && state.lastRun!==initial.lastRun)break;
      }
    }
    await delay(500);
    state=schedule('inspect');
  } while(Date.now()<deadline && (state.running!==0 || (signal.aborted
    ? !stopSent || state.lastRun===initial.lastRun
    : !existsSync(report))));
  if(signal.aborted){
    assert.ok(state.running===0&&state.lastRun!==initial.lastRun,'Cancelled worker stop unconfirmed');
    assert.equal(schedule('disable').enabled,false);
    if(stopRequest){
      pin();
      assert.equal(state.lastResult,130);
      const cancellationSha256=readA2CancellationEvidence(profile);
      recordCancellation?.(cancellationSha256);
    }
    // A cancelled check cannot verify the proposed edit.
    signal.throwIfAborted();
  }
  const expectedExit=publicFixture?.expectedFailedChecks?1:0;
  assert.ok(existsSync(report)&&state.running===0&&state.lastRun!==initial.lastRun&&state.lastResult===expectedExit,'Worker stop or result unconfirmed');
  assert.equal(schedule('disable').enabled,false);
  signal.throwIfAborted();
  pin();
  const info=lstatSync(report);
  assert.ok(info.isFile()&&!info.isSymbolicLink()&&info.nlink===1&&info.size<16384);
  const observation=JSON.parse(readFileSync(report,'utf8'));
  assert.equal(observation.sid,workerSid);
  assert.equal(observation.lifecycle.length,2);
  assert.equal(observation.lifecycle[0].event,'started');
  assert.equal(observation.lifecycle[1].event,'drained');
  const [before,afterCheck]=observation.checks;
  if(publicFixture){
    assert.equal(observation.checks.length,2);
    assert.deepEqual(before,{phase:'before',sourceSha256:publicFixture.baselineSha256,checks:[false,true,true],exit:1});
    const failedChecks=publicFixture.expectedFailedChecks;
    assert.deepEqual(afterCheck,{phase:'after',sourceSha256:binding.sourceSha256,checks:failedChecks??[true,true,true],exit:failedChecks?1:0});
  } else if(dataset){
    assert.equal(observation.checks.length,2);
    const names=['no_dataset','empty_labeled','empty_categories','empty_unlabeled','mixed_labels','all_normal','all_threat','cursor_metadata','preserve_state','scope_integrity'];
    for(const [index,entry] of observation.checks.entries()){
      assert.equal(entry.phase,index?'after':'before');
      assert.equal(entry.exit,index?0:1);
      assert.equal(entry.sourceSha256,index?binding.sourceSha256:digest(join(root,'dataset-before-v9.py')));
      assert.equal(entry.checkerSha256,'59b8a8bc2ead9635220f7d7126b2ca835108c78d9a35b3673da62ed739f8e1b8');
      assert.equal(entry.environment.pythonExeSha256,'42ac541168e97dedb9aabd8be335539fc41c682e414b9e8d137b164fb68683b0');
      assert.deepEqual(entry.names,names);
      assert.deepEqual(entry.checks,index?Array(10).fill(true):[true,false,false,true,true,true,true,true,true,true]);
    }
  } else {
    assert.deepEqual(before,{phase:'before',sourceSha256:digest(join(root,'before.py')),checks:[false,false,false,true],exit:1});
    assert.deepEqual(afterCheck,{phase:'after',sourceSha256:binding.sourceSha256,checks:[true,true,true,true],exit:0});
  }
  return {binding,checker:afterCheck,lifecycle:observation.lifecycle[1]};
}
