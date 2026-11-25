---
type: design-decisions
repos: []
status: behavior-consolidated-pilot-environments-open
date: 2026-11-14
---

# Tools and execution environment

## Summary

The pilot includes repository search/read, file edits, local Git inspection/diffs, shell execution for approved work and verification, approved documentation fetching and evidence export. General plugins, MCP integrations and remote Git tools are deferred. Environment discovery and execution apply across programming languages and toolchains. Python remains primary. Required additional pilot languages are Rust, TypeScript, C, C++, C#, Java and SQL. Concrete toolchains and versions remain open.

## Confirmed tools

| Capability | Boundary |
| --- | --- |
| Repository search/read | Relevant context in the selected repository, within enterprise access restrictions. |
| File edits | Approved bounded task scope; preserve existing work and ask about overlap. |
| Local Git inspection/diffs | Inspect repository state and present changes. This does not approve automatic commit, reset, stash, push or PR creation. |
| Shell execution | Approved task work and verification, within enterprise policy and execution permissions. |
| Documentation fetching | Enterprise-approved sources only. |
| Evidence export | Local records governed by enterprise retention/access policy. |

General plugins, MCP integrations and remote Git tools are deferred for the pilot. Approval of these capabilities does not imply unrestricted shell access or filesystem/network reach.

## Confirmed environment behavior

Detect and report the selected repository's existing language/runtime, environment or toolchain, and verification commands. Use the existing environment where available. This behavior is language-neutral: Python is the initial priority, not a required repository language or the agent's chosen implementation language.

When environment setup or dependency changes are needed, explain the changes and include them in the approval scope. Do not silently change system-wide runtimes, SDKs, compilers or packages. Applying the rule across languages generalizes the user's explicit correction; exact supported detection and execution cases still need definition.

If environment identity or commands cannot be determined with adequate evidence, report uncertainty and ask for the missing input rather than guessing a toolchain. Evidence requirements and the agreed clarification rule apply.

## Confirmed language coverage; toolchains still to name

The user explicitly named Rust, TypeScript, C, C++, C#, Java and SQL as additional languages requiring tested first-pilot support, alongside primary Python. Do not silently reclassify these as later roadmap items.

Latest scope: native Windows/PowerShell for the initial pilot; Linux and macOS deferred. The user approved validation against actual enterprise language/OS combinations, rather than assuming every language must be tested on all three operating systems. All eight languages remain in scope; concrete combinations and representative repositories remain to be supplied. No compiler, SDK, runtime, package manager, build system or version was selected by naming a language.

| Language | Pilot status | Toolchain/build/test details |
| --- | --- | --- |
| Python | Primary | Pending |
| Rust | Required | Pending |
| TypeScript | Required | Pending |
| C | Required | Pending |
| C++ | Required | Pending |
| C# | Required | Pending |
| Java | Required | Pending |
| SQL | Required | Dialect/database engine, version, test environment and execution privileges pending |

Use representative team repositories to establish toolchains and verification commands. A shell capable of invoking a toolchain is not evidence that the agent reliably completes coding tasks with it.

## SQL execution boundary: adopted working scope

SQL is explicitly required for the pilot. That does not itself authorize connecting to databases, executing arbitrary queries, changing schemas/data, or introducing database connectors. Production operations remain excluded. SQL dialect/database engine, credentials, datasets and database test setup remain unspecified.

The user restated the proposed boundary; it is recorded as the working scope: support editing SQL files and validate them only against explicitly approved local test databases or disposable fixtures. Schema/data changes require approved scope and enterprise permission. Shared development/staging database access is not assumed. Database effects may survive a repository revert.

## Open execution/security design

Workspace isolation, effective filesystem and network access, tool action schemas, environment-change approvals, secret handling, process supervision and platform parity remain to be designed and validated. A language virtual environment is not an OS security boundary. No container, sandbox technology, framework or implementation language is selected here.

## Provenance

User accepted both proposed tool/environment decisions, explicitly clarifying that different programming languages and environments must also be supported. This supersedes any Python-only reading of the environment proposal. Existing Stage 1-5 contracts remain binding. No product implementation or Genesis initialization occurred.




