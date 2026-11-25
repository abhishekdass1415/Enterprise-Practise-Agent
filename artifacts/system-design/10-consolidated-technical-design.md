---
type: design-tdd
repos: []
date: 2026-11-15
status: system-and-program-design-approved
flow: question -> research -> system-design -> plan -> implement
---

# Enterprise coding agent: consolidated technical design

## Summary

Build one local TypeScript application on Node.js LTS with Ink/React. It runs a single coordinating agent with sequential tools, connects to a separately managed model service on the same developer machine, and stores task authority/evidence in local SQLite with sanitized artifact files. Initial delivery is native Windows 11/PowerShell. Python is primary; Rust, TypeScript, C, C++, C#, Java and SQL also require tested support on actual employee toolchains.

The developer approves a bounded plan. The application, not model prose, checks approval and enterprise policy before execution. There is no repair-attempt cap; no-progress work pauses for direction. One session may mutate a workspace at a time. Missing required controls block execution. The user approved System Design as the basis for detailed Program Design on 15 November 2026. Program Design was also approved on 15 November 2026. The implementation plan and product implementation remain unapproved.

This is the current integrated review document. It supersedes stale current-state or open-choice wording in earlier topic drafts; those files remain provenance. New technical contract details below are proposals for this review, not retroactively approved decisions.

## Scope and requirement references

Identifiers organize existing requirements; they add no features.

| ID | Confirmed requirement |
| --- | --- |
| FR-01 | Existing local repository, one repository per task; investigate bugs, small features/fixes and verification. |
| FR-02 | Explicit bounded plan approval before state changes; material expansion requires renewed approval. |
| FR-03 | One coordinator, sequential tools and one writing session per workspace. |
| FR-04 | Cancellation attempts interruption, preserves work/evidence; explicit resume inspects current state. |
| FR-05 | Unlimited repair count within scope; pause when no new evidence or viable next step exists. |
| FR-06 | Relevant task context with provenance, approved internal instructions/workflows and policy; no automatic cross-task conversation/learning promotion. |
| FR-07 | Repo search/read/edit, Git inspection/diff, approved shell work, approved documentation fetching and evidence export. |
| FR-08 | Local inference, approved validated device-specific configurations, no silent download/substitution; visible checked changes. |
| FR-09 | Local structured records and sanitized artifacts, revision-bound approvals and uncertain-action recovery. |
| FR-10 | Visible repository/plan/actions, clear questions and final outcome/diff/checks/limitations for human review. |
| NFR-01 | Windows 11/native PowerShell initially; eight agreed languages on actual pilot toolchains. |
| NFR-02 | Mandatory enterprise restrictions outrank project preferences/developer requests; unavailable controls fail closed. |
| NFR-03 | Scoped filesystem/network access, approved credential handling, secrets excluded from model context/export and required sanitization before exposure. |
| NFR-04 | Recoverable state with preserved provenance; no universal rollback, tamper-proofness or exactly-once-effects claim. |
| NFR-05 | Evaluate correctness, completion time and human rework against an observed baseline; targets follow measurement. |

Excluded/deferred: production/deployment, agent pushes/PRs, autonomous merging, cross-repository changes, subagents/automated reviewer agents, general plugins/MCP, individual adaptation, Linux/macOS and Windows 10. SQL runs only in explicitly approved local test databases/disposable fixtures; shared database access remains undecided. Existing user work must be preserved and overlap requires direction.

## System Design

### One application owns workflow; tools receive constrained authority

```mermaid
flowchart TD
    User[Developer] --> UI[Ink terminal]
    UI --> Coordinator[Task coordinator]
    Coordinator --> Context[Relevant context + provenance]
    Context --> Model[Separately managed local model service]
    Model --> Proposal[Untrusted action proposal]
    Proposal --> Check[Application phase / approval / policy check]
    Check -->|permit| Tools[One constrained tool action]
    Check -->|deny or ask| UI
    Tools --> Sanitize[Observed result + sanitization]
    Sanitize --> Store[Local SQLite + artifacts]
    Store --> Coordinator
    Coordinator --> UI
    Check --> Store
```

These are responsibilities within the application, not microservices. Model serving is separate. A platform helper is permitted where required for validated enforcement, not selected. Enterprise IT may provision reviewed administrator-setup helpers; task execution does not inherit administrator authority.

The model, repository scripts and retrieved content are not authorities for approval/policy/evidence. The helper needs to constrain actual commands/descendants and access to app-state/policy files. Calling a path checker, using Node permissions or adding a lock alone does not establish containment. Protect the actual tool process boundary, including tools implemented inside the application; a shell-only sandbox is insufficient if other tools bypass it.

### Task phase, outcome and stop reason are separate

Proposed minimal phases:

```text
ready -> investigating -> awaiting_approval -> executing -> verifying
                              ^                |            |
                              |                +------------+ repair within scope
                              +---- material plan revision

active phase -> paused / cancelled / finished
paused or cancelled -> explicit resume + reconciliation -> permitted phase
restart with unfinished attempt -> reconciliation before any further mutation
```

`paused` retains a reason: user input, no progress, missing prerequisite, unavailable model/control, approval needed or uncertain execution. `finished` carries the agreed outcome: verified, unverified, blocked, failed or cancelled. A pause may report a blocked interim status without deleting resume state. Cancellation is reported even if a child process's effects remain uncertain; do not release workspace write ownership until that uncertainty is safely reconciled.

User corrections are processed before the next state-changing action; a separate task waits for completion or explicit pause/cancel. Inspection of history is not execution resume. No timer or silence grants approval. No numeric retry/time/cost limit is introduced here. Enterprise resource constraints are still an open policy input.

### Approval binds a plan revision, not unrestricted shell access

A plan describes the intended outcome, bounded paths/areas, planned action effects, checks, environment changes and uncertainties. Explicitly destructive operations name target and effect. Unknown details are disclosed rather than presented as exhaustive.

Each approval references the task/workspace, reviewed plan revision and scope, its actual developer source and time. Recheck current enterprise policy before every action. Retain previous revisions/decisions as history. A changed task outcome, expanded path/access/effect, newly destructive operation or policy-required action triggers review; a harmless clarification need not invalidate valid approval. Exact classification rules must be specified and tested during program design.

The UI records actual approval input, then displays application-owned state. Summaries, repository documents and model responses cannot manufacture approval. Reopening/cancelling/resuming a task does not automatically create a new approval.

### System messages retain identity and uncertainty

Proposed logical messages, independent of model protocol/storage format:

| Message | Essential contents |
| --- | --- |
| Action proposal | task, workspace, plan revision, tool kind, validated arguments, intended effects, source context |
| Authorization decision | permit/deny/ask, applicable approval reference, effective policy reference, reason |
| Attempt intent | unique attempt ID, action/configuration identity, approved scope, ownership reference, time |
| Observed result | attempt ID, observed status/exit where known, sanitized output/evidence references, timing, uncertain effects |
| User direction | task/plan reference, actual answer or cancellation/resume instruction, provenance |
| Final report | task/outcome/stop reason, plan/configuration references, task diff, checks/results, limitations |

Validate model tool arguments before execution and reject malformed or unknown actions. No model-provided 'safe' flag or effect declaration alone establishes permission. Source provenance/freshness are checked against current observations; unknown remains unknown.

### Persistence coordinates records but cannot make external effects transactional

Use SQLite for repositories/sessions, tasks, plan revisions, approvals, action attempts, model configurations and evidence references. These are logical record groups; exact SQL schema/table count is pending program design. Use separate sanitized artifact files for large outputs/diffs and readable review exports. Do not store secrets or permit task tools to edit approval/policy/evidence authority.

Commit action intent before invocation; if that commit fails, do not run the tool. After execution, sanitize/retain outputs and persist observed result. A crash between effects and result commit leaves uncertainty; inspect before retry rather than assume the action never ran. Preserve valid historic tool results across model changes.

Finalized artifacts and database references need explicit recovery for orphan/missing/mismatched files. Digests help identify drift, not prove tamper resistance against an authorized local writer. Missing required evidence blocks a verified claim. Do not auto-delete uncertain evidence as cleanup. Retention/access, backup/export and local-storage location remain policy-dependent.

Only one session may hold mutation authority for a workspace. Read-only sessions obey policy and cannot sneak a write through another tool. Identify canonical workspace/process/task ownership and reconcile surviving children before stale-owner release. Linked worktree/nested repository identity still needs concrete tests; do not use time alone as proof that ownership is stale.

### Local inference is configuration, not implicit fallback

Connect to the configured enterprise-approved local service. Record actual model/version and relevant runtime, quantization, context/template settings. Each permitted device configuration must pass pilot checks. Unavailable or incompatible service pauses dependent work and requests explicit setup/alternative input. No auto-download or silent substitution.

Keep the coordinator's model connection separate from tool network permissions: tool processes do not automatically gain access to every host-local service. SQL fixtures, local test servers and dependency access need explicit paths. Disable/unavailable cloud fallback is a deployment requirement, not assumed from a localhost URL. Exact serving product, hardware, protocol and model remain unresolved.

### Windows execution is gated by demonstrated controls

Native Windows 11/PowerShell is confirmed; edition/build/architecture inventory is missing. Prefer existing supported isolation mechanisms before custom native helpers. Current research identifies candidate native paths but does not validate one. IT setup may elevate a reviewed installer; coding commands still run with constrained authority.

The enforcement evaluation must cover filesystem read/write restrictions, app-state/policy protection, subprocess lifetime, no unrestricted fallback, network destinations/effects, approved local fixtures, per-user toolchains, path aliases and credential exposure. Documentation/dependency host allowlists alone do not restrict all operations on an allowed host. Mediate fetches and model access separately from arbitrary tool networking as needed.

Until controls pass, permit only development/testing against harmless synthetic fixtures under an approved validation plan. Do not represent a mock runner as secure execution or use missing enterprise policy to justify unrestricted access. This is a proposed delivery gate; it does not authorize starting implementation now.

### Evidence gates establish what may be claimed

| Gate | Required demonstration | Traces to |
| --- | --- | --- |
| AC-01 | No state change without applicable plan/approval/policy; material changes request approval | FR-02, NFR-02 |
| AC-02 | One tool at a time and exclusive workspace writer, including restart/child-process cases | FR-03, NFR-04 |
| AC-03 | Cancel/resume preserves work; uncertain effects reconciled without blind replay | FR-04, FR-09 |
| AC-04 | No fixed repair cap; no-progress case pauses with evidence/request for direction | FR-05 |
| AC-05 | Retrieved text and summaries cannot grant approval; stale evidence rechecked | FR-06, NFR-03 |
| AC-06 | Missing required controls block; denied paths/egress and protected state remain inaccessible | NFR-02, NFR-03 |
| AC-07 | No secret values exposed through model/output/export under validated handling cases | NFR-03 |
| AC-08 | Approved local model change visible; unavailability pauses without substitution | FR-08 |
| AC-09 | Intent/result/artifact crash cases preserve uncertainty; exports reflect actual provenance | FR-09, NFR-04 |
| AC-10 | Full task ends with diff/checks/limitations and human review on actual supported language/toolchain cases | FR-01, FR-07, FR-10, NFR-01, NFR-05 |

These are desired acceptance gates, not passing checks. They need executable fixtures plus human review and pilot data. No actual task, isolation, inference or persistence test has run.

### Delivery sequence moves from safe fixtures to a qualified pilot

This is an indicative order, not an approved implementation outline or task list:

1. Freeze program contracts/versions and define harmless acceptance fixtures and actual validation commands.
2. Deliver a fixture-backed terminal-to-task-to-approval-to-evidence flow, with no real unrestricted shell or enterprise code.
3. Validate persistence/recovery and workspace ownership using controlled child processes and synthetic workspaces.
4. Qualify a local model configuration on an actual Windows device; keep it independent of unrestricted tools.
5. Qualify native execution controls and policy/credential boundaries, then enable repository edits/verification under them.
6. Add environment verification cases for all eight agreed languages and local SQL fixtures; stage real tasks only after device/policy inputs are supplied.
7. Package the reviewed setup path and run the measured team pilot, retaining failures and human rework.

Program design and the later outline will give bounded file scope, real commands, dependencies and measurable phase exits. No dates or completion estimates are invented.

### Open items have owners and blocking points

| Item | Who supplies/resolves it | Blocks |
| --- | --- | --- |
| Windows edition/build, RAM/GPU/storage | Pilot device inventory/team | Model and isolation qualification, not document design |
| Model/runtime/protocol/configuration | Technical evaluation with enterprise approval | Real inference qualification |
| Native isolation helper and setup | Technical evaluation + enterprise IT/security | Real command execution |
| Concrete policy, permitted locations/sources, credentials | Enterprise platform/security | Enterprise access and security acceptance |
| Toolchains/repos/tasks/SQL engine | Team/project leads | Eight-language acceptance and real pilot |
| Retention/access, telemetry and central collection decision | Enterprise platform/security/product owner | Evidence lifecycle and deployment sign-off |
| Exact Node/Ink/SQLite/driver versions, schemas, paths, packaging | Program design + compatibility checks | Reproducible implementation plan |
| No-progress/material-change definitions, worktree identity | Program design with reviewed examples | Deterministic acceptance and recovery checks |

Unknown external inputs remain unknown. Synthetic fixtures can establish mechanics but cannot certify enterprise compatibility or productivity. The current research shortlist is not a selected model, driver or isolation library.

## Program Design

Status: Program Design explicitly approved by the user on 15 November 2026. The user also selected better-sqlite3. All code below is illustrative design inside this document, not product implementation. Exact package versions and native-helper/model qualification remain validation gates.

### A small executable composes ordinary modules

Proposed initial layout; split further only when a real responsibility requires it:

```text
src/
  cli.tsx          # startup, configuration checks, composition and shutdown
  ui.tsx           # Ink conversation, plan choices, status and evidence links
  task.ts          # coordinator, explicit transitions and queued user steering
  contracts.ts     # task/action/result types and runtime validation
  policy.ts        # effective rules, approval applicability and action decisions
  context.ts       # provenance-aware selection, summaries and freshness checks
  model.ts         # configured local endpoint, stream/protocol normalization
  execution.ts     # constrained operations, workspace ownership and cancellation
  store.ts         # SQLite transactions, migrations and artifact references
  evidence.ts      # sanitized artifact finalization, report/export and reconciliation
  schema.sql       # versioned initial schema; only if separate SQL aids review
test/
  task.test.ts
  recovery.test.ts
  authority.test.ts
  execution.test.ts
  context.test.ts
  model.test.ts
  ui.test.tsx
```

These names are proposed ownership, not a mandate to create empty files or one test per function. Keep the application one package. No agent framework, ORM, event bus, service container, vector store or plugin architecture is required. Platform-specific helper sources are added only after an enforcement candidate is selected.

### Task authority is a checked state transition

```ts
type Phase = 'ready' | 'investigating' | 'awaiting_approval'
  | 'executing' | 'verifying' | 'paused' | 'cancelled' | 'finished';
type Outcome = 'verified' | 'unverified' | 'blocked' | 'failed' | 'cancelled';
type Decision =
  | { kind: 'permit'; approvalId?: string; policyRef: string }
  | { kind: 'deny'; reason: string }
  | { kind: 'ask'; reason: string };
type Observation = {
  attemptId: string;
  status: 'succeeded' | 'failed' | 'uncertain';
  exitCode?: number;
  evidenceIds: string[];
  limitation?: string;
};
```

An optional approval ID only permits actions already classified as requiring no plan approval; its absence cannot bypass that check. `contracts.ts` accepts unknown external input and validates discriminants, tool kinds, fields, lengths and argument forms before constructing an internal action. TypeScript types alone do not validate model/network/storage data. The model does not provide a trusted `safe` or `verified` flag.

Keep executable operations specific: read/search, proposed patch, Git inspection/diff, constrained process invocation, mediated documentation fetch and evidence export. A process invocation carries executable/arguments or an explicit reviewed PowerShell script, cwd and constrained environment. Do not interpolate unknown model text into a shell command and assume the command name proves safety. Exact action schemas follow the runner's capability contract.

### The coordinator waits for one result before acting again

```text
runTask(taskId, dependencies, abortSignal):
  load task and reconcile unfinished attempts
  loop until a pause or final outcome:
    apply queued user direction before another state-changing action
    load current policy, plan, approval and relevant evidence
    build bounded context; request one model step
    validate response; handle question/plan/report as application events
    for an action:
      check phase, current approval, policy, overlap and workspace ownership
      persist attempt intent in a short transaction
      execute one constrained operation with cancellation
      sanitize and finalize attributable observed evidence
      persist result + state transition in a short transaction
    reassess verification, supported next step and need for direction
```

No retry-count loop bound is introduced. Failed malformed responses can be reported/repaired without executing them; repeated unusable responses fall under no-progress/unavailable capability rather than granting a less-validated execution path. A tool timeout is an observation with potentially uncertain effects, not proof of non-execution. Bound resource-specific operations only under explicit policy; no hidden repair budget.

For no progress, retain each attempted hypothesis, relevant new observation and proposed next step in task evidence. The model may flag a pause, and the application can detect exact duplicate/no-new-result cases conservatively. Do not claim a perfect semantic stagnation detector or choose an arbitrary repeat threshold. Validation must include productive repeated failures as well as identical unproductive loops; ambiguous continuation asks for direction.

### Only external effects need replaceable test seams

Pass a model-step function and a constrained-runner object into the coordinator. Tests can supply scripted responses and harmless fake results; production can only select approved runtime configurations. These seams permit deterministic interruption/authority tests, not a general provider/plugin ecosystem.

```ts
type NextModelStep = (context: TaskContext, signal: AbortSignal)
  => Promise<unknown>;
type ConstrainedRunner = {
  preflight(policy: EffectivePolicy): Promise<ControlStatus>;
  execute(action: ValidatedAction, permit: ExecutionPermit,
    signal: AbortSignal): Promise<Observation>;
  reconcile(attemptId: string): Promise<Observation>;
};
```

The named supporting types are conceptual contracts to finish with the selected runner; do not create opaque permits that merely trust model declarations. Production preflight must fail closed when required controls cannot be established. No raw `spawn` escape hatch on failure. All task-access tools, not only shell calls, need the same effective boundary. Existing controller filesystem access must not become arbitrary model-directed access to app-state or secrets.

`model.ts` normalizes the selected local protocol using Node HTTP/fetch capabilities where sufficient. Do not add a model SDK or multi-provider router without need. Validate endpoint/configuration under enterprise policy and keep model connectivity separate from tool connectivity. Streaming events update the UI only after validation/sanitization; tool calls remain proposals. A test-only scripted model is not a production fallback.

### Short database transactions bracket external operations

Selected driver: `better-sqlite3`, explicitly chosen by the user on 15 November 2026, subject to Windows/Node compatibility qualification. It provides prepared statements and synchronous transaction callbacks. Keep transactions short and never hold one open across model/tool/network calls. Do not put `await` inside its transaction callback. The library's documentation describes synchronous operation and transaction behavior. [API](https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md).

Node's built-in `node:sqlite` is an alternative, but the reviewed v26 documentation labels it release candidate; avoiding a third-party dependency trades against that API-maturity consideration. The user selected better-sqlite3; node:sqlite remains comparison history, not the chosen integration. [Node SQLite](https://nodejs.org/api/sqlite.html). No package has been installed.

Start from related records, not a duplicated mutable state file plus authoritative event store:

```text
repositories -> sessions -> tasks -> plan_revisions -> approvals
                              |          |
                              +------ action_attempts -> evidence_refs
                              +------ model_config_snapshots
repositories -> workspace_ownership
schema_version records migration version
```

Use generated stable IDs, parameter binding, explicit foreign-key enforcement and appropriate uniqueness/check constraints. A unique workspace ownership key coordinates application sessions; native process/access controls protect actual effects. Acquire/check ownership transactionally; commit before execution. Track session/task, process/attempt identity and owner token. Reconcile suspected stale ownership and surviving children before replacement; never steal on a timer alone.

`beginAttempt` commits intent and applicable state before the runner starts. `finishAttempt` persists observed results and linked evidence; a storage failure stops further mutation and leaves an uncertain attempt to reconcile. An attempt can exist without ever having been invoked. Database status cannot prove external process termination.

Keep large data outside SQLite. `evidence.ts` writes only sanitized bytes to approved staging storage, finalizes artifact identity and commits the reference afterward. Validate missing/orphan/mismatched artifacts after interruption. Raw secret output is not a debug fallback. A sanitizer must handle chunk boundaries, terminal-control sequences and error paths before model/UI/export exposure; uncertain compliance blocks exposure. The exact secret-handling controls require enterprise definition and adversarial validation, not a regex-only guarantee.

Choose local storage paths after the application identity is agreed. Schema migrations run only through application-owned versioned code, under setup policy, and must not rewrite historical approval meaning. Journal mode, driver/runtime versions and filesystem flush behavior need a qualification check. Do not enable WAL merely by copying a library example; verify the shipped SQLite includes the documented corruption fix if WAL is chosen. Large export work must not stall cancellation/UI responsiveness.

### UI callbacks submit directions rather than invoke task tools

```text
App
  RepositoryAndTaskStatus
  Conversation
  PlanReview       -> approve / requestChanges / cancel
  ExecutionStatus  -> cancellation request
  EvidenceSummary  -> inspect / export via approved application operation
  TaskInput        -> direction queue
```

Ink renders coordinator snapshots/events. Callbacks enqueue actual user directions; they do not directly write approval rows or run commands. Capture approval against the displayed plan revision and reject a stale UI approval if the plan changed. Questions remain pending without a default acceptance. Model tokens do not become terminal escape sequences or authoritative UI controls.

`cli.tsx` composes modules, opens state, checks configuration and presents required-control/model limitations. Shutdown requests cancellation/reconciliation and finalizes durable state where possible; never infer all child effects ended from the UI process exiting. The exact Windows process-supervision integration belongs to runner qualification.

### Tests demonstrate invariants, not copies of private functions

Use Node's built-in test runner and assertion APIs where sufficient; its official documentation provides the test execution/mocking facilities. [Node test runner](https://nodejs.org/api/test.html). Build/type-check TypeScript with a compatible compiler; proposed scripts in the later implementation outline must be labelled prospective until `package.json` exists.

Test the real SQLite storage on temporary local databases for crash/transaction cases; use fake model/runner seams for coordinator authority cases. Native containment must use actual helper/Windows integration tests, not mocked `permit` responses. Test fixtures are disposable and must not touch personal paths, real credentials or enterprise databases.

Required meaningful cases: stale/forged approval; invalid action arguments; denied policy after old approval; steering before mutation; productive failures versus no-progress pause; cancellation with partial/uncertain action effects; incomplete intent/result commits; missing/tampered artifact reference; two competing workspace writers; summarization retaining authority/uncertainty; model unavailable/changed without silent fallback; secret output split across chunks; unsafe terminal control output; and full fixture flow from task through human approval to truthful evidence report.

Published Ink metadata currently describes an ESM package and Node engine requirement. Pin an actual release and compatible React/types/compiler versions, then verify actual Windows terminal behavior rather than treating moving branch metadata as a lockfile. [Ink package metadata](https://github.com/vadimdemedes/ink/blob/master/package.json). Propose a normal TypeScript build and package-local dependencies; no monorepo/build framework is needed. Exact ESM/compiler settings and installation packaging are to be pinned after dependency qualification.

### Validation gates retained for implementation planning

1. better-sqlite3 is selected. Verify and pin its exact version, Windows binary/build path, bundled SQLite version and transaction behavior with the selected Node release.
2. Verify exact Node/Ink/React/TypeScript/dependency versions and minimum Windows architecture; these are compatibility work, not a request to choose every patch version manually.
3. Bind the constrained-runner/model contracts to validated candidates when device/policy inputs exist. Until then, the later outline must keep production enablement behind explicit gates, without implying those integrations are proven.

The complete Program Design was approved by the user. This permits conversion into a bounded implementation outline; it does not authorize product execution or waive the validation gates above. No source files, dependencies, database, helper or model were created by this document edit.

## Patterns to Follow

There is no product source or test convention yet: the workspace contains planning artifacts. Follow the approved single-application/sequential-tool pattern; keep UI, authority and observations distinct; use transactional storage where required; prefer existing mechanisms and minimal dependencies. Use targeted tests for meaningful state/security/recovery behavior rather than tests that mirror implementation.

## Provenance and approval status

Current source index: ../design-baseline.md. Inputs: Stage 1-7 behavior contracts, inference/03-local-inference-contract.md, system-design/02-architecture-decisions.md, 04-task-state-and-evidence.md, 06-persistence-and-recovery-design.md, 07-workspace-ownership-and-enforcement.md and 09-windows-first-deployment.md. Prior research is linked from those files.

Latest corrections govern: no repair-count limit; Windows 11 initially; per-device inference and validated model variation; TypeScript/Node LTS/Ink; SQLite/artifacts; exclusive workspace mutation; IT may provision reviewed helpers. No company-wide model/server, all-OS pilot or fixed three-attempt limit remains active.

System Design approved by the user on 15 November 2026 as the basis for detailed Program Design. The user separately approved Program Design on 15 November 2026. Neither design approval authorizes code implementation, selects an isolation/model candidate or approves the implementation plan. See ../implementation/01-implementation-plan.md for the plan awaiting review. Genesis remains deferred until the plan is agreed; its supplied instructions are available, but no formal approvals or state have been fabricated.



