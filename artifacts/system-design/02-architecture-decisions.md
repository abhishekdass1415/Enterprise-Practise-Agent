---
type: architecture-decisions
repos: []
status: application-stack-confirmed-technical-details-open
date: 2026-11-14
---

# System design decisions

## Summary

One local agent application connects to a separately managed local inference service. The process boundary and TypeScript application language are confirmed. The user reports no restrictions on installing runtimes on employee machines. Node.js LTS is selected for the runtime; Ink/React is selected for the terminal UI. Exact versions, inference product, packaging, security mechanisms and concrete schemas remain open.

## Confirmed architecture choice

The user explicitly approved one local agent application connected to a separately managed local inference service. This does not approve automatic installation, startup or substitution of model services. Existing setup approval and model lifecycle rules still govern. Logical responsibilities can remain inside the single application rather than becoming independent services.

## Application language and installation constraints: confirmed

Supported repository languages are Python, Rust, TypeScript, C, C++, C#, Java and SQL. That list is distinct from the language used to implement the agent. Python being primary for repository tasks does not automatically select Python for the application. The inference service implementation also does not determine the application's language because the process boundary is separate.

The user selected TypeScript for the agent application and stated there are no runtime-installation restrictions. This does not waive the already agreed setup approvals, approved-source policy or security controls. Node.js LTS is selected. Ink/React is selected for the terminal UI. No model SDK, package manager or distribution mechanism is selected yet. See 03-typescript-stack-options.md for researched proposals.

## Provenance

Explicit user yes to the process-boundary recommendation in chat. The initial system design is 01-system-responsibilities.md. No formal specification/implementation-plan approval, product implementation or Genesis initialization occurred.


## Runtime confirmation

The user selected the Node.js LTS recommendation. Ink/React was selected separately in the next user message. Pin an exact supported Node release during implementation preparation after compatibility checks.


## Terminal UI confirmation

The user selected Ink/React for interactive conversation, progress and approval controls. This does not grant UI components execution authority or select extra UI packages. Pin versions and validate actual pilot terminals before implementation claims.


## Persistence approach: confirmed

The user explicitly approved local SQLite for structured task/plan/approval/action/evidence-reference records, separate sanitized artifact files for large outputs/diffs, and readable review exports. Carry this design forward. Driver, exact runtime/database versions, schema migrations, paths and journaling mode remain implementation choices requiring validation. No database server or ORM is implied.

## Workspace write concurrency: confirmed

The user approved only one session performing state-changing work in a selected repository/workspace at a time. Other sessions may inspect permitted state; separate repositories may have independent sessions. Exact locking, linked-worktree identity and device-wide/model concurrency remain to be designed.

## Platform execution helpers: confirmed

The user approved small platform-specific execution helpers where needed for validated OS isolation and process control, with the application remaining TypeScript/Node. Prefer existing supported mechanisms. No specific dependency, privileged service, installation or machine-policy change is selected/authorized by this design approval.

## IT provisioning and OS scope: confirmed

Initial delivery is Windows-only, retaining native PowerShell. Linux/macOS deferred. Enterprise IT may provision reviewed helpers requiring administrator setup. Windows version/build and the actual helper remain unselected; this does not grant administrator privileges to coding tasks. See 09-windows-first-deployment.md.

## Windows 11 baseline confirmed — 15 November 2026

The user selected Windows 11 for pilot machines. Native PowerShell remains the execution direction. Windows 10, Linux and macOS are outside initial delivery. Edition, feature release, exact build and architecture remain inventory inputs; do not assume a specific isolation backend is available on all Windows 11 machines. No helper installation or device change was performed.

## Consolidated System Design approval — 15 November 2026

The user explicitly approved the System Design section of 10-consolidated-technical-design.md as the basis for detailed Program Design. Program Design, product implementation and the implementation plan remain unapproved. Approval is recorded here as actual chat provenance; no Genesis formal state has been initialized or manufactured.

## SQLite integration confirmed — 15 November 2026

The user selected better-sqlite3 for SQLite access. Pin an exact compatible release and verify Windows packaging/build, Node compatibility and bundled SQLite behavior during implementation preparation. Built-in node:sqlite is not selected. This dependency decision does not approve the entire Program Design, implementation outline or installation.

## Program Design approval — 15 November 2026

The user explicitly approved Program Design as the basis for the detailed implementation plan and confirmed the separate design-workflow approval. Record actual provenance; implementation plan approval is still pending. The plan is ../implementation/01-implementation-plan.md. No code, dependency installation or Genesis initialization was performed to prepare it.

## Implementation-plan approval and P0 execution — 15 November 2026

The user explicitly approved the detailed implementation plan starting with P0. Genesis was initialized through the pinned workspace-local CLI and SPEC.md structurally checked. The isolated dependency probe passed native SQLite and strict TypeScript/TSX checks after including the compiler platform package. Root Git initialization was rejected by the user and was not retried. P0 remains incomplete; separate imported Genesis specification and generated-plan approvals are pending. See ../p0/01-setup-and-qualification-report.md. No P1/product code is active.
