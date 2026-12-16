import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const root = 'C:\\ProgramData\\EnterpriseAgentA1-Worker-5a40820cf3924bf58d7009a7c99b9e99';
const workerSid = 'S-1-5-21-3134828727-3944188594-1380357927-1009';

export function runInstalledA2Fixture() {
  assert.equal(process.platform, 'win32');
  const system = process.env.SystemRoot;
  assert.ok(system);
  const identity = execFileSync(join(system,'System32','whoami.exe'), ['/user','/fo','csv','/nh'],
    {encoding:'utf8',timeout:5000,windowsHide:true});
  assert.equal(identity.match(/S-1-5-[0-9-]+/)?.[0],workerSid,'Run the fixed component under AgentUser');
  assert.ok(!lstatSync(root).isSymbolicLink());
  for (const [name,pin] of [
    ['contained-smoke-v4.mjs','144c99ec6c586c8db65e3443bccc4d1730d9803687d7ea8a38800b3ca793d022'],
    ['contained-manifest-v4.json','abbbaaa3dfe10b0e796b480018e6b8a7d046549f9f265a140d1ce8a6e68c819b'],
  ] as const) {
    const file = join(root,name), info = lstatSync(file);
    assert.ok(info.isFile() && !info.isSymbolicLink() && info.nlink === 1);
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),pin);
  }
  const result = JSON.parse(execFileSync(process.execPath,[join(root,'contained-smoke-v4.mjs')],{
    cwd:root,encoding:'utf8',timeout:60000,maxBuffer:65536,windowsHide:true,
  }));
  assert.equal(result.sid,workerSid);
  assert.deepEqual(result.checks,[
    {phase:'before',sourceSha256:'e1a894022d1a082987b87adecb623438c9e386d86b2b621cff4a5fe7fdf7edc8',checks:[false,false,false,true],exit:1},
    {phase:'after',sourceSha256:'ba1a531f581d2e6094e978ed6f7aca7a8d92eeb62c6e7ad73ee692f7f18bc772',checks:[true,true,true,true],exit:0},
  ]);
  assert.equal(result.lifecycle.length,2);
  assert.equal(result.lifecycle[0].event,'started');
  const drain = result.lifecycle[1];
  assert.equal(drain.event,'drained');
  assert.equal(drain.primaryExit,0);
  assert.equal(drain.activeProcesses,0);
  assert.equal(drain.cancelled,false);
  assert.equal(drain.timedOut,false);
  assert.equal(drain.coordinatorExited,false);
  return {status:'a2-live-fixture-passed',fixtureOnly:true,...result};
}
