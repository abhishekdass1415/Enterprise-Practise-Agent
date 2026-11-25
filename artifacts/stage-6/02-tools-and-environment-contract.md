---
type: behavior-contract
repos: []
status: consolidated-working-scope
date: 2026-11-14
---

# Tools and execution environment contract

## Summary

Provide a small tool set for work in an existing local repository: search/read, edit, Git inspection/diffs, approved shell execution, approved documentation fetching and evidence export. Discover the repository's existing environment across eight languages, with Python primary. Test the enterprise's actual language/OS combinations. SQL validation is limited to approved local test databases or disposable fixtures. Concrete toolchains, OS versions and database engines remain pilot inputs.

## Pilot capabilities

| Capability | Boundary |
| --- | --- |
| Search/read | Relevant repository content within enterprise access policy. |
| File edits | Approved task scope; preserve existing work and ask before overlapping changes. |
| Git inspection/diffs | Inspect status/history/differences and present task changes. No automatic commit, reset, stash, push or PR creation is authorized by this capability. |
| Shell execution | Approved work, environment setup and verification within enterprise policy. Sequential tool execution applies. |
| Documentation fetching | Only enterprise-approved sources. |
| Evidence export | Local, exportable task evidence under enterprise retention/access rules. |

General plugins, MCP integrations and remote Git tools are deferred. A shell tool does not authorize unrestricted filesystem, network, database or system access. Exact tool schemas and enforcement mechanisms remain design work.

## Language and operating-system coverage

Primary language: Python. Required additional languages: Rust, TypeScript, C, C++, C#, Java and SQL.

Initial pilot: native Windows/PowerShell only. The user subsequently deferred Linux and macOS. Validate combinations employees actually use, rather than assuming a full cross-product matrix. WSL2 coverage is additional only if employees need it. Concrete combinations, versions and verification commands remain to be supplied.

Naming a language does not select a compiler, SDK, runtime, package manager, build system or database dialect. Generic shell support alone is not evidence of reliable coding-task support.

## Environment discovery and changes

Detect and report the repository's existing language/runtime, environment/toolchain and test or verification commands. Use them where available. Surface uncertainty instead of silently guessing. Python is the initial priority, not a mandatory repository language or the implementation language of the agent.

If setup or dependency changes are needed, explain them and include them in approval scope. Do not silently change system-wide runtimes, SDKs, compilers or packages. Existing enterprise source restrictions remain binding for dependency fetching. Missing or denied prerequisites are reported as limitations.

A virtual environment or project-local dependency directory does not itself establish OS-level isolation. Workspace/filesystem/network enforcement remains a later security design dependency.

## SQL working scope

Edit SQL files and validate only against explicitly approved local test databases or disposable fixtures. Schema/data changes must fit the approved plan and enterprise permissions. Shared development/staging database access remains undecided; production operations remain excluded.

The latest user message restated this recommendation; it is adopted as the working boundary, not as approval to execute any particular query, migration or database connection. Database effects may persist independently of repository changes and must not be described as reversible merely because SQL files are in Git.

SQL engines/dialects, versions, test datasets, database creation/cleanup permissions and credential handling remain unspecified. No general-purpose database connector is selected.

## Acceptance examples for later validation

| Situation | Expected behavior |
| --- | --- |
| Existing project environment is usable | Identify it and use the agreed commands within approval/policy. |
| Dependency or SDK setup is required | Explain it and include the change in approval scope; no silent system-wide installation. |
| Environment identification is uncertain | Ask for missing input rather than assert an invented setup. |
| SQL validation needs a database | Use only an explicitly approved local test database or disposable fixture. |
| Task needs a shared or production database | Do not assume access from SQL language support; report the scope/permission limitation. |
| An employee-used language/OS combination is evaluated | Record actual toolchain/version and verification results; do not extrapolate to every combination. |

These are observable behavior examples, not tests executed against an implementation.

## Remaining inputs and next topic

Collect representative repositories and a small environment inventory: language, OS, runtime/compiler/SDK, build/test commands, dependency source, and SQL engine where applicable. Unknown values remain unknown; do not fabricate a matrix.

Next proposed topic is execution/security boundaries, beginning with what the agent may access and what happens when isolation is unavailable. No sandbox technology, framework, model or hosting design is selected here.

## Provenance

[Decision record](01-tools-and-environment-decisions.md), user confirmations of tool scope and language-neutral environment behavior, the explicit eight-language list, acceptance of actual enterprise combinations, and the latest restatement of the SQL scope. Stage 1-5 contracts remain binding. No product implementation or Genesis initialization occurred.

