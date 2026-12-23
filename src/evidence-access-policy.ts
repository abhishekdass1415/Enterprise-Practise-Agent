import {win32} from 'node:path';
import type {EvidenceRetentionPolicy} from './evidence-retention.js';

export type EvidenceAccessPolicy = {
  inspect: boolean;
  export: boolean;
  operatorSids: readonly string[];
  stateRoots: readonly string[];
  exportRoots: readonly string[];
  retention: EvidenceRetentionPolicy;
};

const denyEvidenceAccess: EvidenceAccessPolicy = {
  inspect: false,
  export: false,
  operatorSids: [],
  stateRoots: [],
  exportRoots: [],
  retention: {days: null, hold: false},
};

function boundedList(value: unknown, valid: (entry: string) => boolean): value is string[] {
  return Array.isArray(value) && value.length <= 32
    && value.every(entry => typeof entry === 'string' && valid(entry));
}

function validRoot(root: string): boolean {
  return root.length <= 1024 && /^[a-z]:\\[^\\]/i.test(root)
    && !/[<>:"/|?*\x00-\x1f]/.test(root.slice(2))
    && !root.split('\\').slice(1).some(part => !part || /[. ]$/.test(part))
    && win32.normalize(root) === root;
}

/** Older organization policies grant no evidence access until explicitly amended. */
export function parseEvidenceAccessPolicy(value: unknown): EvidenceAccessPolicy {
  if (value === undefined) return structuredClone(denyEvidenceAccess);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid evidence access policy');
  const {inspect, export: exportAllowed, operatorSids, stateRoots, exportRoots, retentionDays, hold} =
    value as Record<string, unknown>;
  if (Object.keys(value).sort().join(',') !== 'export,exportRoots,hold,inspect,operatorSids,retentionDays,stateRoots'
      || typeof inspect !== 'boolean' || typeof exportAllowed !== 'boolean' || typeof hold !== 'boolean'
      || !boundedList(operatorSids, sid => /^S-1-5-21(?:-[0-9]{1,10}){4}$/.test(sid))
      || !boundedList(stateRoots, validRoot) || !boundedList(exportRoots, validRoot)
      || (inspect && (!operatorSids.length || !stateRoots.length))
      || (exportAllowed && (!inspect || !exportRoots.length))
      || (retentionDays !== null && (typeof retentionDays !== 'number'
        || !Number.isSafeInteger(retentionDays) || retentionDays < 1 || retentionDays > 36_500))) {
    throw new Error('Invalid evidence access policy');
  }
  return {inspect, export: exportAllowed, operatorSids: [...operatorSids], stateRoots: [...stateRoots],
    exportRoots: [...exportRoots], retention: {days: retentionDays, hold}};
}
