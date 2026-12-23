import {isIP} from 'node:net';

export type DocumentationSource = Readonly<{id: string; url: string}>;

const sourceId = /^[a-z][a-z0-9-]{0,47}$/;
const dnsHostname = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function documentationSourceId(value: unknown): value is string {
  return typeof value === 'string' && sourceId.test(value);
}

function canonicalDocumentationUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048 || !value.startsWith('https://') || /[?#]/.test(value)) return false;
  const url = URL.parse(value);
  if (!url || url.href !== value || url.username || url.password || url.port || url.search || url.hash
      || !/^[a-zA-Z0-9/._~-]+$/.test(url.pathname)) return false;
  // The retrieval layer must independently validate the resolved address before connecting.
  return url.hostname.length <= 253 && dnsHostname.test(url.hostname) && isIP(url.hostname) === 0
    && !/(?:^|\.)(?:localhost|local|internal|invalid|test|onion|home\.arpa)$/.test(url.hostname);
}

/** A missing source list keeps documentation retrieval disabled for older policies. */
export function parseDocumentationSources(value: unknown): readonly DocumentationSource[] {
  if (value === undefined) return Object.freeze([]);
  if (!Array.isArray(value) || value.length > 32) throw new Error('Invalid approved documentation sources');
  const ids = new Set<string>();
  const urls = new Set<string>();
  const sources: DocumentationSource[] = [];
  for (const entry of value as unknown[]) {
    if (!entry || typeof entry !== 'object' || Object.keys(entry).sort().join(',') !== 'id,url') {
      throw new Error('Invalid approved documentation source');
    }
    const {id, url} = entry as Record<string, unknown>;
    if (!documentationSourceId(id) || !canonicalDocumentationUrl(url) || ids.has(id) || urls.has(url)) {
      throw new Error('Invalid or duplicate approved documentation source');
    }
    ids.add(id);
    urls.add(url);
    sources.push(Object.freeze({id, url}));
  }
  return Object.freeze(sources.sort((a, b) => a.id < b.id ? -1 : 1));
}

export function requireDocumentationSource(sources: readonly DocumentationSource[], id: unknown): DocumentationSource {
  const selected = documentationSourceId(id) && sources.find(source => source.id === id);
  if (!selected) throw new Error('Documentation source is not permitted by effective policy');
  return selected;
}
