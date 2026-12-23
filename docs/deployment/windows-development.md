# Windows development package

## Supported test target

Windows x64 and Node 22.23.3 are required by the launcher. On 22 November 2026, the security owner accepted Windows 11 x64 CoreSingleLanguage 26H2 build 26300.9974 as the development baseline for the named tested scenarios, using the standard AgentUser worker and pinned execution helpers. Earlier 26300.9711 and 26300.9818 baselines and their evidence remain historical. This acceptance does not establish fleet support, production approval or compatibility with future Windows updates. Node, local inference, native helpers and enterprise controls remain separately managed and reviewed.

The 26300.9974 backend checks covered controlled WSL HTTP/DNS/BITS positive controls, contained network denial and process lifetime/interruption handling. They ran with Proton VPN disconnected; compatibility with its connected state is unqualified. The earlier public-file coding qualification remains evidence from its own recorded environment and was not replayed on this OS.

## Package and verify

Build using `npm.cmd run build:package`. The receipt `.genesis/local/p7-package.json` names the tarball and SHA256. The package includes compiled application code, public setup documentation and the production dependency graph. Private agent state, credentials, source repositories, disposable native-runner bundles, models and native isolation helpers are excluded.

`npm.cmd run verify:package` installs the exact tarball into a new disposable local prefix with offline npm and lifecycle scripts disabled. It checks version/diagnostic launch, default execution denial, blocked development-only native demos, package contents, fixture inspection/export and app-only uninstall with sibling evidence preserved. These checks do not provision an AgentUser task or qualify general repository execution, interactive terminal behavior, enterprise ACLs or real-data secret handling.

For a reviewed manual local installation, choose an empty destination under your control, verify the archive SHA256, and use local-prefix npm with `--offline --ignore-scripts --no-audit --no-fund`. Do not install globally or run scripts to repair missing native dependencies. Missing requirements block setup; no fallback download is authorized.

The installed `enterprise-agent --doctor` reports the machine policy status. With a selected repository and model file it reads the model service's version and model list. An optional qualified worker profile adds read-only Task Scheduler and Windows session inspection. Doctor submits no task context and starts no worker. The separate synthetic fixture command needs an interactive terminal inside a Git repository and a new explicitly selected state directory.

### Installed alpha setup

An administrator provisions the `PolicyJson` string at `HKLM\SOFTWARE\EnterprisePractiseAgent`. The application checks machine registry ownership and write permissions before using the value. The organization can allow model context and native worker dispatch independently. Each approved model configuration is bound by its full configuration fingerprint, including endpoint, model digest, runtime version, approval reference, context capacity, and protocol.

```json
{
  "version": 1,
  "modelContext": true,
  "nativeWorker": false,
  "modelFingerprints": ["<reviewed configuration fingerprint>"]
}
```

An optional `.enterprise-agent-preferences.json` in the selected repository root and a file of the same name in the developer's home directory may set `modelContext` or `nativeWorker` to `false`. Omitted keys inherit the effective decision. Doctor identifies which sources contributed. A policy change after review requires a fresh session and approval.

```powershell
node .\tools\package\launch.mjs --doctor
node .\tools\package\launch.mjs --doctor --repository <repository> --model-config <approved-config>
node .\tools\package\launch.mjs --doctor --repository <repository> --model-config <approved-config> --worker-profile --a2-click-live-repair
```

Use a fresh, separately provisioned profile for live setup qualification. A spent profile can exercise the blocked case. For the interactive worker session case, observe the same fresh profile with AgentUser signed out and signed in. If Windows cannot inspect the session, doctor reports unknown and the workflow blocks dispatch. Keep the profile unstarted during doctor checks.

The Windows evidence gate reads `.genesis/local/a3-windows-setup.json`. Retain the installed archive's `packageSha256`, `platform`, `architecture`, `node`, and `windowsBuild`. Capture the JSON from the installed doctor command in `doctor.ready`, `doctor.policyDenied`, `doctor.modelMismatch`, and `doctor.workerSignedOut`. For model mismatch, use an approved configuration with a live runtime or model identity that differs from it. For policy denial, use a test repository or developer preference that restricts model context. Record unchanged worker status as `workerBefore` and `workerAfter` with `enabled`, `running`, and `lastRun`, along with the qualified worker account's denied policy mutation as `workerPolicyMutation` with `status`, `policySha256Before`, and `policySha256After`. Keep the underlying observations for independent review.

A separate operator walkthrough of the previously recorded package verified installed synthetic startup/approval, plan revision/cancellation, explicit resume with fresh approval and inspection/export while preserving source records. This is bounded fixture evidence; it does not qualify general repository execution or replace package verification for a changed build. In the terminal, `resume` creates a new plan revision for review, `approve` starts its synthetic check, and the commands prompt stays available until `quit`. Premature or duplicate approval is rejected. Whole-screen redraws, wrapped paths and generic rejection messages remain recorded readability limits.

## State and removal

### Approved public documentation

An administrator can add `documentationSources` to the protected machine policy as an array of `{ "id": "guide", "url": "https://docs.example.org/guide.md" }` entries. Each entry identifies one canonical public HTTPS text or Markdown URL. Project and developer preferences may use `"documentation": false` or list IDs in `disabledDocumentationSources`. A missing approved source list disables retrieval.

Use `--inspect-documentation --repository PATH --source ID` to view a preview from the installed launcher. In an alpha planning session, enter `docs` to list IDs, `preview-doc ID` to inspect a source, `include-doc` to select the preview for planning, or `clear-doc` to clear the selection. Enter tracked paths to request the plan, or use `changes YOUR ANSWER` for a new revision. The terminal rechecks the selected source before generation and approval. If its bytes change, preview and include it again and request a revised plan. A policy change requires a fresh session.

Retrieval makes one HTTPS GET to a verified public address with an eight-second deadline, a 64 KiB response limit, and a 2,400-character sanitized excerpt. Redirects, invalid TLS, non-public addresses, and unsupported media are blocked. The request carries no planning context. The excerpt reaches the approved local model after explicit inclusion, and the plan record stores provenance.

Keep application files separate from state/evidence and repositories. The installed CLI supports `--inspect-alpha`, `--inspect-fixture`, `--export-alpha`, and `--export-fixture`. Pass `--state-dir PATH --task ID` and add `--output-dir NEW_DIRECTORY` for export. These commands open the selected database read-only and return allowlisted evidence metadata and a retention assessment. Task prompts, source context, diffs, and raw artifact bodies are excluded. Exports grant no execution or resume authority.

The protected machine policy must explicitly include an `evidence` object. Its keys are `inspect`, `export`, `operatorSids`, `stateRoots`, `exportRoots`, `retentionDays`, and `hold`. The first two and `hold` are booleans. The SID and root settings are arrays. State directories must match an approved physical root exactly, and an export must be a fresh child of an approved physical export root outside repository and state trees. An optional `.enterprise-agent-preferences.json` in the approved evidence state directory or developer home can set `evidenceInspect` or `evidenceExport` to `false`. Existing machine policies require an explicit evidence grant.

A null `retentionDays` preserves evidence by default. A configured deadline makes eligible records available for review. Records on hold, unresolved records, and records without reliable observation times remain preserved. Legacy fixture snapshots lack a reliable terminal observation time. Assessment neither removes records nor changes the source database.

`--resume-fixture --state-dir PATH --task ID` requires an interactive terminal in the original repository/branch. Inspect current facts, explicitly enter `resume`, then review and approve the new plan revision. Prior approval and exported records do not authorize continuation. Unknown effects require reconciliation; no automatic replay or rollback.

The development-only public DatasetService task uses `--public-task --bundle C:\ProgramData\EnterpriseAgentP7-NONCE`. Only a separately staged, administrator-provisioned, hash-bound plan is accepted. It permits one selected public source file, fixed checks, a reviewed local model configuration and the standard AgentUser worker. This is not a general repository executor or a general-purpose resume path. Consumed/interrupted bundles require inspection and a fresh reviewed plan.

Uninstall only the reviewed application prefix. Preserve state/evidence, all uncertain action records, repositories and separately managed runtimes/models/helpers. Never delete or reset old trial bundles to make them reusable. A package uninstall is not authority to remove scheduled tasks, clear workspace ownership or change enterprise policy.

## Bounded development qualification

On 25 November 2026, the owner approved a bounded functional/security milestone in packet40. It requires current source-bound controlled public-component agent proof, reviewed package/evidence lifecycle and named Windows policy/recovery proof, retained failures and actual final human review. Qualification implementation and preparation do not themselves establish completion.

The dedicated development protocol and verifier label results as functional-security qualification, with productivityQualified=false. They cannot produce a measured manual baseline. Fresh protected provisioning and actual interactive application approval remain necessary before the selected native work. Use only the approved separately managed local inference configuration; if it is unavailable, obtain setup direction without automatic download or substitution. Stale/consumed/uncertain bundles are never replayed.

All historical records remain intact: the earlier interrupted extension trial and qualification-only agent run, the interrupted statistics trial, the cache-blocked repeat, and the AI-assisted unverified repeat. Passing component checks demonstrate correctness only for those cases. Raw timing/rework and assistance disclosures are not repaired or relabelled. No unassisted comparative baseline is available.

The [deferred productivity evaluation](deferred-productivity.md) requires a separately agreed prospective protocol and eligible actual measurements before any productivity claim. Real-team, fleet, general repository execution, full application, private-data/DLP and production readiness remain unqualified. Final development acceptance cannot grant broader execution permission or satisfy the deferred evaluation.
