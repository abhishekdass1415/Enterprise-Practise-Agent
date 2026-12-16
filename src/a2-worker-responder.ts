import {closeSync, fstatSync, fsyncSync, openSync, readSync, renameSync, writeFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import type {KeyObject} from 'node:crypto';
import {alphaFingerprint} from './alpha-plan.js';
import {signA2WorkerObservation, type A2VerificationBinding} from './a2-verification.js';

type Observation = Parameters<typeof signA2WorkerObservation>[1];

export async function respondToA2Check(
  directories: {requests:string; responses:string},
  requestId: string,
  expected: {binding:A2VerificationBinding; isolatedRoot:string},
  observe: () => Promise<Observation>,
  signingKey: KeyObject,
) {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(requestId)) throw new Error('Invalid worker request identity');
  const file = join(directories.requests,requestId + '.json');
  const stop = join(directories.requests,requestId + '.stop.json');
  const descriptor = openSync(file,'r');
  let request;
  try {
    const info = fstatSync(descriptor);
    if (!info.isFile() || info.nlink !== 1 || info.size > 16384) throw new Error('Invalid worker request file');
    const bytes = Buffer.alloc(info.size + 1);
    const count = readSync(descriptor,bytes,0,bytes.length,0);
    if (count !== info.size) throw new Error('Worker request changed during read');
    request = JSON.parse(bytes.subarray(0,count).toString('utf8'));
  } finally {
    closeSync(descriptor);
  }
  const fingerprint = alphaFingerprint(expected.binding);
  if (request.kind !== 'a2-check-request-v1' || request.requestId !== requestId ||
      request.isolatedRoot !== expected.isolatedRoot || alphaFingerprint(request.binding) !== fingerprint) {
    throw new Error('Worker request does not match approved check');
  }
  if (existsSync(stop)) throw new Error('Worker request cancelled');
  const output = join(directories.responses,requestId + '.json');
  // Preserve a claim if the observer fails so a restart cannot replay it.
  const claim = openSync(output + '.intent','wx');
  try { fsyncSync(claim); } finally { closeSync(claim); }
  if (existsSync(stop)) throw new Error('Worker request cancelled');
  const observation = await observe();
  if (existsSync(stop)) throw new Error('Worker request cancelled');
  const evidence = signA2WorkerObservation(expected.binding,observation,signingKey,requestId);
  const tmp = output + '.next';
  const handle = openSync(tmp,'wx');
  try {
    writeFileSync(handle,JSON.stringify({kind:'a2-check-response-v1',requestId,bindingFingerprint:fingerprint,
      payload:evidence.payload.toString('base64'),signature:evidence.signature.toString('base64')}));
    fsyncSync(handle);
  } finally {
    closeSync(handle);
  }
  renameSync(tmp,output);
}
