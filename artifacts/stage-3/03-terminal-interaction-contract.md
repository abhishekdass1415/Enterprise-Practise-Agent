---
type: behavior-contract
repos: []
status: consolidated-from-confirmed-decisions
date: 2026-11-14
---

# Terminal interaction contract

## Summary

Use one conversational terminal view for an existing local repository. Show the active root and branch, make plan approval explicit, keep execution visible and cancellation accessible, and finish with a diff and verification evidence. Preserve existing work; use separate sessions for different repositories. When user judgment is needed, pause dependent work and ask a focused question. Silence is never approval.

## Developer flow

```text
Launch -> show repository root + branch -> wait for task
  -> investigate / clarify -> show bounded plan
  -> Approve / Request changes / Cancel
  -> approved execution + visible progress + verification
  -> outcome + diff + checks + limitations
```

The flow inherits Stage 2 cancellation, no-progress and resume rules. It is a behavior contract, not a runtime state-machine implementation.

## Startup and project identity

Start from the developer's folder and show the detected repository root and branch. Ask for a path if no repository is found; do not create, clone or guess one. Wait for a task before beginning task work. Keep the active repository/session apparent.

Use a separate session for each repository. Switching repositories does not carry task context or approval into another repository automatically. Existing enterprise policy still applies. Background execution, concurrent sessions and exact storage identity are not decided here.

## Plan review and execution

Present intended outcome, affected scope, planned actions, verification checks and uncertainties in the conversation. Offer Approve, Request changes and Cancel without automatic approval. Do not claim an exhaustive affected-file list when it is not yet known.

After approval, show concise progress and commands being run. Make output available for inspection. Keep cancellation accessible throughout active work. A plan approval covers bounded work under enterprise policy; material expansion and separately controlled actions still need approval.

## Existing work and user questions

Preserve pre-existing uncommitted work. Non-overlapping task work may proceed under its approved plan. Ask before modifying areas that overlap existing changes. Do not automatically reset, stash, commit, delete or discard existing work. The mechanism for attributing changes and detecting overlaps remains to be designed.

When ambiguity, no progress or a blocker requires judgment, show a focused question, relevant evidence and a recommendation where justified. Make clear what is paused and what answer is needed. Pause dependent work pending an answer; silence and elapsed time never grant approval. An alternative answer must be possible. This does not select a questionnaire engine.

## Cancellation, resume and results

Cancellation stops new actions and attempts interruption, preserving edits and evidence and reporting partial/uncertain effects. Revert is separate. Resume cancelled/interrupted execution only on explicit instruction, after inspecting current state; do not blindly replay uncertain commands. Reopening a transcript for inspection is not authorization to resume execution.

At the end, show the applicable outcome, diff/changed files, verification results and limitations. Stage 2 distinguishes verified, unverified, blocked, failed and cancelled. Verified checks still lead to human review. Evidence export and enterprise access/retention rules follow Stage 1.

## Observable examples

| Situation | Expected interaction |
| --- | --- |
| Launch from an existing repository | Show root/branch and wait for a task. |
| Launch outside a repository | Ask for an existing repository path. |
| Plan is ready | Show scope/actions/checks/uncertainties and explicit approval choices. |
| Existing changes overlap the task | Explain the overlap and ask before changing that area. |
| Developer switches repository | Select/start a separate session without transplanting task approval. |
| User judgment is required | Pause dependent work and ask; do not treat silence as consent. |
| Task ends or is stopped | Show evidence, limitations and actual outcome. |

These examples are for later validation; no product tests were executed.

## Deferred details

UI toolkit, keyboard shortcuts, output rendering/redaction, approval representation, session storage, background/concurrent execution, nested repositories and worktrees, and exact overlap detection. Decide these as their dependencies become relevant; do not add features merely to fill a stage.

## Provenance and next topic

Derived from explicit user acceptance of both rounds in [02-terminal-interaction-decisions.md](02-terminal-interaction-decisions.md), subject to [Stage 1](../stage-1/07-stage-1-problem-specification.md) and [agency/autonomy](../stage-2/03-agency-and-autonomy-contract.md).

Suggested next topic: agent-loop orchestration. A single coordinator and sequential tool execution are candidate simplifications, not approved requirements. The full later-stage sequence remains open. No library, runtime architecture, implementation plan or Genesis formal approval is selected by this document.
