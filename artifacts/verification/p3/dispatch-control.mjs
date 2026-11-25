// The worker can read this owner-written channel; contained tools must be denied the directory.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
export function observeDispatchControl(path, nonce, deadlineMs = 5000) {
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs < 50 || deadlineMs > 5000) throw new Error('Invalid coordinator observation deadline');
  const controller = new AbortController(); let epoch, sequence = -1, observed = performance.now();
  const check = () => {
    const bytes = readFileSync(path); if (bytes.length > 4096) throw new Error('Oversized coordinator record');
    const value = JSON.parse(bytes.toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).sort().join(',') !== 'active,epoch,expiresAt,nonce,sequence'
      || value.nonce !== nonce || value.active !== true || typeof value.epoch !== 'string' || !value.epoch
      || !Number.isSafeInteger(value.sequence) || value.sequence < 0 || !Number.isFinite(value.expiresAt)
      || value.expiresAt < Date.now() || value.expiresAt > Date.now() + 6000) throw new Error('Coordinator unavailable or revoked');
    if (epoch === undefined) epoch = value.epoch;
    if (value.epoch !== epoch || value.sequence < sequence) throw new Error('Coordinator identity changed');
    if (value.sequence > sequence) { sequence = value.sequence; observed = performance.now(); }
    if (performance.now() - observed > deadlineMs) throw new Error('Coordinator stopped renewing control');
  };
  check();
  const timer = setInterval(() => { try { check(); } catch { controller.abort(); } }, Math.min(100, deadlineMs));
  return { signal: controller.signal,
    assertActive() { if (controller.signal.aborted) throw new Error('Coordinator control lost'); check(); },
    close() { clearInterval(timer); } };
}
