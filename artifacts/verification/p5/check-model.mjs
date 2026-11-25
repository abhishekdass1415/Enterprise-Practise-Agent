// Author qualification only: fixed in-memory code, no repository/tool invocation or task approval.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { LocalModel, configurationFingerprint } from '../../../dist/model.js';
const original = JSON.parse(readFileSync('artifacts/verification/p4/approved-configuration.json', 'utf8'));
const config = { ...original, protocol: 'ollama-json-repository-v1' };
const source = 'def add(a, b):\n    return a - b\n';
const beforeSha256 = createHash('sha256').update(source).digest('hex');
const model = new LocalModel(config, () => configurationFingerprint(config));
const result = await model.proposeRepositoryEdit([{ role: 'system', content: 'Propose only Python code for def add(a,b) returning a+b, no imports or Markdown.' },
  { role: 'user', content: JSON.stringify({ task: 'Fix the addition function in this synthetic in-memory example', source }) }], beforeSha256, new AbortController().signal);
const receipt = { status: 'actual-model-repository-protocol-author-check-pass', observedAt: new Date().toISOString(), configuration: result.configuration,
  fingerprint: result.fingerprint, proposal: result.action, sourceSha256: createHash('sha256').update(readFileSync('src/model.ts')).digest('hex'),
  limitations: ['Fixed in-memory source only; no real repository access, tool execution or task approval', 'Does not qualify the P5 native runner or end-to-end lifecycle'] };
writeFileSync('.genesis/local/p5-model-author-check.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
