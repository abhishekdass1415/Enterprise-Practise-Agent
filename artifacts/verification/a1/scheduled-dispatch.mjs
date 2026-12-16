import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {alphaFingerprint} from '../../../dist/alpha-plan.js';
import {checkAlphaResume} from '../../../dist/alpha-handoff.js';

const workerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1009';
const executable = 'C:\\Program Files\\nodejs\\node.exe';

export function fixedWorkerDispatcher({nonce, payloadSha256, leaseModuleSha256}) {
  assert.match(nonce, /^[a-f0-9]{32}$/);
  assert.match(payloadSha256, /^[a-f0-9]{64}$/i);
  assert.match(leaseModuleSha256, /^[a-f0-9]{64}$/i);
  const bundle = 'C:\\ProgramData\\EnterpriseAgentA1-Worker-' + nonce;
  const task = 'EnterpriseAgentA1-' + nonce;
  const payload = join(bundle, 'agentuser-worker.mjs');
  const action = alphaFingerprint({task, workerSid, executable, payloadSha256, leaseModuleSha256});

  function invoke(start) {
    for (const [file, expected] of [[payload, payloadSha256], [join(bundle, 'worker-lease.mjs'), leaseModuleSha256]]) {
      const info = lstatSync(file);
      assert.ok(info.isFile() && !info.isSymbolicLink() && info.nlink === 1, 'Unexpected worker file');
      assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), expected.toLowerCase());
    }
    const script = [
      "$ErrorActionPreference='Stop'",
      '$service=New-Object -ComObject Schedule.Service',
      '$service.Connect()',
      `$t=$service.GetFolder([string][char]92).GetTask('${task}')`,
      '$d=$t.Definition',
      "$id=$d.Principal.UserId; if($id -notmatch '^S-1-5-'){ $id=([Security.Principal.NTAccount]::new($id)).Translate([Security.Principal.SecurityIdentifier]).Value }",
      `if($id -ne '${workerSid}' -or $d.Principal.LogonType -ne 3 -or $d.Principal.RunLevel -ne 0 -or $d.Actions.Count -ne 1 -or $d.Triggers.Count -ne 0){throw 'Unexpected scheduled worker definition'}`,
      '$a=$d.Actions.Item(1)',
      `if($a.Path -ne '${executable}' -or $a.Arguments -ne '"${payload}"' -or $a.WorkingDirectory -ne '${bundle}'){throw 'Unexpected scheduled worker action'}`,
      ...(start ? [
        "if(!$t.Enabled -or @($t.GetInstances(0)).Count -or $t.LastRunTime.Year -gt 2000){throw 'Fixture is unavailable or has already run'}",
        '$null=$t.Run($null)',
      ] : []),
      '@{enabled=$t.Enabled;running=@($t.GetInstances(0)).Count;lastRun=$t.LastRunTime.ToString("o")} | ConvertTo-Json -Compress',
    ].join('\n');
    return JSON.parse(execFileSync(join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
      ['-NoProfile', '-NonInteractive', '-Command', script], {encoding:'utf8', timeout:10000, windowsHide:true}));
  }
  return {
    action,
    inspect: () => invoke(false),
    dispatchFirst: (request, checkHandoff) => {
      const review = checkHandoff(request);
      assert.equal(review.scope.actions[0], action, 'Approval does not cover this first worker');
      return invoke(true);
    },
    dispatchResume: (original, inspection, checkHandoff) => {
      const review = checkAlphaResume(original, inspection, checkHandoff);
      assert.deepEqual(review.scope.actions, [action], 'Resume approval does not cover this worker');
      return invoke(true);
    },
  };
}
