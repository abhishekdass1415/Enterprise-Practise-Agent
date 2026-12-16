import assert from 'node:assert/strict';
import {openSync, closeSync, writeFileSync, fsyncSync, readFileSync} from 'node:fs';

// Each action has a durable intent before dispatch and a separate completion
// record after the worker and scheduler observations agree.
export function recordOnce(path, record) {
  const fd = openSync(path, 'wx');
  try {
    writeFileSync(fd, JSON.stringify(record));
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

function readOptional(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export function readActionLedger(directory, scopeFingerprint, actions) {
  return actions.map((id, index) => {
    const prefix = directory + '/action-' + index;
    const intent = readOptional(prefix + '-intent.json');
    const result = readOptional(prefix + '-result.json');
    for (const record of [intent, result].filter(Boolean)) {
      assert.equal(record.scopeFingerprint, scopeFingerprint);
      assert.equal(record.id, id);
    }
    if (!intent && !result) return {id, state:'not-started'};
    if (intent && result && result.state === 'finished' && result.runningInstances === 0) {
      return {id, state:'completed'};
    }
    return {id, state:'uncertain'};
  });
}
