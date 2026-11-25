import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { LocalModel, configurationFingerprint, modelConfiguration, parseProposal } from '../src/model.js';

test('local configuration and single synthetic proposal reject alternate endpoints and authority', () => {
  const config = { endpoint: 'http://127.0.0.1:11434', model: 'fixture:1', digest: 'a'.repeat(64), runtimeVersion: 'test', contextTokens: 4096, approvalReference: 'test-only', protocol: 'ollama-json-fixture-v1' as const };
  for (const endpoint of ['https://example.com', 'http://localhost:11434', 'http://127.0.0.1:11434/other', 'http://127.0.0.1:99999']) assert.throws(() => modelConfiguration({ ...config, endpoint }));
  assert.throws(() => modelConfiguration({ ...config, approved: true }));
  const value = { model: config.model, done: true, message: { role: 'assistant', content: JSON.stringify({ kind: 'fixture-check', hypothesis: 'bounded', nextStep: 'observe' }) } };
  assert.equal(parseProposal(value, config.model).hypothesis, 'bounded');
  assert.throws(() => parseProposal({ ...value, model: 'replacement' }, config.model));
  assert.throws(() => parseProposal({ ...value, done: false }, config.model));
  assert.throws(() => parseProposal({ ...value, done_reason: 'length' }, config.model));
  assert.throws(() => parseProposal({ ...value, message: { role: 'assistant', content: '[{},{}]' } }, config.model));
  assert.throws(() => parseProposal({ ...value, message: { role: 'assistant', content: JSON.stringify({ kind: 'shell', command: 'anything' }) } }, config.model));
});

test('transport pins identity, serializes proposals, rejects drift/revocation and cancels without fallback', async () => {
  let changed = false; let revoked = false; let hold = false; let driftAfterChat = false; let revokeAfterChat = false; const paths: string[] = [];
  const server = http.createServer((req, res) => {
    paths.push(req.url!); req.resume();
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url === '/api/version') res.end(JSON.stringify({ version: 'test' }));
      else if (req.url === '/api/tags') res.end(JSON.stringify({ models: [{ name: 'fixture:1', digest: (changed ? 'b' : 'a').repeat(64) }] }));
      else if (req.url === '/api/chat' && !hold) {
        if (driftAfterChat) changed = true;
        if (revokeAfterChat) revoked = true;
        res.end(JSON.stringify({ model: 'fixture:1', done: true, message: { role: 'assistant', content: JSON.stringify({ kind: 'fixture-check', hypothesis: 'bounded', nextStep: 'observe' }) } }));
      }
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as import('node:net').AddressInfo;
  const config = { endpoint: `http://127.0.0.1:${addr.port}`, model: 'fixture:1', digest: 'a'.repeat(64), runtimeVersion: 'test', contextTokens: 4096, approvalReference: 'test-only', protocol: 'ollama-json-fixture-v1' as const };
  const model = new LocalModel(config, () => revoked ? null : configurationFingerprint(config));
  const messages = [{ role: 'user' as const, content: 'Propose synthetic check' }];
  try {
    assert.equal((await model.propose(messages)).action.kind, 'fixture-check');
    changed = true;
    const chats = paths.filter(p => p === '/api/chat').length;
    await assert.rejects(model.propose(messages), /missing or changed/);
    assert.equal(paths.filter(p => p === '/api/chat').length, chats);
    changed = false; revoked = true;
    await assert.rejects(model.propose(messages), /approval changed/);
    revoked = false; hold = true;
    const controller = new AbortController();
    const pending = model.propose(messages, controller.signal);
    await assert.rejects(model.propose(messages), /Sequential/);
    setTimeout(() => controller.abort(), 50);
    await assert.rejects(pending, /cancelled/);
    hold = false; driftAfterChat = true;
    await assert.rejects(model.propose(messages), /missing or changed/);
    changed = false; driftAfterChat = false; revokeAfterChat = true;
    await assert.rejects(model.propose(messages), /approval changed/);
    revoked = false; revokeAfterChat = false;
    assert.ok(paths.every(p => ['/api/version', '/api/tags', '/api/chat'].includes(p)));
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  await assert.rejects(model.propose(messages), /unavailable/);
});
