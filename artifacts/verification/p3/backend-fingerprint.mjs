import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
export function backendFingerprint(){
  const paths=['src/execution.ts','src/policy.ts','src/contracts.ts','dist/execution.js','dist/policy.js','package.json','package-lock.json',
    'tools/execution-helper/JobHost.cs','tools/execution-helper/mxc-v1.0.1/job-host.exe',
    'tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe','node_modules/better-sqlite3/prebuilds/win32-x64.node',
    ...['agentuser-run.mjs','agentuser-payload.mjs','agentuser-suite.mjs','agentuser-extended-payload.mjs','dispatch-control.mjs',
      'job-native-controller.mjs','job-parent-crash.mjs','scheduled-fixture-bridge.ps1','verify-agentuser-trial.ps1','run-application-dispatch.mjs',
      'backend-fingerprint.mjs','create-native-plan.mjs','launch-agentuser-task.ps1','prepare-application-dispatch.ps1',
      'guest-network-probes.mjs','wsl-network-fixture.py','start-approved-guest.ps1'].map(name=>'artifacts/verification/p3/'+name)].sort();
  const files=paths.map(path=>({path,sha256:createHash('sha256').update(readFileSync(resolve(path))).digest('hex')}));
  const runtime={node:process.version,platform:process.platform,arch:process.arch,nodeSha256:createHash('sha256').update(readFileSync(process.execPath)).digest('hex')};
  return {sha256:createHash('sha256').update(JSON.stringify({files,runtime})).digest('hex'),files,runtime};
}
