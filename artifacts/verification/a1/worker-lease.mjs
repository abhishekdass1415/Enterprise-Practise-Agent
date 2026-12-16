import {readFileSync} from 'node:fs';

// The owner renews this lease in a directory the worker can only read.
export function leaseIsCurrent(file, nonce, epoch, now = Date.now()) {
  try {
    const lease = JSON.parse(readFileSync(file, 'utf8'));
    return lease.nonce === nonce && lease.epoch === epoch &&
      Number.isSafeInteger(lease.expiresAt) &&
      lease.expiresAt > now && lease.expiresAt <= now + 5000;
  } catch {
    return false;
  }
}
