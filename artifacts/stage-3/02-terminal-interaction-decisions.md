---
type: decision-record
repos: []
status: decisions-confirmed
date: 2026-11-14
---

# Terminal interaction decisions

## Summary

The terminal starts in an existing repository, shows its root and branch, and waits for a task. Use one conversational view with an explicit plan approval choice and visible execution. The final response includes outcome, diff, verification results and limitations. Preserving uncommitted work, separate repository sessions and explicit requests for direction are also confirmed.

## Confirmed by the user

| Area | Approved behavior |
| --- | --- |
| Startup | Launch inside a repository, show root and branch, then wait for a task. If no repository is found, ask for its path; do not guess or create one. |
| Plan review | One conversational view shows outcome, affected scope, planned actions, checks and uncertainties. Offer Approve / Request changes / Cancel; never approve automatically. |
| Execution | Show concise progress and commands being run, with output available to inspect. Cancellation remains accessible. |
| Result | Present outcome, diff, verification results and limitations. Human review still follows. |

Provenance: acceptance of the three recommendations in this chat. Stage 1 scope and Stage 2 autonomy rules still apply. These decisions do not choose a UI toolkit or exact keyboard bindings.

## Second decision round: approved

### Q4. Existing uncommitted work

Approved behavior: show that the worktree has existing changes and preserve them. Read-only investigation may proceed within policy. Before approved edits, distinguish pre-existing changes from task changes. If the task overlaps existing uncommitted changes, explain the overlap and ask how to proceed before changing that area. Do not automatically reset, stash, commit, delete or discard work. Non-overlapping work need not require a clean repository.

The exact method of tracking changes and identifying overlap is deferred; Git diff alone is not assumed to cover every effect or untracked file.

### Q5. Repository switching

Approved behavior: one active repository per session. Switching repository starts or selects a separate session rather than changing the repository identity of an active task. Do not automatically carry task context or plan approvals to another repository. Existing policy still applies. Multiple sessions may exist, but a concurrency model is not selected here.

A saved session may be reopened for inspection. Resuming cancelled/interrupted execution still requires explicit instruction and state inspection under Stage 2. Do not silently abandon or resume a running command when switching the visible session; exact background handling remains to be designed.

### Q6. Clarification and requests for direction

Approved behavior: when ambiguity, no progress or a blocker requires user judgment, present a focused question with the relevant evidence, a recommendation where justified, and an option to supply a different answer. Show what is paused and what answer is needed. Do not treat silence or elapsed time as approval, and do not continue dependent state-changing work while awaiting that answer. Group independent questions when useful; ask dependent questions only after their prerequisites are settled.

This behavior does not require a deterministic questionnaire engine or any particular question UI. Exact prompt rendering is deferred.

## Next step

Both rounds were accepted by the user in chat. The consolidated contract is 03-terminal-interaction-contract.md. Define detailed session lifecycle or presentation only where needed. Reconcile these proposals with the confirmed cancellation/resume contract; do not replace it. No product code or Genesis harness initialization is authorized by this document.

