import assert from 'node:assert/strict';
import test from 'node:test';
import {resolveSetupPolicy} from '../src/a3-policy.js';
import {parseDocumentationSources, requireDocumentationSource} from '../src/documentation-source-policy.js';
import {isPublicDocumentationAddress, retrieveDocumentation} from '../src/documentation-retrieval.js';

const legacy = {version: 1, modelContext: false, nativeWorker: false, modelFingerprints: []};
const first = {id: 'guide', url: 'https://docs.example.org/guide.md'};
const second = {id: 'reference', url: 'https://docs.example.org/reference.txt'};
const machine = {...legacy, documentationSources: [first, second]};

test('legacy policy disables documentation and selection accepts only an approved ID', () => {
  assert.deepEqual(resolveSetupPolicy(legacy).documentationSources, []);
  const {documentationSources} = resolveSetupPolicy(machine);
  assert.deepEqual(requireDocumentationSource(documentationSources, 'guide'), first);
  for (const unapproved of ['other', first.url, {id: 'guide', url: second.url}]) {
    assert.throws(() => requireDocumentationSource(documentationSources, unapproved), /not permitted/);
  }
  assert.ok(Object.isFrozen(documentationSources) && Object.isFrozen(documentationSources[0]));
});

test('project and developer restrictions only remove sources and change the effective binding', () => {
  const before = resolveSetupPolicy(machine);
  const narrowed = resolveSetupPolicy(machine, {disabledDocumentationSources: ['guide']});
  assert.deepEqual(narrowed.documentationSources, [second]);
  assert.deepEqual(resolveSetupPolicy(machine, {disabledDocumentationSources: ['guide']},
    {disabledDocumentationSources: ['reference']}).documentationSources, []);
  assert.deepEqual(resolveSetupPolicy(machine, {}, {documentation: false}).documentationSources, []);
  assert.notEqual(narrowed.fingerprint, before.fingerprint);
  assert.notEqual(resolveSetupPolicy({...machine, documentationSources: [{...first, url: first.url + '.new'}]}).fingerprint,
    before.fingerprint);
  assert.equal(resolveSetupPolicy({...machine, documentationSources: [second, first]}).fingerprint, before.fingerprint);
  assert.throws(() => resolveSetupPolicy(machine, {documentation: true}), /Invalid project preferences/);
  assert.throws(() => resolveSetupPolicy(machine, {}, {documentationSources: [second]}), /Invalid developer preferences/);
});

test('invalid, ambiguous and non-public document URL forms and duplicate records are blocked', () => {
  for (const url of [
    'http://docs.example.org/guide.md', 'https://user@docs.example.org/guide.md',
    'https://docs.example.org:444/guide.md', 'https://docs.example.org/guide.md?x=1',
    'https://docs.example.org/guide.md?', 'https://docs.example.org/guide.md#',
    'https://docs.example.org/a/../guide.md', 'https://docs.example.org/%2fguide.md',
    'https://127.0.0.1/guide.md', 'https://[::1]/guide.md', 'https://docs.internal/guide.md',
    'https://docs.example.org./guide.md', 'file:///C:/guide.md',
  ]) {
    assert.throws(() => parseDocumentationSources([{...first, url}]), /Invalid/);
  }
  assert.throws(() => parseDocumentationSources([first, {...second, id: first.id}]), /duplicate/);
  assert.throws(() => parseDocumentationSources([first, {...second, url: first.url}]), /duplicate/);
  const canary = 'SYNTHETIC-DOCUMENTATION-SECRET';
  assert.throws(() => resolveSetupPolicy({...legacy, documentationSources: [{...first, url: canary}]}),
    (error: unknown) => error instanceof Error && /source policy is malformed/.test(error.message) && !error.message.includes(canary));
});

test('only public addresses are eligible, including rejection of mapped and transition addresses',()=>{
  for (const address of ['93.184.216.34','2606:4700:4700::1111']) assert.equal(isPublicDocumentationAddress(address),true);
  for (const address of ['0.0.0.0','127.0.0.1','10.1.2.3','100.64.0.4','169.254.169.254','172.31.4.5',
    '192.168.0.1','192.0.2.3','198.18.0.1','203.0.113.1','224.0.0.1','255.255.255.255','::1',
    '::ffff:8.8.8.8','fe80::1%3','fc00::1','2001:db8::1','2002::1','3fff::1']) {
    assert.equal(isPublicDocumentationAddress(address),false,address);
  }
});

test('retrieval opens only the exact source with its resolved public address and sanitizes the bounded excerpt',async()=>{
  const source=parseDocumentationSources([first]);
  let opened=0, closed=0;
  let resolved=[{address:'93.184.216.34',family:4}];
  const io={
    resolve:async (host:string)=>{assert.equal(host,'docs.example.org');return resolved;},
    open:async (url:URL,pinned:{address:string;family:number})=>{
      ++opened;
      assert.equal(url.href,first.url);
      assert.deepEqual(pinned,resolved[0]);
      return {statusCode:200,headers:{'content-type':'text/markdown; charset=utf-8'},
        body:(async function*(){yield Buffer.from('Guide ghp_SYNTHETIC123456789 '+'a'.repeat(2500));})(),
        close:()=>{++closed;}};
    },
  };
  const signal=new AbortController().signal;
  const fetched=await retrieveDocumentation(source,'guide',signal,io);
  assert.equal(fetched.excerpt.length,2400);
  assert.match(fetched.excerpt,/\[REDACTED\]/);
  assert.doesNotMatch(fetched.excerpt,/SYNTHETIC123456789/);
  assert.equal(fetched.provenance.url,first.url);
  assert.match(fetched.provenance.fingerprint,/^[a-f0-9]{64}$/);
  await assert.rejects(retrieveDocumentation(source,'unapproved',signal,io),/not permitted/);
  resolved=[...resolved,{address:'127.0.0.1',family:4}];
  await assert.rejects(retrieveDocumentation(source,'guide',signal,io),/public addresses/);
  assert.deepEqual({opened,closed},{opened:1,closed:1});
});

test('redirects, unsuitable media, oversized bodies, incomplete bodies and failed connections yield no excerpt',async()=>{
  const source=parseDocumentationSources([first]);
  const signal=new AbortController().signal;
  const resolve=async()=>[{address:'93.184.216.34',family:4}];
  for (const [statusCode,headers,body,error] of [
    [302,{'content-type':'text/plain'},Buffer.from('redirect'),/without redirects/],
    [200,{'content-type':'text/html'},Buffer.from('<p>html</p>'),/plain text or Markdown/],
    [200,{'content-type':'text/plain','content-encoding':'gzip'},Buffer.from('compressed'),/uncompressed/],
    [200,{'content-type':'text/plain'},Buffer.alloc(65_537),/response limit/],
    [200,{'content-type':'text/plain','content-length':'10'},Buffer.from('short'),/incomplete/],
  ] as const) {
    let closed=false;
    const open=async()=>({statusCode,headers,body:(async function*(){yield body;})(),close:()=>{closed=true;}});
    await assert.rejects(retrieveDocumentation(source,'guide',signal,{resolve,open}),error);
    assert.equal(closed,true);
  }
  await assert.rejects(retrieveDocumentation(source,'guide',signal,{resolve,open:async()=>{
    throw new Error('private TLS detail');
  }}),/HTTPS connection failed/);
});

test('cancelling a slow resolution prevents a subsequent connection',async()=>{
  const controller=new AbortController();
  let finish!:(value:{address:string;family:number}[])=>void;
  let opened=false;
  const pending=retrieveDocumentation([first],'guide',controller.signal,{
    resolve:()=>new Promise(resolve=>{finish=resolve;}),
    open:async()=>{opened=true;throw new Error('Unexpected connection');},
  });
  controller.abort();
  await assert.rejects(pending,/could not be resolved/);
  finish([{address:'93.184.216.34',family:4}]);
  assert.equal(opened,false);
});
