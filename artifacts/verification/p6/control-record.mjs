import fs from 'node:fs';
// Shared worker validator permits at most six seconds ahead. Renew every second with four seconds of validity.
export function controlRecord(nonce, epoch, sequence, active) {
  return { nonce, epoch, sequence, active, expiresAt: Date.now() + 4000 };
}
export function validPriorControl(prior, next, now = Date.now()) {
  return prior && Object.keys(prior).sort().join(',') === 'active,epoch,expiresAt,nonce,sequence'
    && prior.nonce === next.nonce && prior.epoch === next.epoch && prior.active === next.active
    && Number.isSafeInteger(prior.sequence) && prior.sequence >= 1 && prior.sequence <= next.sequence
    && Number.isSafeInteger(prior.expiresAt) && prior.expiresAt > now + 1000 && prior.expiresAt <= now + 4000;
}
export function renewControl(file, next) {
  const temporary = file + '.next';
  fs.writeFileSync(temporary, JSON.stringify(next));
  try { fs.renameSync(temporary, file); return true; }
  catch (error) {
    // Same rule as P5: a reader lock may defer publication, never extend an old lease or ignore revocation.
    if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code)) throw error;
    const prior = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!validPriorControl(prior, next)) throw error;
    return false; // The next scheduled heartbeat tries again; expiry still stops the worker.
  }
}
