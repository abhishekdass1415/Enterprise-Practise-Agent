---
type: design-decisions
repos: []
status: decisions-confirmed
date: 2026-11-14
---

# Agent-loop orchestration

## Summary

The pilot uses one coordinating agent per task and sequential tool execution. Subagents and automated reviewer agents are deferred; human review remains required. Multiple repository sessions remain possible, but their concurrency behavior is not yet selected.

The coordinator investigates, proposes a plan, executes approved work and verifies results. No fixed repair-attempt limit applies; no-progress, approval, policy, cancellation and blocker boundaries from Stage 2 still govern execution.

## Confirmed by the user

1. One coordinating agent per task performs investigation, planning, approved execution and verification. Defer subagents and automated reviewer agents for the pilot.
2. Within a task, wait for each tool result before choosing the next action. Do not infer approval for parallel actions from the existence of separate sessions.

Provenance: explicit 'yes for all' to both recommendations in chat. These decisions do not select an agent framework, implementation language or model provider.

## Second decision round: approved

### Q1. Separate model action selection from workflow authority

Approved behavior: enforce the agreed phase/approval boundaries in the application. Within the active phase and approved scope, the model proposes the next action. The application checks that proposal against applicable permissions and workflow state before invoking a tool, then returns the observed result to the model.

```text
Current task + phase + available evidence
    -> model proposes next action
    -> application checks workflow/approval/policy
    -> execute one permitted tool
    -> collect observed result
    -> choose next step, ask, pause or finish
```

This is a proposed responsibility boundary, not a complete security design or claim that arbitrary shell effects can be classified perfectly. Exact action schema, policy enforcement and approval binding remain later design work. The model cannot grant itself approval, override enterprise denials or certify a tool result merely by asserting it happened.

### Q2. Treat uncertain execution as uncertain, not automatically retryable

Approved behavior: distinguish a reported tool failure from an unknown execution outcome. After a timeout, disconnect or crash, inspect available state/evidence before retrying an action that may already have changed files or external state. Ask the developer when effects cannot be established sufficiently to proceed under the approved scope. Do not blindly repeat a possibly completed action.

Read-only failures can be investigated within policy. A failed check can drive supported within-scope repairs, with no fixed attempt cap. An uncertain command outcome is not proof that nothing happened. Exact process supervision and idempotency mechanisms are deferred.

### Q3. Treat new user input as steering before a new task

Approved behavior: accept clarification/correction during active work, while maintaining one active task in the session. Apply steering at the next safe boundary before another state-changing action. Cancellation remains immediate to request and best effort to enforce. If input materially changes the approved plan, pause for renewed approval.

A separate task should wait until the current task finishes or is explicitly paused/cancelled; do not start a second execution loop in the same session. Show whether input is waiting to be applied. Mid-command interruption guarantees, input queue implementation and cross-session concurrency are not selected here.

## Existing contracts

- ../stage-1/07-stage-1-problem-specification.md
- ../stage-2/03-agency-and-autonomy-contract.md
- ../stage-3/03-terminal-interaction-contract.md

## Remaining design dependencies

Tool capabilities and schemas, exact phase transitions, no-progress detection, session concurrency, context/memory, internal model capabilities, process interruption and enterprise enforcement. Ask only decisions whose prerequisites are known; avoid selecting frameworks or adding orchestration features without an actual need.

The user explicitly accepted Q1-Q3 with yes for all. These decisions are consolidated in 02-agent-loop-contract.md. No product implementation or Genesis initialization was performed.

