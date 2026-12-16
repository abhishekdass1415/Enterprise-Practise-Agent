import {openSync, closeSync, fstatSync, fsyncSync, readSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID, verify, type KeyObject} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {alphaFingerprint} from './alpha-plan.js';
import type {A2VerificationBinding} from './a2-verification.js';

// These directories are supplied by the trusted host. Windows provisioning
// must protect requests from the worker and responses from repository code.
export function createA2WorkerClient(directories: {requests:string; responses:string}, evidenceKey: KeyObject) {
  function publish(file: string, body: unknown) {
    const temporary = file + '.next';
    const handle = openSync(temporary, 'wx');
    try {
      writeFileSync(handle, JSON.stringify(body));
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
    renameSync(temporary,file);
  }
  return {
    evidenceKey,
    async verify(binding: A2VerificationBinding, isolatedRoot: string, signal: AbortSignal) {
      signal.throwIfAborted();
      const requestId = randomUUID();
      const fingerprint = alphaFingerprint(binding);
      const request = join(directories.requests, requestId + '.json');
      const response = join(directories.responses, requestId + '.json');
      publish(request, {kind:'a2-check-request-v1', requestId, binding, isolatedRoot});
      const deadline = AbortSignal.any([signal, AbortSignal.timeout(60000)]);
      try {
        for (;;) {
          deadline.throwIfAborted();
          let bytes: Buffer;
          let handle: number;
          try {
            handle = openSync(response, 'r');
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
            await delay(100, undefined, {signal:deadline});
            continue;
          }
          try {
            const info = fstatSync(handle);
            if (!info.isFile() || info.size > 32768 || info.nlink !== 1) throw new Error('Invalid A2 worker response file');
            bytes = Buffer.alloc(info.size+1);
            const count = readSync(handle, bytes, 0, bytes.length, 0);
            if (count !== info.size) throw new Error('A2 worker response changed');
            bytes = bytes.subarray(0,count);
          } finally {
            closeSync(handle);
          }
          const record = JSON.parse(bytes.toString('utf8'));
          if (record.kind !== 'a2-check-response-v1' || record.requestId !== requestId ||
              record.bindingFingerprint !== fingerprint || typeof record.payload !== 'string' ||
              typeof record.signature !== 'string') throw new Error('A2 worker response does not match the request');
          const payload = Buffer.from(record.payload,'base64');
          const signature = Buffer.from(record.signature,'base64');
          if (payload.length > 16384 || signature.length !== 64 ||
              !verify(null,payload,evidenceKey,signature)) throw new Error('Invalid A2 worker response signature');
          const signed = JSON.parse(payload.toString('utf8'));
          if (signed.requestId !== requestId || signed.bindingFingerprint !== fingerprint) {
            throw new Error('Signed A2 worker evidence is from a different request');
          }
          deadline.throwIfAborted();
          return {payload,signature};
        }
      } catch (error) {
        publish(join(directories.requests, requestId + '.stop.json'), {requestId});
        throw error;
      }
    },
  };
}
