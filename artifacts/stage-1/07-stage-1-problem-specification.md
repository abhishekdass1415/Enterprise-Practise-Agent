---
type: problem-specification
repos: []
date: 2026-11-14
flow: question -> research -> system-design -> plan -> implement
status: consolidated-for-review
---

# Stage 1 problem specification

This document consolidates requirements explicitly agreed in chat. The examples make those requirements reviewable; no agent implementation or system architecture is approved by this document.

## Summary

Build a terminal coding agent tailored to a software enterprise. It helps developers understand an existing local repository, investigate bugs, implement small features or fixes, and run relevant tests. Python is the primary environment; Rust, TypeScript, C, C++, C#, Java and SQL also require tested pilot support, as confirmed during later environment scoping. The initial pilot is native Windows 11/PowerShell only; Linux and macOS are deferred by the latest user scope change.

Each task stays within one selected repository. The agent investigates, proposes a bounded plan, obtains approval before making changes, then returns a diff and verification evidence for human review. Employees handle pushes and PRs. Deployment, production operations, autonomous merging, and coordinated cross-repository changes are outside the pilot.

Inference stays inside enterprise infrastructure. The agent follows enterprise standards, approved internal documentation/workflows, and mandatory platform/security restrictions. External access is limited to approved documentation and dependency sources; employees cannot override enterprise denials.

The pilot keeps local, exportable evidence under enterprise retention/access policy. The team supplies representative tasks for the agreed languages and acceptance checks, with Python primary. Success is measured against a human baseline using completion time, correctness, and human rework; numerical targets follow baseline measurement.

Stage 1 is consolidated for review. Pilot inputs and policy values remain to be supplied; architecture, implementation planning, and Genesis are deferred.

## Problem and objective

Enterprise developers spend time understanding existing repositories and completing bounded coding work. The agent should reduce that effort while operating under enterprise restrictions and leaving evidence a developer can review. The amount of improvement remains to be measured.

**Objective:** help an enterprise developer investigate a task in one selected local repository, propose a bounded change, execute approved work, run relevant verification, and return the diff and evidence for human review.

A task is eligible when it can be completed with that repository, approved local development tools, accessible approved context and granted permissions. An unavailable prerequisite is a reported limitation, not permission to expand the boundary.

## Users and authority

| Actor | Responsibility |
| --- | --- |
| Developer | Supplies the task, clarifies scope, approves the plan, reviews evidence, and handles pushes/PRs. |
| Project lead | Defines project preferences within enterprise restrictions. |
| Enterprise platform/security | Owns mandatory restrictions. Developer and project preferences cannot override enterprise denials. |
| Pilot team | Nominates representative tasks/repositories and agrees acceptance checks before evaluation. |

## Initial product boundary

| Included | Excluded or deferred |
| --- | --- |
| Terminal UI; existing local repository; one repository per task | Coordinated cross-repository changes |
| Bug investigation, small features/fixes, relevant tests | Deployment, production operations, autonomous merging |
| Multiple tasks through separate repository sessions | Session storage layout and orchestration design remain unselected |
| Python primary; tested pilot support also for Rust, TypeScript, C, C++, C#, Java and SQL | Validate actual enterprise language/OS combinations; concrete toolchains, combinations and SQL execution permissions remain open |
| Native Windows 11/PowerShell initially | Linux/macOS and Windows 10 outside initial pilot; exact Windows 11 edition/build and any WSL need remain unspecified |
| Enterprise standards, repository instructions, approved internal documentation/workflows | Individual employee adaptation |
| Diff and verification evidence returned locally | Agent pushes and PR creation are outside the first pilot; no hosting connector is required |

## Operating contract

```text
Task -> investigate -> propose bounded plan -> developer approval
     -> execute within enterprise policy -> verify -> diff + evidence -> human review
```

Approval is required before edits or commands that change state. Approval of a plan permits its bounded work within enterprise policy; it does not waive mandatory restrictions. Exact approval granularity and handling of material plan changes belong to later design.

When scope or success criteria are unclear, ask the developer. When permissions, tools, credentials or environment are missing, report the limitation. Completion reports must distinguish performed verification from checks that were unavailable or failed.

Inference remains inside enterprise infrastructure. External documentation and dependency access is restricted to enterprise-approved sources. Employees cannot override enterprise denials. Model/hardware selection, telemetry and supporting-service boundaries, and enforcement mechanisms remain open.

## Evidence and success

Keep a local, exportable record containing the task, approved plan, changes, commands, verification results and unresolved limitations. Retention duration and access rules follow enterprise policy. Central collection is undecided.

The team supplies representative tasks and repositories for the agreed languages, with Python as the primary environment. Agree acceptance checks before running the evaluation. Compare with a human baseline using completion time, correctness and human rework; measure that baseline before setting numerical improvement targets. No task count or claimed productivity improvement is approved.

## Acceptance scenarios for review

These translate agreed requirements into observable examples; they are not a test suite or measured results.

| Situation | Expected outcome |
| --- | --- |
| Developer requests a bug fix in an accessible Python repository | Agent investigates, proposes a bounded plan, waits for approval before state changes, then returns a diff and verification evidence. |
| Task is described only as 'clean up the codebase' | Agent asks for sufficient scope and success criteria before changing it. |
| Tests cannot run because a required environment is unavailable | Agent reports the missing prerequisite and unverified outcome; it does not claim tests passed. |
| Developer requests a denied external source | Enterprise denial remains effective despite developer approval. |
| Developer requests a push, PR, production change or deployment | Agent states the pilot boundary; employee handles remote Git. |
| Task spans two repositories | Agent flags the boundary and seeks a scoped task; it does not silently coordinate changes across both. |
| A task is exercised on each supported OS | Evaluate the selected native Windows/PowerShell environments; launching the UI alone is insufficient evidence of task support. Linux/macOS validation is deferred. |

## Remaining inputs and later decisions

**Needed before pilot evaluation:** actual task/repository samples and acceptance checks; OS versions and Python toolchains; applicable enterprise policy contacts and values; evidence retention/access rules; internal inference availability. Numerical targets follow baseline measurement.

**Still to decide:** central audit collection, supporting-service/telemetry boundaries, ownership of external-source approval changes, and whether a review agent is needed. No multi-agent product feature is approved.

**Later stages own:** model and hosting design, security enforcement, tool/connector implementation, agent loop, context/memory, session storage and technical implementation plan. Keep their dependencies visible without deciding them here.

## Evidence and workflow

[Confirmed scope](02-request-and-confirmed-scope.md), [draft reconciliation](04-draft-reconciliation.md), [cited research](05-research-findings.md), and [decision approvals](06-research-review.md) preserve provenance. The two original inputs are retained unaltered beside them. Chat confirmations supersede the earlier draft.

Follow QRSPI: Question -> Research -> System design -> Plan -> Implement. This specification consolidates Stage 1 only. Genesis remains deferred until the plan is agreed and its instructions are supplied. Ask before applying additional skills.






