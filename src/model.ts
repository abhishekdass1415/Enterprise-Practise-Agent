import {alphaPlanSchema,validateAlphaPlan,type AlphaPlan} from './alpha-plan.js';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { parseAction, type FixtureAction } from './contracts.js';
import { parseRepositoryProposal, repositoryPath, type RepositoryProposal } from './repository.js';

// P4 proposes only synthetic actions. Application approval/execution remains separate.
export type ModelConfiguration = {
  endpoint: string; model: string; digest: string; runtimeVersion: string;
  contextTokens: number; approvalReference: string;
  protocol: 'ollama-json-fixture-v1' | 'ollama-json-repository-v1' | 'ollama-json-language-v1' | 'ollama-json-bounded-replacement-v1' | 'ollama-json-alpha-plan-v1' | 'ollama-json-a2-python-replacement-v1';
};
export type ModelMessage = { role: 'system' | 'user' | 'assistant'; content: string };
const proposalSchema = { type: 'object', properties: { kind: { type: 'string', enum: ['fixture-check'] }, hypothesis: { type: 'string', minLength: 1, maxLength: 4000 }, nextStep: { type: 'string', minLength: 1, maxLength: 4000 } }, required: ['kind', 'hypothesis', 'nextStep'], additionalProperties: false };
const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
export function modelConfiguration(value: unknown): Readonly<ModelConfiguration> {
  if (!object(value) || Object.keys(value).sort().join(',') !== 'approvalReference,contextTokens,digest,endpoint,model,protocol,runtimeVersion' || !['ollama-json-fixture-v1', 'ollama-json-repository-v1', 'ollama-json-language-v1', 'ollama-json-bounded-replacement-v1', 'ollama-json-alpha-plan-v1', 'ollama-json-a2-python-replacement-v1'].includes(value.protocol)
    || !['model', 'runtimeVersion', 'approvalReference'].every(k => typeof value[k] === 'string' && value[k].trim() && value[k].length <= 200)
    || typeof value.endpoint !== 'string' || !/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(value.endpoint)
    || Number(new URL(value.endpoint).port) > 65535 || typeof value.digest !== 'string' || !/^[a-f0-9]{64}$/.test(value.digest)
    || !Number.isSafeInteger(value.contextTokens) || value.contextTokens < 512 || value.contextTokens > 8192) throw new Error('Invalid approved local model configuration');
  return Object.freeze({ ...value }) as Readonly<ModelConfiguration>;
}
export function configurationFingerprint(config: ModelConfiguration): string {
  const c = modelConfiguration(config);
  return createHash('sha256').update(JSON.stringify([c.endpoint, c.model, c.digest, c.runtimeVersion, c.contextTokens, c.approvalReference, c.protocol])).digest('hex');
}
function request(endpoint: string, path: string, body: unknown, signal: AbortSignal): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request(endpoint + path, { method: data ? 'POST' : 'GET', signal,
      headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {} }, res => {
      let size = 0; const chunks: Buffer[] = [];
      res.on('error', reject);
      res.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 262144) res.destroy(new Error('Model response exceeds limit'));
        else chunks.push(chunk);
      });
      res.on('end', () => {
        if (res.statusCode !== 200) return reject(new Error('Local model request failed; setup input required'));
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch { reject(new Error('Malformed model response')); }
      });
    });
    req.on('error', () => reject(new Error(signal.aborted ? 'Model request cancelled or timed out' : 'Local model unavailable; setup input required')));
    req.end(data);
  });
}
function parseModelJson(value: unknown, model: string): unknown {
  if (!object(value) || value.model !== model || value.done !== true || !object(value.message)
    || value.message.role !== 'assistant' || (value.done_reason !== undefined && value.done_reason !== 'stop') || typeof value.message.content !== 'string' || value.message.tool_calls !== undefined) {
    const diagnostics = object(value) ? { modelMatches: value.model === model, done: value.done === true, tokenLimit: value.done_reason === 'length',
      contentChars: object(value.message) && typeof value.message.content === 'string' ? value.message.content.length : 0,
      contentHasToolMarker: object(value.message) && typeof value.message.content === 'string' && value.message.content.includes('<tool_call>'),
      thinkingChars: object(value.message) && typeof value.message.thinking === 'string' ? value.message.thinking.length : 0,
      toolCount: object(value.message) && Array.isArray(value.message.tool_calls) ? value.message.tool_calls.length : 0 } : {};
    throw new Error('Expected one completed tool proposal: ' + JSON.stringify(diagnostics));
  }
  let action: unknown;
  try { action = JSON.parse(value.message.content); } catch { throw new Error('Malformed JSON tool proposal'); }
  return action;
}
export function parseProposal(value: unknown, model: string): FixtureAction { return parseAction(parseModelJson(value, model)); }
export class LocalModel {
  readonly configuration: Readonly<ModelConfiguration>;
  private busy = false;
  constructor(config: unknown, private readonly currentApproval: () => string | null) {
    this.configuration = modelConfiguration(config);
  }
  private permit(): void {
    if (this.currentApproval() !== configurationFingerprint(this.configuration)) throw new Error('Model configuration approval changed; explicit reassessment required');
  }
  private async identity(signal: AbortSignal): Promise<void> {
    this.permit();
    const version = await request(this.configuration.endpoint, '/api/version', undefined, signal);
    const tags = await request(this.configuration.endpoint, '/api/tags', undefined, signal);
    if (!object(version) || version.version !== this.configuration.runtimeVersion || !object(tags) || !Array.isArray(tags.models)
      || tags.models.filter((m: any) => object(m) && m.name === this.configuration.model && m.digest === this.configuration.digest).length !== 1) {
      throw new Error('Configured model/runtime missing or changed; explicit setup approval required');
    }
    this.permit();
  }
  async inspectConfiguration(signal: AbortSignal = new AbortController().signal): Promise<string> {
    const bounded = AbortSignal.any([signal, AbortSignal.timeout(10000)]);
    await this.identity(bounded); bounded.throwIfAborted();
    return configurationFingerprint(this.configuration);
  }
  async propose(messages: ModelMessage[], signal: AbortSignal = new AbortController().signal): Promise<{ action: FixtureAction; message: ModelMessage; configuration: ModelConfiguration; fingerprint: string }> {
    if (this.configuration.protocol !== 'ollama-json-fixture-v1') throw new Error('Explicit fixture protocol required');
    return this.generate(messages, proposalSchema, parseAction, signal);
  }
  async proposeRepositoryEdit(messages: ModelMessage[], beforeSha256: string, signal: AbortSignal): Promise<{ action: RepositoryProposal; message: ModelMessage; configuration: ModelConfiguration; fingerprint: string }> {
    if (this.configuration.protocol !== 'ollama-json-repository-v1' || !/^[a-f0-9]{64}$/.test(beforeSha256)) throw new Error('Explicit repository protocol and current file precondition required');
    const schema = { type: 'object', properties: { kind: { type: 'string', enum: ['edit'] }, path: { type: 'string', enum: ['calc.py'] },
      beforeSha256: { type: 'string', enum: [beforeSha256] }, content: { type: 'string', maxLength: 4000 } }, required: ['kind', 'path', 'beforeSha256', 'content'], additionalProperties: false };
    return this.generate(messages, schema, value => {
      const action = parseRepositoryProposal(value);
      if (action.kind !== 'edit' || action.path !== 'calc.py' || action.beforeSha256 !== beforeSha256) throw new Error('Repository proposal scope differs');
      return action;
    }, signal);
  }
  async proposeLanguageEdit(messages: ModelMessage[], path: string, beforeSha256: string, signal: AbortSignal): Promise<{ action: RepositoryProposal; message: ModelMessage; configuration: ModelConfiguration; fingerprint: string }> {
    const targets = ['python/add.py', 'rust/add.rs', 'typescript/add.ts', 'c/add.c', 'cpp/add.cpp', 'csharp/Add.cs', 'java/Add.java', 'sql/fix.sql'];
    if (this.configuration.protocol !== 'ollama-json-language-v1' || !targets.includes(path) || !/^[a-f0-9]{64}$/.test(beforeSha256)) throw new Error('Explicit language protocol and bound target/precondition required');
    const schema = { type: 'object', properties: { kind: { type: 'string', enum: ['edit'] }, path: { type: 'string', enum: [path] },
      beforeSha256: { type: 'string', enum: [beforeSha256] }, content: { type: 'string', maxLength: 4000 } }, required: ['kind', 'path', 'beforeSha256', 'content'], additionalProperties: false };
    return this.generate(messages, schema, value => {
      const action = parseRepositoryProposal(value);
      if (action.kind !== 'edit' || action.path !== path || action.beforeSha256 !== beforeSha256) throw new Error('Language proposal scope differs');
      return action;
    }, signal);
  }
  async proposeReplacement(messages: ModelMessage[], path: string, beforeSha256: string, source: string, signal: AbortSignal, exactBefore?: string, renderReplacement?: (choice: string) => string): Promise<{ action: RepositoryProposal; message: ModelMessage; configuration: ModelConfiguration; fingerprint: string }> {
    const permittedTarget = this.configuration.protocol === 'ollama-json-bounded-replacement-v1'
      ? path === 'backend/services/dataset_service.py'
      : this.configuration.protocol === 'ollama-json-a2-python-replacement-v1' && repositoryPath(path).endsWith('.py');
    if (!permittedTarget
      || typeof source !== 'string' || Buffer.byteLength(source) > 65536 || !/^[a-f0-9]{64}$/.test(beforeSha256)
      || createHash('sha256').update(source).digest('hex') !== beforeSha256) throw new Error('Explicit bounded replacement protocol and current source binding required');
    if (exactBefore !== undefined && (!exactBefore || exactBefore.length > 2000 || source.split(exactBefore).length !== 2)) throw new Error('Exact replacement anchor is missing or ambiguous');
    if (renderReplacement) {
      if (exactBefore === undefined) throw new Error('Replacement-only response requires a fixed anchor');
      const schema = {type:'object',properties:{after:{type:'string',minLength:1,maxLength:4000}},required:['after'],additionalProperties:false};
      return this.generate(messages,schema,value => {
        if (!object(value) || Object.keys(value).length!==1 || typeof value.after!=='string' ||
            !value.after || value.after.length>4000) {
          throw new Error('Expected one changed replacement for the fixed anchor');
        }
        const replacement=renderReplacement(value.after);
        if (replacement===exactBefore) throw new Error('The model repeated the failed assignment');
        return parseRepositoryProposal({kind:'edit',path,beforeSha256,content:source.replace(exactBefore,()=>replacement)});
      },signal);
    }
    const schema = { type: 'object', properties: { kind: { type: 'string', enum: ['replace'] }, path: { type: 'string', enum: [path] },
      beforeSha256: { type: 'string', enum: [beforeSha256] }, before: { type: 'string', minLength: 1, maxLength: 2000, ...(exactBefore === undefined ? {} : { enum: [exactBefore] }) }, after: { type: 'string', minLength: 1, maxLength: 4000 } },
      required: ['kind', 'path', 'beforeSha256', 'before', 'after'], additionalProperties: false };
    return this.generate(messages, schema, value => {
      if (!object(value) || Object.keys(value).sort().join(',') !== 'after,before,beforeSha256,kind,path' || value.kind !== 'replace' || value.path !== path || value.beforeSha256 !== beforeSha256
        || typeof value.before !== 'string' || !value.before || value.before.length > 2000 || typeof value.after !== 'string' || !value.after || value.after.length > 4000
        || value.before === value.after || source.split(value.before).length !== 2 || (exactBefore !== undefined && value.before !== exactBefore)) throw new Error('Replacement is stale, ambiguous, unchanged or outside reviewed target');
      return parseRepositoryProposal({ kind: 'edit', path, beforeSha256, content: source.replace(value.before, () => value.after) });
    }, signal);
  }
  async proposeAlphaPlan(messages: ModelMessage[], tracked: string[], signal: AbortSignal): Promise<{action: AlphaPlan; message: ModelMessage; configuration: ModelConfiguration; fingerprint: string}> {
    if(this.configuration.protocol !== 'ollama-json-alpha-plan-v1') throw new Error('Explicit alpha planning protocol required');
    const schema=structuredClone(alphaPlanSchema) as any;
    schema.properties.paths.items.enum=tracked;
    return this.generate(messages,schema,value=>validateAlphaPlan(value,tracked),signal);
  }
  private async generate<T>(messages: ModelMessage[], schema: unknown, parse: (value: unknown) => T, signal: AbortSignal): Promise<{ action: T; message: ModelMessage; configuration: ModelConfiguration; fingerprint: string }> {
    if (this.busy) throw new Error('Sequential model requests only');
    if (!Array.isArray(messages) || !messages.length || messages.length > 32 || messages.some(m => !object(m)
      || Object.keys(m).sort().join(',') !== 'content,role'
      || !['system', 'user', 'assistant'].includes(m.role) || typeof m.content !== 'string')
      || Buffer.byteLength(JSON.stringify(messages)) > 16000) throw new Error('Invalid bounded model context');
    const context = structuredClone(messages);
    // Qwen's documented soft switch complements the API flag; no generated thinking is exposed.
    context.unshift({ role: 'system', content: 'Return exactly one bounded tool proposal as JSON matching this schema. No permissions or execution are granted. /no_think\n' + JSON.stringify(schema) });
    this.busy = true;
    const bounded = AbortSignal.any([signal, AbortSignal.timeout(120000)]);
    try {
      await this.identity(bounded);
      const result = await request(this.configuration.endpoint, '/api/chat', {
        model: this.configuration.model, messages: context, stream: false, think: false,
        options: { temperature: 0.7, top_p: 0.8, top_k: 20, min_p: 0, seed: 42, num_ctx: this.configuration.contextTokens,
          num_predict: ['ollama-json-bounded-replacement-v1','ollama-json-alpha-plan-v1','ollama-json-a2-python-replacement-v1'].includes(this.configuration.protocol) ? 2048 : 512 },
        format: schema
      }, bounded);
      const action = parse(parseModelJson(result, this.configuration.model));
      await this.identity(bounded);
      this.permit();
      bounded.throwIfAborted();
      return { action, message: { role: 'assistant', content: JSON.stringify(action) },
        configuration: this.configuration, fingerprint: configurationFingerprint(this.configuration) };
    } finally { this.busy = false; }
  }
}
