---
type: system-design-and-research-note
repos: []
status: write-exclusivity-confirmed-enforcement-design-open
date: 2026-11-14
---

# Workspace ownership and execution enforcement

## Summary

One session may perform state-changing work in a selected repository/workspace at a time. Application-level coordination prevents cooperating sessions from conflicting; it does not contain arbitrary commands or protect approval records by itself. Platform enforcement must cover actual tool processes and their effects.

## Workspace ownership design

The confirmed rule permits only one active writer per workspace. Implement an ownership check before state-changing actions. Other sessions may inspect permitted state and show that another session owns execution. Do not silently interleave mutations or transfer approval between tasks. Whether a waiting request queues or immediately reports busy is still an interaction detail.

Record owner identity with session/task and enough process/attempt identity to investigate stale ownership. A crash or disappearing UI does not prove child processes stopped. Reconcile process state, uncertain attempts and repository changes before releasing ownership or resuming mutation. Do not let a timeout alone revoke the safety boundary. Exact lock primitives and stale-owner validation require implementation research/tests.

Linked worktrees/nested repositories need canonical identity rules. Avoid assuming every path spelling is a different workspace, or treating an ordinary read operation that can trigger external effects as harmless. The tool capability and policy contract governs classification.

## Initial enforcement evidence

Node's permission documentation explicitly says the process permission model does not protect against malicious code and that Node trusts code it runs. Therefore, relying on Node permissions alone is not demonstrated containment for repository scripts/tool processes. [Node permissions](https://nodejs.org/api/permissions.html).

Linux bubblewrap is documented as a low-level unprivileged sandbox mechanism used by other projects. The final security boundary depends on how it is configured; merely naming it does not implement the required filesystem/network policy. [bubblewrap project](https://github.com/containers/bubblewrap).

Windows Job Objects manage process groups and support group termination, with documented child-association/breakaway caveats. This is useful process-supervision evidence, not a complete filesystem/network sandbox. [Microsoft Job Objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects).

Official documentation reviewed on 14 November 2026. No helper or platform isolation was implemented or tested. macOS enforcement and the full Windows access/network mechanism still require investigation; no cross-platform isolation parity is claimed.

## Confirmed implementation boundary

The user approved keeping the application, coordination and terminal UI in TypeScript/Node while permitting small platform-specific execution helpers where validated OS isolation and process control require them. The helpers would enforce configured launch/process/access boundaries, not own model reasoning or task authority. Prefer existing supported mechanisms before writing native code. No particular helper language, dependency or privileged service is selected by this approval.

A strict TypeScript-only implementation remains an alternative, but the current evidence does not establish that it can provide all required containment. Do not silently weaken fail-closed policy to preserve an all-TypeScript implementation.

## Required next research

Compare supported OS isolation paths, toolchain compatibility, privilege/setup requirements, filesystem/network enforcement, subprocess lifecycle and protection of app-state/policy files. Verify mechanisms against actual supported OS versions. A repository script, compiler plugin or test runner can have effects beyond its command name; command allowlists and a workspace lock alone are insufficient evidence.

## Provenance

User approved workspace write exclusivity. Prior security/autonomy contracts require fail-closed execution, scoped filesystem access, protected credentials, evidence and cancellation/recovery. Platform helpers are permitted in the design. This does not select a dependency or authorize installing/executing privileged code.

