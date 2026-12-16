# A0: repository intake and reviewed planning

Status: detailed implementation contract prepared for owner review under the approved Windows alpha roadmap. No native execution authorization is granted.

## Outcome

The installed Windows application opens an explicitly selected existing repository, displays its root, branch and existing changes, accepts one bounded coding task, collects task-relevant context and produces a reviewable QRSPI plan. The developer may approve the displayed revision, request changes or cancel. Approval is recorded but does not execute a task until A1 is qualified.

## Behavior

1. Launch an explicit alpha planning mode. Resolve the repository from the supplied path or working directory. If absent, ask for a path; never initialize or clone a repository. Handle unborn and detached branches explicitly. Keep repository identity fixed for the session.
2. Display repository root/branch and staged, unstaged and untracked file names. Git inspection uses fixed arguments with hooks, pagers, optional index writes and external diff disabled where applicable. Do not run build tools or repository scripts.
3. Accept a task and clarifying answers. Present questions when scope or acceptance checks are missing. Research/design sections cite evidence and distinguish assumptions. Small tasks may state that a separate design document is unnecessary.
4. Context access is explicit and bounded: selected tracked text files only, with path/size/type checks, no links, Git internals, ignored files, credentials or automatic whole-repository loading. Show what files will be provided to the approved local model. Initially use public/nonconfidential repositories only; private-data handling remains unqualified.
5. Reuse the configured local model identity checks. Missing or changed model identity pauses planning with actionable direction. No downloads, runtime startup or substitution.
6. Validate a structured plan containing outcome, affected paths, intended actions, proposed checks, uncertainties, context references and QRSPI sections. Model output is a proposal, never policy or approval. Reject unsupported target paths and malformed/oversized plans.
7. Store plan revisions and actual human decisions in local application state. Approval binds task, repository identity, context fingerprint, model configuration and revision. Repository/context changes invalidate the affected approval. Request changes creates a new revision; silence never approves.
8. Approval ends with an explicit planning-only result: implementation awaits the qualified A1 executor. Cancel preserves the task and decisions. Quit after a final result does not rewrite its outcome as cancelled.

## Implementation slices

| Slice | Work | Proof |
|---|---|---|
| Intake | Repository identity and bounded file inventory, safe Git invocation | Missing repo, dirty work, unborn/detached branch, links, unsupported paths, preservation |
| Planning | Task/context selection, local model plan protocol and schema validation | Named questions, missing model, source provenance, injected instructions, malformed proposals, changed model |
| Review | Ink flow, durable revisions/decisions, inspection-only restart | Approve/change/cancel, stale fingerprints, session separation, final quit stability |
| Package | Expose explicit installed planning mode and update guide | Installed-package flow without repository writes or native task launch |

## File scope and gates

Expected source scope: `src/cli.tsx`, `src/ui.tsx`, `src/model.ts`, new focused repository/planning state modules under `src`, associated `test` files, package commands and deployment documentation. Reuse existing repository/evidence/storage primitives when compatible; do not mutate historical fixture protocols or native qualification scripts. Pin the exact new files in the generated Genesis task before implementation.

Mandatory gates: TypeScript checking, focused intake/planning/approval tests with mocked inference, installed-package checks, and actual owner review. Tests must prove existing work remains byte-identical and no model proposal or approval can dispatch execution. Real local-model planning and installed-terminal observations are required before A0 completion; no general task execution is claimed.

## Relationship to approved requirements

This increment implements the planning/intake portions of FR-01, FR-02, FR-03, FR-04, FR-06, FR-08 and FR-09. Existing enterprise policy, inference identity, evidence retention and permission requirements stay binding. A1 requires its own detailed execution design and approval. No installation or dependency changes are proposed by this contract.
