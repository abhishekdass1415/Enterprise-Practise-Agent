---
type: behavior-contract
repos: []
status: consolidated-for-review
date: 2026-11-14
---

# Agency and autonomy contract

## Summary

The developer approves a bounded plan; the agent can perform its stated work within enterprise restrictions. It may repair and verify without a fixed attempt limit while making progress. It pauses for direction when attempts produce no new evidence or viable next step, and for approval when scope must materially expand. Cancellation preserves edits and evidence; resume requires explicit instruction and state inspection. Every outcome is reported with supporting evidence and limitations.

This consolidates agreed behavior. It does not select orchestration, models, security mechanisms or implementation architecture.

## Authority and approval

- One approved plan covers its bounded edits, commands and checks.
- Material scope expansion and policy-controlled actions require appropriate approval.
- Enterprise denials remain binding. Developer approval cannot override them.
- Stage 1 boundaries apply: one selected local repository, no agent push/PR creation, deployment, production operations or autonomous merging.

## Repair, verification and stopping

There is no fixed cap on repair-and-verification attempts. Continue within approved scope while there is a supported next step. If attempts repeatedly yield no new evidence or viable next step, pause repair work, report attempted approaches and the remaining uncertainty, and ask for direction.

Stop earlier when blocked, cancelled, or when further work needs new approval. No hidden count cap or substitute time/cost budget has been approved. Separate enterprise resource constraints remain an open design dependency.

The exact way to detect no progress is not settled. Later design must make it reviewable without pretending that repeating an instruction guarantees recognition of every unproductive loop.

## Cancellation and resumption

On cancellation, stop new actions and attempt to interrupt the running command. Preserve existing edits and evidence. Report completed actions, partial effects, and uncertain or still-running work. Do not promise universal rollback or silently revert changes.

Resume only on explicit developer instruction. First inspect current repository state, command state and evidence. Reuse prior approval only while its scope and enterprise policy remain valid. Do not blindly replay an operation whose effects are uncertain. Cleanup/revert is a separate action under normal approval and policy.

## Outcome reporting

| Outcome | Meaning |
| --- | --- |
| Verified | Agreed checks passed; human review still follows. |
| Unverified | Checks were unavailable or evidence is insufficient. |
| Blocked | A required prerequisite or permission is missing. |
| Failed | Work or checks did not meet acceptance. |
| Cancelled | The developer stopped the task. |

Report the stop reason, available evidence and remaining limitations. A no-progress pause must not be reported as verified completion. These labels describe outcomes; detailed status transitions are deferred.

## Acceptance scenarios for later validation

| Situation | Expected behavior |
| --- | --- |
| Approved edit and verification remain in scope | Carry them out without repeated plan approval unless enterprise policy requires it. |
| A fix requires materially expanding scope | Pause the expanded work and request approval. |
| Several repairs fail but each yields useful new evidence and a supported next step | Continue within the approved scope; no count cap applies. |
| Repeated attempts yield no new evidence or viable next step | Pause, explain what was tried and ask for direction. |
| Developer cancels during a command | Stop new actions, attempt interruption, preserve changes and report partial/uncertain effects. |
| Developer later requests resume | Inspect state before acting; do not blindly replay uncertain operations. |
| Tests cannot run | Report the limitation and applicable unverified/blocked outcome; do not claim they passed. |

These are behavior examples, not executed tests or claims of achieved guarantees.

## Open design details

No-progress detection, material-change boundaries, exact plan contents, process interruption across three operating systems, resource constraints, policy enforcement, and evidence/status representation remain for later design. Stage 1 pilot inputs and policy values are still pending.

The document establishes the agency/autonomy behavior discussed so far. The complete later-stage sequence has not been supplied; do not treat this document as approval of a wider architecture or implementation plan.

## Provenance

[Decision record](02-autonomy-decisions.md) and [original questions](01-agency-and-autonomy-questions.md), with explicit user confirmations and corrections in chat. The latest user confirmation accepts the no-progress pause, without an attempt limit. [Stage 1 specification](../stage-1/07-stage-1-problem-specification.md) governs product scope.
