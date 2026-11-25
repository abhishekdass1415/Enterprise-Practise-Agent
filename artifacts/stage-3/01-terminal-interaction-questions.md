---
type: design-questions
repos: []
status: first-round-confirmed
date: 2026-11-14
---

# Terminal interaction: first decision round

## Summary

Define how a developer sees the active repository, reviews an approval request and follows execution in the terminal. Keep a single conversational view as the starting proposal. No UI library, command names, keyboard bindings, model or runtime architecture is selected. Stage 1 scope and the agency/autonomy contract remain binding.

## Existing constraints

The interface is a terminal UI for local coding tasks, Python first on native Windows/PowerShell, Linux and macOS. One selected repository per task. The agent proposes a bounded plan before state changes. Approval does not override enterprise policy. Repair attempts have no fixed count limit; no-progress work pauses for direction. Cancellation attempts interruption and preserves work/evidence. Resume requires explicit developer instruction and state inspection.

## Proposed flow

```text
Launch in repository -> task -> investigate / clarify
    -> plan + explicit approval -> visible execution / verification
    -> result + diff + evidence

During execution: cancellation remains available.
At a blocker, no-progress pause or material scope change: request direction.
```

This is a proposed presentation of agreed behavior, not an approved complete interaction specification.

## Q1: Show and confirm the active repository

Recommendation: launch from the developer's current folder, detect the enclosing Git repository and visibly show its root and branch. Read-only startup inspection is allowed within existing policy. Do not begin task work until the developer submits a task. If no repository is detected, ask for a repository path instead of initializing, cloning or guessing. Keep a visible repository/session indicator while working.

If the developer launched inside a nested folder, show the detected root clearly. This does not authorize cross-repository work or settle nested-repository/worktree identity. Dirty-worktree behavior and switching/resume belong to dependent questions after this choice.

## Q2: Use one conversational view with a compact approval summary

Recommendation: one main conversation, rather than several persistent panels. Before approval, show:

- Intended outcome and bounded scope, including known affected files/areas.
- Planned state-changing commands/actions and relevant effects, at a useful level of detail.
- Verification checks and known limitations/prerequisites.
- A clear choice to approve, request changes or cancel, with no approval selected automatically.

If exact affected files are not yet known, disclose that uncertainty; do not present an exhaustive file list as established. Material scope expansion still requires approval under the autonomy contract. This summary is a proposed minimum plan presentation, not an executable permission format.

## Q3: Make actions visible without dumping every log line

Recommendation: display concise progress and the command being run, with output available to inspect and full captured output available through the evidence view/export subject to enterprise policy. Surface failures and requests for direction clearly. Keep cancellation available throughout active work. Do not display hidden model reasoning; the developer needs actions, findings and evidence.

After work, show the outcome, changed files/diff, checks run and results, and remaining limitations. Full output may require policy redaction; this question does not settle log storage, truncation, rendering or redaction mechanisms.

## Dependencies for the next round

After these choices: existing uncommitted changes, repository switching/session resume, and how clarification/no-progress/cancellation prompts return control to the developer. Exact commands, keybindings and visual layout can follow later. Avoid selecting a UI toolkit before the behavior is settled.

## Sources

- ../stage-1/07-stage-1-problem-specification.md
- ../stage-2/03-agency-and-autonomy-contract.md
- User instruction to continue into terminal interaction design.

The user accepted Q1-Q3 in chat. The current confirmation and next proposals are recorded in 02-terminal-interaction-decisions.md. No new external facts or skills are introduced by this question round.

