import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';

test('current accepted Windows development baseline matches required native controls',()=>{
  assert.equal(process.platform,'win32');assert.equal(process.arch,'x64');
  const result=spawnSync(join(process.env['SystemRoot']!,'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile','-NonInteractive','-File',resolve('artifacts/verification/p3/verify-development-baseline.ps1')],
    {encoding:'utf8',windowsHide:true,timeout:20000});
  assert.ifError(result.error);assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout) as {status:string;checks:Record<string,boolean>};
  assert.equal(report.status,'accepted-development-baseline-match');assert.equal(Object.keys(report.checks).length,14);
  assert.ok(Object.values(report.checks).every(value=>value===true));
});
test('selected isolated-identity backend proof matches current code, approved plan, policy, native results and ownership',()=>{
  const result=spawnSync(process.execPath,[resolve('artifacts/verification/p3/verify-selected-backend.mjs')],
    {encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:1024*1024});
  assert.ifError(result.error);assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout) as {status:string};assert.equal(report.status,'selected-backend-proof-pass');
});