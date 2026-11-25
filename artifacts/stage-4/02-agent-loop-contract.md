---
type: behavior-contract
repos: []
status: consolidated-from-confirmed-decisions
date: 2026-11-14
---

# Agent-loop contract

## Summary

One coordinating agent handles one active task in a session. It proposes actions; the application checks workflow state, approval and enterprise policy before invoking a tool. Tools run sequentially within the task. Observed results inform the next action. Uncertain effects require inspection before retry, and user steering is applied before the next state-changing action. Human review follows verification.

## Responsibility boundary

| Responsibility | Owner |
| --- | --- |
| Investigate, propose a plan and next action, interpret evidence | Coordinating model |
| Check permitted phase, valid approval and enterprise policy before execution | Application |
| Execute a permitted action and return observed output/status | Tool execution layer |
| Approve bounded plans, resolve requested judgments and review the result | Developer |
| Own mandatory restrictions | Enterprise platform/security |

This division is a design contract. The mechanisms for binding approval, interpreting command effects and enforcing policy are not selected. The model cannot grant itself approval or override enterprise denials.

## Task flow

```text
Task + phase + evidence
  -> model proposes action
  -> application checks phase / approval / policy
  -> one permitted tool runs
  -> observed result returns
  -> next action / question / pause / verification / outcome
```

Investigate and propose a bounded plan before state changes. After approval, execute only within scope and policy. Await each tool result before selecting the next tool action. Subagents, parallel tools within a task and automated reviewer agents are deferred for the pilot. Multiple repository sessions remain possible; their execution concurrency is undecided.

A failed verification can lead to repairs without a fixed attempt limit. Repeated attempts without new evidence or a viable next step pause for developer direction. Missing prerequisites, policy restrictions and material scope expansion retain their existing stopping/approval rules.

## Uncertain execution and recovery

A timeout, disconnect or crash does not establish that an action had no effect. Inspect available repository state, command state and evidence before retrying a potentially state-changing operation. Ask for direction if effects remain uncertain enough to prevent authorized continuation. Do not blindly replay it.

This does not promise exactly-once effects or successful interruption of all processes. Those guarantees require later platform-specific design and validation.

## Steering, cancellation and separate tasks

Treat corrections and clarifications as steering for the current task. Apply them at the next safe boundary before another state-changing action. A material plan change requires renewed approval. Cancellation remains available and attempts interruption under the existing contract.

A separate task waits until the current task finishes or is explicitly paused/cancelled. Do not start another execution loop in the same session. Reopening a saved session does not itself authorize resuming cancelled/interrupted execution.

## Observable examples

| Situation | Expected behavior |
| --- | --- |
| Model proposes a denied action | Application does not execute it; model cannot authorize an exception. |
| Tool action is running | No second tool action starts within that task. |
| State-changing command times out | Inspect effects before retry; request direction when unresolved. |
| Developer corrects the request | Apply steering before the next state-changing action; reassess approval if scope changes. |
| Another task arrives | Wait for completion or explicit pause/cancel of the active task. |
| Verification passes | Report checks and evidence for human review; do not infer permission to push or merge. |

These are acceptance examples for later validation, not implemented or executed tests.

## Deferred details and provenance

Phase transition representation, tool schemas, model API, approval binding, no-progress detection, internal inference hardware, process supervision, cross-session concurrency and context/memory remain open. No framework, library or product implementation is selected.

Derived from user acceptance of both rounds in [01-agent-loop-decisions.md](01-agent-loop-decisions.md). [Stage 1](../stage-1/07-stage-1-problem-specification.md), [autonomy](../stage-2/03-agency-and-autonomy-contract.md) and [terminal interaction](../stage-3/03-terminal-interaction-contract.md) remain binding. Genesis setup and formal specification/plan approval are still deferred.
