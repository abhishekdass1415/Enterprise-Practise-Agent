import fs from 'node:fs';
import { inspectRepositoryInterruption, requestRepositoryResume } from '../../../dist/repository-recovery.js';
const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== '--resume')) throw new Error('Use read-only inspection or explicit --resume');
const pointer = JSON.parse(fs.readFileSync('.genesis/local/p5-negative-runner.json', 'utf8').replace(/^\uFEFF/, ''));
try { console.log(JSON.stringify(args[0] === '--resume' ? requestRepositoryResume(pointer.bundle) : inspectRepositoryInterruption(pointer.bundle), null, 2)); }
catch (error) { console.error(JSON.stringify({ status: 'recovery-blocked-no-replay', reason: String(error.message) })); process.exitCode = 2; }
