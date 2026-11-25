# Windows developer alpha: current-state audit and proposed build plan

Status: proposal for the next development contract. P7-QUAL remains completed; this proposal does not broaden any existing execution approval.

## Current evidence

The TypeScript/Ink CLI, SQLite state, plan approvals, ownership, recovery primitives, local model adapter and evidence tools exist. The package entrypoint pins Windows x64 and Node 22.23.3. Its normal CLI path blocks execution; fixture mode and protected development bundles are explicit alternatives (`src/cli.tsx`, `tools/package/launch.mjs`). `PilotTask` is tied to a fixed public source, target, task profiles and protected bundle (`src/pilot-task.ts`). Native permission records authorize fixed qualification suites (`src/policy.ts`). Successful language fixtures and the public Python component establish bounded behavior, not ordinary repository support.

The highest priority is connecting these parts through a supported product workflow. Reuse existing storage, approval and ownership mechanisms where their contracts fit. Do not relax qualification guards to simulate general support.

## Proposed alpha scope

Initially support Windows x64, an explicitly configured approved local model, and public/nonconfidential local Python repositories with an existing test environment. Begin with bounded tracked text-file fixes and explicit test commands. Support question, research, design, plan and implementation phases; small tasks may explain why no separate design artifact is needed. Each task requires a visible plan revision and human approval. Do not claim private-data or fleet readiness until separate qualification passes.

## Implementation sequence

| Milestone | Deliverable | Acceptance evidence |
|---|---|---|
| A0: repository intake and reviewed plan | Launch inside an existing repository; display root/branch/dirty state; accept a task; collect bounded relevant context; propose QRSPI plan; approve/request changes/cancel. Execution remains unavailable until A1. | Missing repository, dirty files, branch changes, repository switching, policy precedence, untrusted instructions, approval revision and cancellation tests. Model unavailable gives actionable setup direction. |
| A1: reusable constrained execution | Application-owned immutable task manifests, fixed standard worker identity, bounded read/search/edit/test tools, explicit writable paths and command scope. Replace hand-created per-fixture setup with reviewed reusable provisioning. | Positive and denied actions; path traversal/link escapes; overlapping work; network restrictions; plan changes; revocation; timeout/cancel/crash; zero surviving descendants; ownership reconciliation. Real native Windows proof required. |
| A2: complete coding loop | Model-selected bounded investigation, edits, tests and diff through normal UI; diagnostic repair feedback and no-progress pause; explicit resume after inspection. | Several independently selected Python repository tasks, changed test results and preserved existing work, reproducible evidence and human review. No hardcoded task paths or reference solutions. |
| A3: configuration and reliable package | Protected organization policy, subordinate project/employee preferences, approved documentation sources, setup diagnostics, evidence access/export/retention controls and actionable terminal UI. | Installation/use/recovery/uninstall from a clean supported development setup; policy denials cannot be overridden; no silent model switching; secret-canary and prompt-injection scenarios. |
| A4: release candidate qualification | Documented supported Windows/model/toolchain matrix; dependency/license inventory; release checks, upgrade/rollback and support guide; independent security review and real-user acceptance. | Required matrix and threat scenarios pass; known issues explicit; human release approval; productivity claims only from eligible measured evaluations. |

## Completion criteria

A developer installs the package, opens a supported repository, submits a bounded task, reviews and approves its plan, follows execution, and receives a diff with verification evidence. Cancellation/recovery, preservation, denial and unavailable-control behavior must work through that same installed workflow. Installation must not require a new bespoke script for each task.

Alpha acceptance does not establish enterprise production readiness. Private repositories require a reviewed data-handling threat model, secret/output controls and realistic validation. Additional languages and model/device combinations qualify incrementally. Linux/macOS, remote Git, production operations and autonomous merging remain outside the initial Windows alpha.

## Next contract to activate

A0 changes would cover repository intake/planning and their UI/state/configuration tests, plus associated specifications and deployment documentation. It grants no new shell execution, installation, downloads, worker privileges or repository edits. Detailed A1 security/execution design must be reviewed before enabling native work. Follow Genesis specification and plan approval for these new outcomes; preserve all historical P7 evidence.
