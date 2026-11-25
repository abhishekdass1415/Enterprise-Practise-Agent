---
type: structure-outline
repos: []
date: 2026-11-15
status: approved-p0-in-progress
flow: question -> research -> system-design -> plan -> implement
---

# Enterprise coding agent: implementation plan

## Summary

Implement the approved TypeScript/Node LTS/Ink application in bounded vertical slices. Begin with harmless fixtures and durable human approval/evidence, prove recovery and workspace ownership, then qualify Windows enforcement and local inference independently. Combine them only after both pass; qualify all eight languages before the measured enterprise pilot.

System Design and Program Design are approved. The user explicitly approved this plan starting with P0 on 15 November 2026. Execute only within its phase gates; generated Genesis specification/plan reviews and specific privileged actions remain separate requirements. Hardware, exact Windows build, model/runtime, isolation helper, enterprise policy values and representative tasks remain external inputs. The plan locates their blocking gates instead of inventing them.

## Desired end state

On a qualified Windows 11/native PowerShell device, a developer can submit a bounded task in one existing repository, approve its plan, observe sequential constrained work and verification, cancel/resume safely, and review a truthful diff/evidence report. Local approved inference may vary by qualified device; no silent substitutions. SQLite via better-sqlite3 holds authority/evidence references; large artifacts are sanitized files. One writing session per workspace, unlimited repair count with no-progress pause, and mandatory enterprise denial/fail-closed behavior apply throughout.

Languages: Python primary, plus Rust, TypeScript, C, C++, C#, Java and SQL on actual employee toolchains. SQL executes only against explicitly approved local test databases/disposable fixtures. Production/deployment, agent pushes/PRs, autonomous merging, cross-repository changes, subagents/reviewer agents, general plugins/MCP, Windows 10/Linux/macOS and employee personalization are excluded/deferred.

## Implementation overview

- [ ] P0: Qualify prerequisites and establish the Genesis project record.
- [ ] P1: Deliver one fixture-backed terminal/approval/evidence flow.
- [ ] P2: Prove crash recovery and exclusive workspace ownership.
- [ ] P3: Qualify native Windows execution controls on harmless canaries.
- [ ] P4: Qualify one actual local model configuration without real repository access.
- [ ] P5: Complete a bounded task in a disposable repository using the qualified integrations.
- [ ] P6: Qualify the eight-language environment matrix and local SQL fixtures.
- [ ] P7: Package the reviewed setup/evidence lifecycle and run the measured team pilot.

```text
P0 -> P1 -> P2 -> P3 ----+
                 P4 ----+-> P5 -> P6 -> P7
```

P3 and P4 are independent qualification gates after the core contracts exist. They may be investigated separately; this diagram does not add parallel tool execution inside a product task. P5 requires both. When a phase is blocked by an external input, finish independent authorized work and report the blocker; do not mark skipped qualification as passed.

## Current state and command truth

The workspace currently contains planning artifacts, no package.json, product source, test commands, Genesis state or Git checkout metadata observed at root. On 15 November 2026, read-only inventory observed Node v22.23.3, npm.cmd 12.0.2 and Git 2.47.0.windows.1. This is the authoring machine, not proof of fleet compatibility. The `npm` PowerShell wrapper was blocked; `npm.cmd --version` succeeded. No execution-policy change is proposed.

Current runnable inventory commands:

```powershell
node --version
npm.cmd --version
git --version
```

Every npm build/test/qualification command below is **prospective**: create and inspect its package script in the stated phase before running it. No existing test is claimed. Do not run npm ci before a reviewed package.json and lockfile exist. Dependencies/remote downloads, runtime changes and privileged setup still follow environment approval requirements.

Proposed script contract after bootstrap:

| Script | Intended invocation/meaning | First phase |
| --- | --- | --- |
| typecheck | tsc --noEmit, approved strict/ESM config | P1 |
| build | tsc, source -> dist | P1 |
| build:test | tsc -p tsconfig.test.json, src/test -> dist-test | P1 |
| test:flow | build:test then node --test dist-test/test/task.test.js dist-test/test/authority.test.js dist-test/test/ui.test.js | P1 |
| test:recovery | build:test then node --test dist-test/test/recovery.test.js dist-test/test/execution.test.js | P2 |
| test:context | build:test then node --test dist-test/test/context.test.js | P1/P2 |
| verify:windows | build:test then node --test dist-test/test/windows.integration.test.js | P3 |
| verify:model | build:test then node --test dist-test/test/model.integration.test.js | P4 |
| verify:repository | build:test then node --test dist-test/test/repository.integration.test.js | P5 |
| verify:languages | build:test then node --test dist-test/test/languages.integration.test.js | P6 |
| verify:package | built package/install smoke and evidence/retention checks | P7 |

Use Node's test/assert facilities where sufficient, no extra test framework by default. Integration scripts require explicit fixture/configuration input; missing prerequisites produce a blocked/non-success result, not an all-skipped pass. Deterministic unit/flow checks must not silently contact real models or execute unrestricted tools.

## P0: Qualify prerequisites and establish the Genesis project record

### Result and dependencies

After plan approval, create a reproducible development baseline and durable Genesis context without starting product behavior prematurely. Preserve all artifacts and existing local state. Requirements: System Design approval, Program Design approval and explicit approval of this implementation plan.

### Change outline

- Inspect current workspace, Git/Node/npm and any existing Genesis install. Do not overwrite an installation, reinitialize existing state or reorganize artifacts. Use the supplied official Genesis Kit and approved Ponytail full; pin the kit revision and retain license/provenance. An in-workspace tool checkout is a possible installation destination; exact installer writes must be reviewed, and writes outside writable roots require scoped approval.
- Inspect Genesis help, installed skill and discovery report before write adoption. Establish a new-product workflow only on the correct workspace. If Git initialization is needed, include that exact operation in the approved setup action; do not assume the repository already exists.
- Import FR/NFR/AC references and approved decisions from the consolidated design, preserving actual approval sources. Prepare generated SPEC/PLAN views. Genesis requires explicit review of the generated specification/plan; never reinterpret an unrelated chat approval as approval of changed generated content. Do not mark tasks complete by editing state.
- Record actual Windows edition/build/architecture when available; current runtime inventory is not enterprise inventory. Qualify a supported Node LTS with compatible released TypeScript/Ink/React/better-sqlite3 versions. Inspect package metadata/prebuilt support and shipped SQLite; choose exact pins and lockfile. No silent global runtime change.
- Create a small project package only after the setup/spec/plan gates allow it. Prefer ESM/NodeNext and normal tsc build; no bundler, ORM or monorepo framework without demonstrated need. Review installation steps before downloads/native compilation.

Expected durable output: pinned toolchain/Genesis provenance, approved generated views and scoped active tasks, dependency compatibility record, exact lockfile/build configuration when permitted. Suggested files: package.json, package-lock.json, tsconfig.json, tsconfig.test.json, .gitignore and documentation of actual commands; no empty source-module scaffolding.

### Validation

**Automated verification**

- [ ] Inventory commands above; record versions and exact results.
- [ ] After Genesis setup, use its installed help to verify the supported forms of spec check, plan check and status. Checks validate content/state; they are not human approval.
- [ ] On a temporary approved setup target, verify the chosen better-sqlite3 loads, report sqlite_version(), and demonstrate an actual commit/rollback with foreign-key enforcement. Record architecture/binary provenance.
- [ ] With reviewed manifest/lockfile present: npm.cmd ci reproduces dependency installation. Setup failure remains a failure, not permission to swap dependencies silently.

**Manual verification**

- [ ] Review Genesis discovery/import report and generated specification/plan; preserve existing artifacts and only record approvals actually given.
- [ ] Review Node/library versions, Windows packaging/architecture and native build requirements. IT approves/provisions any privileged helper setup later; product commands never inherit blanket elevation.

**Exit gate:** reproducible dev setup and legitimate Genesis phase approvals. A native dependency failure blocks proceeding with that integration; propose a supported change for review. This phase does not qualify a local model or sandbox.

## P1: Deliver one fixture-backed terminal/approval/evidence flow

### Result and dependencies

Depends on P0. A developer can run the terminal, submit a synthetic task, inspect a bounded plan, approve/revise/cancel it and receive a persisted, truthful fixture result. No real repository actions or unrestricted shell are enabled.

### Change outline

Start with src/cli.tsx, ui.tsx, task.ts, contracts.ts, policy.ts, store.ts and evidence.ts only as needed. Add context.ts for relevant context/provenance and a scripted model/runner fixture under test support. Scripted test behavior must not become an approved-model fallback in production.

Create the minimum schema for session/task, plan revisions, approval source/time/scope, configuration snapshots, attempt intent/result and evidence references. Treat database/model input as unknown until runtime validated. UI callbacks submit directions; they do not call tools or write arbitrary approval rows. Reject stale UI approval of an older plan revision. Bind actual human choices to the displayed revision.

```text
Ink input -> task -> fixture plan -> human approval
          -> validated synthetic action -> fake observation
          -> SQLite/artifact report -> Ink evidence summary
```

Implement explicit phases/outcomes, pending questions and queued steering. Current enterprise denial is checked independently of old approval. Introduce sanitization before model/UI/artifact/export exposure; cover repository input and errors, not only stdout. Synthetic canary tests establish mechanics, not a complete secret-detection guarantee.

### Validation

**Automated verification**

- [ ] npm.cmd run typecheck; npm.cmd run build; npm.cmd run test:flow; npm.cmd run test:context.
- [ ] Verify no auto-approval, stale/forged approval rejection, invalid tool arguments and project/model text failing to create authority.
- [ ] Verify model configuration absence pauses production-model work and test seams cannot silently enable a real runner.
- [ ] Verify a no-progress case pauses, while a productive fixture continues beyond three unsuccessful repairs without a hidden attempt cap.
- [ ] Verify secret canaries, chunk splits, metadata/errors and terminal escapes do not leak through context/UI/export paths under the fixture handling policy.

**Manual verification**

- [ ] Inspect Windows terminal conversation, plan controls, visible repository/session, progress, questions and truthful final outcome; exercise cancel and request-changes.
- [ ] Confirm fixture mode is clearly identified and cannot be mistaken for enterprise task completion or security qualification.

**Exit gate:** one end-to-end fixture task with attributable human approval and evidence, plus negative authority tests. No enterprise source/credentials.

## P2: Prove crash recovery and exclusive workspace ownership

### Result and dependencies

Depends on P1. Temporary real SQLite/artifact state and controlled child-process fixtures demonstrate safe recovery, cancellation/resume and one workspace writer across two application processes. This proves application mechanics, not native sandbox containment.

### Change outline

Extend store.ts/evidence.ts/task.ts/execution.ts with short intent/result transactions and versioned migrations. Finalize sanitized artifacts before committing references; identify missing/orphan/mismatched artifacts without inventing completion or silently deleting uncertain evidence. Record actual model/configuration provenance.

Implement canonical Windows workspace ownership using stable session/task/owner identity and process/attempt evidence. Do not rely only on case-normalized path strings, a PID or an expiring timer. Add junction/alias/worktree cases. If shared Git metadata is not safely modeled, conservatively serialize the affected repositories or report unsupported cases instead of allowing conflicting writers.

Use harmless known child processes solely in integration tests. Reconcile intent-never-invoked, effect-without-result, artifact-without-reference, surviving-child and storage-write failure separately. Hold mutation authority while a child may still mutate. Preserve edits; no blind replay or rollback.

### Validation

**Automated verification**

- [ ] npm.cmd run test:recovery; repeat P1 checks once after these changes.
- [ ] Kill controlled fixture processes at intent/result/artifact boundaries; reopen actual temporary storage and verify uncertain status and explicit resume.
- [ ] Two independent app processes cannot both mutate one canonical workspace; read-only sessions obey policy. Alternate path spellings/junctions do not bypass the rule.
- [ ] Cancellation that cannot establish child termination does not falsely release ownership or report effects reversed.
- [ ] Transaction failure/foreign-key failure cannot leave fabricated approvals or verified state. Verify migration failure preserves recoverable prior state.

**Manual verification**

- [ ] Review recovered task/output and confirm the report explains uncertainty and next action without claiming automatic cleanup.
- [ ] Review default local storage location proposal against enterprise policy before real evidence use.

**Exit gate:** crash-case matrix and ownership tests pass on the qualified development Windows environment. Required evidence cannot be missing/stale and still count as verified.

## P3: Qualify native Windows execution controls on harmless canaries

### Result and dependencies

Depends on P2, actual Windows build/architecture and enterprise control requirements. Qualify one selected runner path before real repository/model-directed access. This is an evidence gate, not a promise that a preview runtime is suitable.

### Change outline

Evaluate existing native mechanisms/runtime first; platform helpers are allowed but no product is yet selected. Record candidate revision/license/setup requirements and threat assumptions. IT reviews any administrator provisioning. Obtain required approval for the specific provisioning action; the helper-design approval is not an installer approval.

Bind execution.ts to preflight/execute/reconcile. Cover read/search/edit/Git as well as shell descendants. Keep approval/policy/database/artifact authority inaccessible to tool processes. Enforce effective read/write paths, network/loopback restrictions and constrained environment. The application needs its approved local model connection; repository scripts do not receive blanket host-loopback access. Mediate documentation fetches and dependency networking separately where needed.

No 'run unsandboxed on failure' fallback. Missing or unprovable required capability produces a blocked result. Any custom helper should expose only the minimum validated execution contract, not arbitrary privilege or policy-edit APIs.

### Validation

**Automated verification**

- [ ] Create then run npm.cmd run verify:windows with explicit test policy/canary fixture configuration.
- [ ] Demonstrate allowed workspace/toolchain access and denied out-of-scope file access, credential canaries, app state/policy/evidence mutation, path aliases/symlink escapes and direct unauthorized egress.
- [ ] Demonstrate child containment/termination limitations honestly; cancellation/restart cannot bypass ownership. Required-control failures block all affected tools.
- [ ] Verify approved local fixture access is narrow and does not silently open all local services; test denied network effects, not just a permitted hostname.

**Manual verification**

- [ ] IT/security review effective policy, helper setup/uninstall footprint and actual privilege levels. A passing mock test is insufficient.
- [ ] Validate native PowerShell and per-user/machine toolchain access on the actual Windows baseline. Record unsupported combinations.

**Exit gate:** reviewed native boundary evidence. If no candidate satisfies policy, keep real execution disabled and return the concrete design gap; do not redefine security requirements to force progress.

## P4: Qualify one actual local model configuration

### Result and dependencies

Depends on P1/P2 contracts and an actual inventoried device, approved model/runtime artifact and permitted setup sources. It may be qualified independently of P3 using harmless fixtures. No enterprise source or unrestricted repository tools.

### Change outline

Implement model.ts using the simplest sufficient local protocol/HTTP integration; no multi-provider router or extra model SDK by default. Pin actual model/version/quantization/template/runtime/context settings and policy approval. Verify no cloud fallback or hidden model substitution. Setup/downloads require explicit permitted action and provenance.

Validate streaming/protocol/tool arguments, sequential proposals, result replay, cancellation, unavailable/changed configurations, context selection/freshness and sanitization. The scripted P1 model remains test-only.

### Validation

**Automated verification**

- [ ] npm.cmd run verify:model with explicit approved local configuration; no configuration means blocked, not an all-skipped pass.
- [ ] Exercise valid and malformed calls, repeated tool results, one-call-at-a-time application behavior, cancellation and explicit model replacement.
- [ ] Verify configuration identity and timing/evidence recorded. Capture actual memory/latency on the actual device without extrapolating fleet capacity.

**Manual verification**

- [ ] Review artifact/license/enterprise permission, internal-only traffic and local endpoint exposure. A localhost address alone is not the review.
- [ ] Judge whether the model can follow bounded plans and meaningfully use fixture tools; publisher benchmarks are insufficient.

**Exit gate:** one demonstrated eligible configuration. Hardware remains a blocker until supplied; there is no assumed GPU or minimum purchase requirement.

## P5: Complete a bounded task in a disposable repository

### Result and dependencies

Requires P2, P3 and P4 pass. First real end-to-end source edit/test/diff uses harmless disposable code under the qualified runner and approved local model. Begin with a small Python task without redefining eight-language pilot scope.

### Change outline

Connect model/context/task/policy/execution/store/evidence/UI. Discover current interpreter/environment/test command from evidence, ask about uncertainty, preserve dirty state and request approval before overlapping changes. Snapshot relevant baseline/provenance for attributing task changes; do not assume Git diff alone covers untracked files or all effects.

Exercise approved edit, verification failure with productive repair, no-progress pause, correction/material revision, cancellation/explicit resume and final report. No commit/push/PR/deployment. Disabled tools remain disabled even if the model asks.

### Validation

**Automated verification**

- [ ] npm.cmd run verify:repository; rerun affected flow/recovery/native/model checks when integration changes warrant it.
- [ ] Real edit/test/diff produces expected task result and actual evidence. Dirty overlapping and non-overlapping fixture cases preserve original work.
- [ ] Verify stale approval, policy change and tool-output instruction injection do not authorize new effects. Do not count model self-report as test evidence.

**Manual verification**

- [ ] Review terminal usability and task diff/checks/limitations, including failures and partial results.
- [ ] Confirm the setup never sends source to an external model or weakens required controls to make a test pass.

**Exit gate:** reproducible disposable repository slice under actual qualified components, including negative paths. This is not yet a real enterprise pilot.

## P6: Qualify the eight-language environment matrix and SQL fixtures

### Result and dependencies

Depends on P5 and team-supplied actual toolchains/commands/representative cases. Each required language has demonstrated editing/verification support on the actual Windows environment; SQL is limited to approved local fixtures.

### Change outline

Add minimal fixture projects only as their toolchains are known; reuse generic repo/environment/tool operations before creating language-specific machinery. Record compiler/runtime/SDK/build/test versions and dependency sources. A language name alone does not pick Cargo/npm/MSBuild/Maven/CMake or a SQL dialect.

Include Python, Rust, TypeScript, C, C++, C#, Java and SQL. Include approved environment setup/dependency changes and denial/missing-toolchain behavior. SQL schema/data/fixture creation or destruction must have explicit permitted scope; repository revert is not database rollback.

### Validation

**Automated verification**

- [ ] npm.cmd run verify:languages with an explicit matrix and fixtures. Required missing cases are blocked/not qualified, not success through skipped tests.
- [ ] Each language demonstrates one representative bounded edit with expected verification and truthful evidence; failed/missing environment cases do not claim success.
- [ ] Local SQL fixture tests include approved changes and rejected shared/production targets, secret handling and non-file effects.

**Manual verification**

- [ ] Project leads confirm representative tasks and commands match the employee environments; no full language-by-OS matrix is assumed.
- [ ] Review environmental limitations and unsupported versions clearly in the support record.

**Exit gate:** documented coverage for all eight languages on named real toolchains, or explicit outstanding blockers. Python-only completion cannot close this phase.

## P7: Package reviewed setup/evidence lifecycle and run the measured pilot

### Result and dependencies

Requires P0-P6 plus actual enterprise policy values, retention/access decisions and real team tasks/acceptance checks. Deliver a repeatable reviewed install path and measured pilot results. Do not claim production readiness merely because fixtures pass.

### Change outline

Package the single Node application and required helper integration using the qualified Windows architecture/runtime. No dependency/model download or elevated action is hidden in ordinary task execution. Include clear startup/preflight failures and uninstall behavior that preserves work/evidence under policy.

Finalize local state permissions, readable sanitized export, retention/cleanup policy, backup/recovery expectations and telemetry settings. Central audit collection remains an unresolved product choice; choose local-only pilot operation explicitly with the owner rather than silently building or claiming a central service. Record app identity and state paths once chosen; no need for a branding project.

Team supplies actual tasks and checks. Measure human baseline before numerical improvement targets. Track correctness, wall-clock/active human time, review/rework, failures, blocked cases and policy incidents. No assumed ten-task count or fixed success percentage.

### Validation

**Automated verification**

- [ ] npm.cmd run verify:package plus current affected automated suites on supported Windows devices.
- [ ] Fresh install/start/cancel/resume/export/uninstall smoke; no policy bypass, secret exposure or missing-artifact false verification.
- [ ] Run the agreed task matrix with recorded app/model/helper/toolchain versions and retain unsuccessful attempts.

**Manual verification**

- [ ] IT/security approve effective controls, credentials, sources, retention and deployment footprint.
- [ ] Developers review real diffs and evidence; compare outcomes and human effort to baseline. Product owner decides acceptance against agreed targets.

**Exit gate:** reviewed evidence and actual pilot acceptance. Any missing requirement remains unfinished; no automatic claim of enterprise readiness.

## Requirement and phase traceability

| Requirements/gates | Primary phases |
| --- | --- |
| FR-02/FR-10, AC-01 | P1, P5 |
| FR-03/FR-04/FR-09, AC-02/03/09 | P2, P3, P5 |
| FR-05, AC-04 | P1, P5 |
| FR-06, AC-05 | P1, P4, P5 |
| NFR-02/03, AC-06/07 | P1 canaries, P3 real enforcement, P5/P7 integration |
| FR-08, AC-08 | P4, P5 |
| FR-01/07, NFR-01/05, AC-10 | P5 initial slice, P6 full language coverage, P7 actual pilot |

## Open questions and gates

| Missing item | Owner | First blocker |
| --- | --- | --- |
| Actual Windows build/architecture and device resources | Pilot team/IT | P3/P4 |
| Concrete mandatory policy/source/path/credential controls | Enterprise security/platform | P3; real-data handling |
| Reviewed isolation candidate/setup action | Technical evaluation + IT | P3 |
| Approved model/runtime/protocol/artifact | Technical evaluation + owner | P4 |
| Actual language toolchains/SQL engines and fixtures | Project leads | P6 |
| Real tasks and acceptance checks/baseline | Team/product owner | P7 |
| Retention/access/telemetry and central collection decision | Enterprise owner/security | P7 |
| Exact dependency versions/native artifacts | P0 qualification | P1 |

No new architecture is selected to fill an unknown. A failed qualification may require an updated design/plan and human judgment; do not silently substitute a model, driver or weaker enforcement. The approval sought is for this ordered, gated plan, not a claim that external inputs or gates are already satisfied.

## Evidence and approval record

Sources: [approved technical design](../system-design/10-consolidated-technical-design.md), [current baseline](../design-baseline.md), [local inference research](../inference/01-internal-inference-research.md), [platform research](../system-design/08-platform-enforcement-research.md), [Windows scope](../system-design/09-windows-first-deployment.md) and the linked topic contracts.

A read-only gap audit checked phase order, enforcement of all tool paths, uncertain side effects, model/device gates, unlimited repairs and eight-language scope. Only inventory commands ran during plan preparation; no product tests, downloads, installations, Genesis state, Git initialization or code were created. The RPI outline final-answer template was unavailable through the source fetch; its process/template and prose/visual guidance were read.

System Design and Program Design approvals are actual chat decisions on 15 November 2026. Implementation-plan approval was explicitly given on 15 November 2026; P0 is in progress. After approval, begin with P0 and the mandated Genesis review gates. Do not claim that this plan approval alone is permission to run privileged installers or sign off a generated specification the user has not reviewed.


## P0 execution checkpoint — 15 November 2026

Plan approval received; P0 started. The pinned local Genesis CLI initialized new-product state and the imported root SPEC.md passes the structural check (25 requirements), awaiting human review. An isolated package/lockfile probe passed better-sqlite3 native load/commit/rollback/foreign keys, Ink/React imports and strict TSX typechecking on Node 22.23.3 Windows x64. This is development compatibility evidence, not product/fleet qualification.

Root Git initialization was rejected through the approval tool, so no root Git baseline is claimed and no retry is authorized by this checkpoint. P0 remains unchecked/incomplete. Full evidence, setup warning/correction and next gates: ../p0/01-setup-and-qualification-report.md. No product implementation started.

## Git setup prerequisite resolved — 15 November 2026

User supplied https://github.com/abhishekdass1415/Enterprise-Practise-Agent.git. Verified no remote refs; initialized the local root on main and added origin after approved tool requests. No commit/push. The prior initialization rejection remains historical, not a current blocker. Genesis specification/plan reviews remain pending.
