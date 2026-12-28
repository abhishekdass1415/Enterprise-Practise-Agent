import { createHash, randomUUID } from 'node:crypto';
import { closeSync, fstatSync, lstatSync, openSync, readSync, realpathSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { inspectAlphaRepository, readAlphaContext, readAlphaGit } from './alpha-intake.js';
import { alphaFingerprint, validateAlphaPlan } from './alpha-plan.js';
import type { AlphaStore } from './alpha-store.js';
import { buildA2Proposal } from './a2-proposal.js';
import { readSetupJson, requireSetupPermission, type EffectiveSetupPolicy } from './a3-policy.js';
import { configurationFingerprint, type ModelConfiguration } from './model.js';
import { repositoryPath } from './repository.js';

type Events = ReturnType<AlphaStore['inspect']>['events'];
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
const digest = /^[a-f0-9]{64}$/;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const protectedName = /(?:^|\/)(?:\.env(?:\.[^/]*)?|\.enterprise-agent-preferences\.json|credentials[^/]*|id_(?:rsa|ed25519))$|\.(?:pem|key|pfx|p12)$/i;
const protectedText = /-----BEGIN (?:RSA |OPENSSH |EC |DSA )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{16,}|AKIA[0-9A-Z]{16}|(?:password|api[_-]?key|secret|token)\s*[:=]\s*["'][^"'\r\n]{8,}["']/i;

function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') {
    const fields = value as Record<string, unknown>;
    return '{' + Object.keys(fields).sort().map(key => JSON.stringify(key) + ':' + canonical(fields[key])).join(',') + '}';
  }
  return JSON.stringify(value);
}
const fingerprint = (value: unknown) => hash(canonical(value));
export function verifyPythonBetaReview<T extends {edit: {diffSha256: string}}>(
  report: {manifest: T; manifestSha256: string; reviewSha256: string; diff: string},
) {
  return report.manifest.edit.diffSha256 === hash(report.diff) &&
    report.manifestSha256 === fingerprint(report.manifest) &&
    report.reviewSha256 === fingerprint({manifestSha256: report.manifestSha256, diffSha256: report.manifest.edit.diffSha256});
}
const samePath = (left: string, right: string) =>
  process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right;

function record(value: unknown, keys: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).sort().join(',') !== keys) {
    throw new Error('Unexpected beta preview fields');
  }
  return value as Record<string, unknown>;
}

function physicalBytes(path: string, limit: number): Buffer {
  if (!samePath(realpathSync(path), path)) throw new Error('Linked beta input');
  const before = lstatSync(path);
  if (!before.isFile() || before.isSymbolicLink() || before.nlink !== 1 || before.size > limit) {
    throw new Error('Expected a bounded physical beta input file');
  }
  const handle = openSync(path, 'r');
  try {
    const opened = fstatSync(handle);
    if (opened.ino !== before.ino || opened.dev !== before.dev || opened.nlink !== 1 || opened.size !== before.size) {
      throw new Error('Beta input changed during open');
    }
    const bytes = Buffer.alloc(opened.size + 1);
    let count = 0;
    while (count < bytes.length) {
      const read = readSync(handle, bytes, count, bytes.length - count, null);
      if (!read) break;
      count += read;
    }
    const after = lstatSync(path);
    if (count !== opened.size || after.ino !== opened.ino || after.dev !== opened.dev ||
        after.nlink !== 1 || after.size !== opened.size || after.mtimeMs !== before.mtimeMs ||
        after.ctimeMs !== before.ctimeMs || !samePath(realpathSync(path), path)) {
      throw new Error('Beta input changed during read');
    }
    return bytes.subarray(0, count);
  } finally { closeSync(handle); }
}

function publicText(bytes: Buffer): string {
  const text = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes);
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(text) || protectedText.test(text)) {
    throw new Error('Protected or unsupported beta snapshot content');
  }
  return text;
}

function artifact(input: unknown, extension: string) {
  const {path, sha256} = record(input, 'path,sha256');
  if (typeof path !== 'string' || !isAbsolute(path) || resolve(path) !== path ||
      !path.toLowerCase().endsWith(extension) || /["\x00-\x1f]/.test(path) ||
      typeof sha256 !== 'string' || !digest.test(sha256)) throw new Error('Invalid pinned beta tool');
  if (hash(physicalBytes(path, 16 * 1024 * 1024)) !== sha256) throw new Error('Pinned beta tool bytes differ');
  return {path, sha256};
}

export function readPythonBetaProfile(file: string) {
  const {schema, profileId, workerSid, python, distributionSha256, launcher, timeoutMs} = record(
    readSetupJson(file), 'distributionSha256,launcher,profileId,python,schema,timeoutMs,workerSid');
  if (schema !== 'windows-python-preview-profile-v1' || typeof profileId !== 'string' ||
      !/^[a-z][a-z0-9-]{0,63}$/.test(profileId) || typeof workerSid !== 'string' ||
      !/^S-1-5-21(?:-[0-9]{1,10}){4}$/.test(workerSid) ||
      typeof distributionSha256 !== 'string' || !digest.test(distributionSha256) ||
      typeof timeoutMs !== 'number' || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60000) {
    throw new Error('Invalid beta preview profile');
  }
  return {schema, profileId, workerSid, python: artifact(python, '.exe'), distributionSha256,
    launcher: artifact(launcher, '.py'), timeoutMs};
}

export function readPythonBetaSelection(file: string) {
  const {schema, publicInputs, paths, target, replacementPath, selector, importRoot} = record(
    readSetupJson(file), 'importRoot,paths,publicInputs,replacementPath,schema,selector,target');
  if (schema !== 'windows-python-preview-selection-v1' || publicInputs !== true ||
      !Array.isArray(paths) || paths.length === 0 || paths.length > 128 ||
      typeof replacementPath !== 'string' || !isAbsolute(replacementPath) || resolve(replacementPath) !== replacementPath ||
      typeof selector !== 'string' || selector.length > 160 ||
      !/^(?:[a-z_][a-z0-9_]*\.)+[a-z_][a-z0-9_]*\.test_[a-z0-9_]+$/i.test(selector) ||
      typeof importRoot !== 'string') throw new Error('Invalid beta selection or missing public-input confirmation');
  const selected = paths.map(repositoryPath).sort();
  const editPath = repositoryPath(target);
  const root = importRoot === '.' ? importRoot : repositoryPath(importRoot);
  const module = selector.split('.').slice(0, -2).join('/') + '.py';
  const testPath = root === '.' ? module : root + '/' + module;
  if (new Set(selected.map(path => path.toLowerCase())).size !== selected.length ||
      selected.some(path => protectedName.test(path)) || !editPath.endsWith('.py') ||
      !selected.includes(editPath) || !selected.includes(testPath) || editPath === testPath) {
    throw new Error('Select distinct public tracked inputs including a Python source and the separate test module');
  }
  return {paths: selected, target: editPath, replacementPath, selector, importRoot: root};
}

function capture(root: string, paths: string[]) {
  const environment = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/i.test(name)));
  environment.GIT_CONFIG_NOSYSTEM = '1';
  environment.GIT_CONFIG_GLOBAL = process.platform === 'win32' ? 'NUL' : '/dev/null';
  const metadata = join(root, '.git');
  const index = join(metadata, 'index');
  if (!lstatSync(metadata).isDirectory() || !samePath(realpathSync(metadata), metadata)) {
    throw new Error('A physical standalone checkout with a regular Git index is required');
  }
  const config = join(metadata, 'config');
  const configSha256 = hash(physicalBytes(config, 64 * 1024));
  const git = (args: string[]) => readAlphaGit(root, args, environment);
  const names = git(['config', '--file', config, '--no-includes', '--name-only', '--null', '--list']).toString('utf8').split('\0');
  if (names.some(name => /^(?:filter\.|include(?:if)?\.|core\.worktree$|extensions\.worktreeconfig$)/i.test(name))) {
    throw new Error('Beta preview requires a checkout without Git filters, config includes or worktree overrides');
  }
  const repository = inspectAlphaRepository(root, environment, true);
  if (!samePath(root, repository.root) || git(['rev-parse', '--shared-index-path']).toString().trim()) {
    throw new Error('A physical standalone checkout with a regular Git index is required');
  }
  const indexSha256 = hash(physicalBytes(index, 8 * 1024 * 1024));
  const entries = new Map<string, string>();
  for (const row of git(['ls-files', '--stage', '-z']).toString('utf8').split('\0').filter(Boolean)) {
    const match = /^(\d{6}) [a-f0-9]+ ([0-3])\t(.+)$/s.exec(row);
    if (!match || match[2] !== '0') throw new Error('Unmerged or unsupported Git index');
    const path = match[3]!;
    if (entries.has(path.toLowerCase())) throw new Error('Ambiguous case in Git index');
    entries.set(path.toLowerCase(), match[1] === '100644' || match[1] === '100755' ? path : '');
  }
  let bytes = 0;
  const files = paths.map(path => {
    if (entries.get(path.toLowerCase()) !== path) throw new Error('Snapshot path is not a tracked regular file');
    if (relative(root, realpathSync(join(root, path))).split(sep).join('/') !== path) {
      throw new Error('Snapshot path has a linked or differently spelled physical entry');
    }
    const content = physicalBytes(join(root, path), 128 * 1024);
    publicText(content);
    bytes += content.length;
    if (bytes > 2 * 1024 * 1024) throw new Error('Beta snapshot is too large');
    return {path, size: content.length, sha256: hash(content), content};
  });
  if (hash(physicalBytes(index, 8 * 1024 * 1024)) !== indexSha256 ||
      hash(physicalBytes(config, 64 * 1024)) !== configSha256) throw new Error('Git metadata changed during capture');
  return {repository, indexSha256, configSha256, files};
}

function diff(path: string, before: Buffer, after: Buffer): string {
  // Display a complete single hunk, including line endings and missing final newlines.
  const block = (bytes: Buffer, prefix: string) => {
    const text = publicText(bytes);
    const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
    return {count: lines.length, body: lines.map(line => prefix + line +
      (line.endsWith('\n') ? '' : '\n\\ No newline at end of file\n')).join('')};
  };
  const old = block(before, '-'), next = block(after, '+');
  const result = '--- a/' + path + '\n+++ b/' + path + '\n@@ -' + (old.count ? 1 : 0) + ',' + old.count +
    ' +' + (next.count ? 1 : 0) + ',' + next.count + ' @@\n' + old.body + next.body;
  if (Buffer.byteLength(result) > 32000) throw new Error('Beta diff exceeds the preview limit');
  return result;
}

function inside(root: string, file: string): boolean {
  const child = relative(root, file);
  return !child || (!isAbsolute(child) && child !== '..' && !/^\.\.[\\/]/.test(child));
}

export function previewPythonBeta(input: {
  repository: string; profileFile: string; selectionFile: string; task: string; events: Events;
  model: ModelConfiguration; currentPolicy: () => EffectiveSetupPolicy; attemptId?: string;
}) {
  const task = input.task, attempt = input.attemptId ?? randomUUID();
  if (!uuid.test(task) || !uuid.test(attempt)) throw new Error('Invalid beta task or attempt identity');
  const root = resolve(input.repository);
  if (!samePath(realpathSync(root), root)) throw new Error('Physical checkout path required');
  const policy = input.currentPolicy();
  requireSetupPermission(policy, 'modelContext', input.model);
  requireSetupPermission(policy, 'nativeWorker');
  const profile = readPythonBetaProfile(input.profileFile);
  const selection = readPythonBetaSelection(input.selectionFile);
  if ([profile.python.path, profile.launcher.path, realpathSync(selection.replacementPath)].some(path => inside(root, path))) {
    throw new Error('Pinned tools and replacement input must be outside the checkout');
  }
  const baseline = capture(root, selection.paths);
  const approval = input.events.at(-1);
  const saved = input.events.filter(event => event.kind === 'plan').at(-1)?.body;
  if (approval?.kind !== 'human-approval' || approval.body?.source !== 'human-ui' ||
      approval.body.executionGranted !== false || !saved || !Number.isSafeInteger(saved.revision) || saved.revision < 1 ||
      saved.revision !== approval.body.revision || saved.plan?.paths?.length !== 1 || saved.plan.paths[0] !== selection.target) {
    throw new Error('A current planning-only approval for the selected Python file is required');
  }
  const plan = validateAlphaPlan(saved.plan, baseline.repository.tracked);
  const context = readAlphaContext(baseline.repository, plan.paths);
  // Documentation-backed plans need live provenance revalidation in a later slice.
  const binding = {repository: baseline.repository.fingerprint, context, model: input.model, policy: policy.fingerprint};
  const planning = alphaFingerprint({task, revision: saved.revision, plan, binding});
  const proposal = buildA2Proposal({task, revision: saved.revision, plan, approvedFingerprint: approval.body.fingerprint,
    currentFingerprint: planning, repository: binding.repository, files: context});
  if (saved.fingerprint !== planning || alphaFingerprint(saved.binding) !== alphaFingerprint(binding) ||
      alphaFingerprint(approval.body.executionProposal) !== alphaFingerprint(proposal)) {
    throw new Error('Approved planning records differ from current inputs');
  }
  const source = baseline.files.find(file => file.path === selection.target)!;
  if (source.sha256 !== context[0]?.sha256) throw new Error('Approved source changed during capture');
  const replacement = physicalBytes(selection.replacementPath, 16000);
  if (hash(replacement) === source.sha256) throw new Error('Replacement has no changes');
  const renderedDiff = diff(source.path, source.content, replacement);
  const entry = ({path, size, sha256}: typeof source) => ({path, size, sha256});
  const before = baseline.files.map(entry);
  const after = before.map(file => file.path === source.path ? {...file, size: replacement.length, sha256: hash(replacement)} : file);
  const fresh = capture(root, selection.paths);
  if (fresh.repository.fingerprint !== baseline.repository.fingerprint ||
      fresh.indexSha256 !== baseline.indexSha256 || fresh.configSha256 !== baseline.configSha256 ||
      fingerprint(fresh.files.map(entry)) !== fingerprint(before) ||
      input.currentPolicy().fingerprint !== policy.fingerprint ||
      fingerprint(readPythonBetaProfile(input.profileFile)) !== fingerprint(profile) ||
      fingerprint(readPythonBetaSelection(input.selectionFile)) !== fingerprint(selection) ||
      hash(physicalBytes(selection.replacementPath, 16000)) !== hash(replacement)) {
    throw new Error('Beta preview inputs changed during review preparation');
  }
  const manifest = {
    schema: 'windows-python-task-preview-v1', task, attempt, revision: saved.revision, planning,
    proposal: proposal.proposalFingerprint, model: configurationFingerprint(input.model),
    repository: {root, branch: baseline.repository.branch, head: baseline.repository.head,
      stateSha256: baseline.repository.fingerprint, statusSha256: hash(baseline.repository.changes),
      indexSha256: baseline.indexSha256, configSha256: baseline.configSha256,
      context: context.map(({path, sha256}) => ({path, sha256}))},
    before, after, edit: {path: source.path, beforeSha256: source.sha256, afterSha256: hash(replacement),
      diffSha256: hash(renderedDiff)},
    check: {runner: 'unittest-v1', executable: profile.python.path, executableSha256: profile.python.sha256,
      distributionSha256: profile.distributionSha256, launcherSha256: profile.launcher.sha256,
      argv: ['-I', '-B', '-S', profile.launcher.path, selection.importRoot, selection.selector],
      cwd: '.', timeoutMs: profile.timeoutMs, environment: 'windows-python-isolated-v1'},
    policy: policy.fingerprint, profile: fingerprint(profile), profileId: profile.profileId,
  };
  const manifestSha256 = fingerprint(manifest);
  const report = {status: 'preview', executionGranted: false, profileQualification: 'unverified', manifest,
    manifestSha256, reviewSha256: fingerprint({manifestSha256, diffSha256: manifest.edit.diffSha256}), diff: renderedDiff};
  return {report, snapshots: {before: baseline.files,
    after: baseline.files.map(file => file.path === source.path
      ? {...after.find(candidate => candidate.path === source.path)!, content: replacement} : file)}};
}
