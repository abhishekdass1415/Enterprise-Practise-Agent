import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const python=path.resolve('.genesis/local/p7/dataset-test-environment/python/python.exe');
if(createHash('sha256').update(fs.readFileSync(python)).digest('hex')!=='42ac541168e97dedb9aabd8be335539fc41c682e414b9e8d137b164fb68683b0')throw new Error('Approved isolated interpreter unavailable; no fallback');
const r=spawnSync(python,['-I','-S','-B',path.resolve('artifacts/verification/p7/solo-stats-check.test.py')],{stdio:'inherit',windowsHide:true,timeout:30000});
if(r.error)throw r.error;process.exitCode=r.status??2;
