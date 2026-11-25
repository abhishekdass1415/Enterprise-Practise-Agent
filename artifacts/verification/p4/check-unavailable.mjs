import fs from 'node:fs';
import assert from 'node:assert/strict';
import { LocalModel, configurationFingerprint } from '../../../dist-test/src/model.js';
const configuration = JSON.parse(fs.readFileSync(new URL('./approved-configuration.json', import.meta.url), 'utf8'));
const model = new LocalModel(configuration, () => configurationFingerprint(configuration));
await assert.rejects(model.propose([{ role: 'user', content: 'Harmless synthetic check' }]), /Local model unavailable; setup input required/);
const receipt = { status: 'actual-stopped-runtime-unavailability-rejected', observedAt: new Date().toISOString(), fingerprint: configurationFingerprint(configuration), automaticRestart: false, download: false, substitution: false };
fs.writeFileSync('.genesis/local/p4/unavailable-runtime.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
