---
type: research-and-design-options
repos: []
status: storage-approach-approved
date: 2026-11-14
---

# Local persistence proposal

## Summary

Recommend local SQLite for structured task, plan, approval, action and evidence-reference records, with separately stored sanitized artifacts when outputs are large. Keep human-readable JSON/Markdown export. The user approved this persistence approach; it does not select a Node driver, exact schema or filesystem layout. No database or dependency was created.

## Why a transactional store fits the confirmed behavior

The application must associate approvals with plan revisions, record actions before execution, and reconcile incomplete actions after restart. SQLite transactions provide all-or-none database changes under documented storage assumptions. This is a useful primitive for consistent related records. It does not make a database transaction atomic with a shell command, file edit or separate artifact write. [SQLite atomic commit](https://sqlite.org/atomiccommit.html).

| Option | Design consequence |
| --- | --- |
| JSON snapshots plus JSONL history | Readable and dependency-light, but the application owns coordination between current state, approval references, append history and crash recovery. Atomic replacement of one file does not settle all multi-file consistency. |
| Local SQLite plus artifact files | Database transactions can coordinate structured records. The application must still reconcile side effects and artifact files outside the transaction. Requires driver/version validation and a storage lifecycle. |

This comparison is design reasoning from our requirements, not a measured benchmark. Recommend SQLite because relationships and crash consistency are already explicit requirements; do not introduce a separate database server, ORM or event framework without need.

## Proposed records and artifacts

Keep task/repository identity, phase, plan revisions, approvals, configured model identity, action intent/result/status and evidence references in SQLite. Large sanitized outputs/diffs may be separate files, linked with stable identity and integrity/freshness metadata. Export a readable review bundle under enterprise policy.

Write and commit an action-intent record before execution. After execution, persist observed results. If a crash separates execution from result persistence, mark the action unresolved and inspect its effects before retry. Do not promise exactly-once execution. When an artifact and database reference cannot be committed together, define recovery for missing/orphan artifacts before claiming durable evidence.

This storage is the agent's own state. It does not authorize SQL tool access to application databases, shared databases or production.

## Node integration requires an explicit compatibility decision

Node's current v26 documentation includes built-in node:sqlite, but labels it Stability 1.2, release candidate. Earlier supported Node lines may expose different interfaces/stability. Do not assume all Node LTS versions have an identical mature API. Pin and test the intended Node/SQLite/driver combination before selecting an implementation. [Node SQLite](https://nodejs.org/api/sqlite.html).

A third-party driver may be appropriate if the chosen runtime/API policy requires it, but none is selected here. Native packaging and responsiveness must be validated on the pilot's actual OS versions. No ORM is implied by choosing SQLite.

## Filesystem and concurrency constraints remain explicit

Keep the active database on supported local storage. SQLite WAL has concurrency benefits but does not work over a network filesystem; mode and filesystem assumptions need validation before selection. Current documentation also identifies a WAL-reset corruption fix in SQLite 3.51.3 or specified backports. If WAL is chosen, verify the shipped SQLite includes that fix; do not blindly enable WAL or add tuning. [SQLite WAL](https://sqlite.org/wal.html).

SQLite foreign-key enforcement needs explicit verification/configuration rather than assuming database defaults enforce relationships. [Foreign-key support](https://sqlite.org/foreignkeys.html).

Do not place active databases in sync/network-backed locations by assumption. App ownership, permissions, secret handling, retention, backups and crash recovery require concrete design. Hashes alone do not make local evidence tamper-proof against a user/process with write authority.

## Decision approved

The user explicitly approved local SQLite for structured records plus sanitized artifact files and readable export, and authorized carrying this design forward. Exact driver, versions, journaling mode, schema and paths remain to be specified and verified.

## Research limits and next work

Official documentation reviewed on 14 November 2026. No database, schema, migration, package or runtime change was made, and no durability/concurrency tests were executed. Next, if the storage choice is approved, specify minimal records and recovery invariants, then choose the driver/versions against platform and dependency requirements. This does not approve the complete system design or implementation plan.

