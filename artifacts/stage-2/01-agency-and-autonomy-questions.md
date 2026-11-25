---
type: design-questions
repos: []
status: first-round-confirmed-budget-open
date: 2026-11-14
---

# Agency and autonomy: first decision round

## Summary

Define the agent's observable authority for a bounded task. Stage 1 is the working baseline. No orchestration architecture, permission mechanism, code, or Genesis installation is selected here.

The user explicitly approved the bundled Ponytail skill at full for further design work. Apply its minimal-solution discipline while preserving enterprise restrictions and asking the user about consequential uncertainties. Genesis remains a development workflow, not an automatically selected runtime dependency. Formal Genesis specification/plan approvals have not been recorded.

## Already agreed

- Investigate, propose a bounded plan, and obtain human approval before edits or commands that change state.
- Execute approved work only within enterprise policy and one selected local repository.
- Employees cannot override enterprise denials and handle pushes/PRs themselves.
- Return a diff and verification evidence; report blocked or unverified outcomes.

## Questions for the user

The user accepted Q1 and Q3 and the bounded-repair behavior in Q2. The retry-budget choice was not answered and remains open. Original recommendations below are retained for provenance; the decision record governs their status.

### Q1. What does plan approval cover?

Recommendation: one approval permits the stated edits, commands and checks needed for the bounded outcome, within enterprise policy. State the intended scope and checks in the plan. Ask again when the intended outcome, file scope, external access or command effects materially expand, or policy requires separate approval. Routine steps within the approved scope need no repeated prompt. A policy denial cannot be approved away.

This does not automatically authorize dependency changes, deletion, destructive Git operations or arbitrary shell execution; effects must fit the actual approved plan and policy. Exact enforcement is deferred.

### Q2. What happens when verification fails?

Recommendation: allow the agent to diagnose and revise within the approved scope. Stop and report a blocker when it needs broader scope/permissions or cannot identify a supported next step. Ask the developer to choose a retry budget for the task; do not run an unlimited repair loop. The budget's form and default remain open.

Question: should we use this behavior, and should the pilot require an explicit task budget or use an agreed default? No numerical budget is assumed.

### Q3. What does cancellation do?

Recommendation: cancellation stops new actions and attempts to interrupt the running command, preserves existing edits and evidence, and reports what completed and what may still be running or uncertain. Do not silently revert work. Report partial effects rather than promise universal rollback. A separate cleanup/revert request follows normal approvals and policy.

Process termination guarantees and child-process handling need later platform-specific design and verification.

## Next step

Record the user's decisions, then ask dependent questions about budgets, interruption/resume and completion status. Keep unresolved choices explicit. Implement nothing until the later specification and implementation plan are approved.

## Sources and provenance

- Stage 1: ../stage-1/07-stage-1-problem-specification.md
- Workflow handoff: ../stage-1/08-further-stages-handoff.md
- Genesis skill: https://github.com/ayush488-glitch/genesis-kit/blob/main/skills/genesis/SKILL.md
- Ponytail skill: https://github.com/ayush488-glitch/genesis-kit/blob/main/skills/ponytail/SKILL.md
- User's explicit Ponytail full approval in this chat on 14 November 2026.


## Correction: no repair-attempt cap

The user explicitly rejected limits on repair-and-verification attempts. This supersedes Q2's retry-budget proposal and subsequent count-budget questions. Current decisions are in 02-autonomy-decisions.md. No three-attempt default or configurable attempt cap is approved. Scope, policy, cancellation and blocker boundaries still apply. A proposed no-progress stopping rule remains open for user judgment.
