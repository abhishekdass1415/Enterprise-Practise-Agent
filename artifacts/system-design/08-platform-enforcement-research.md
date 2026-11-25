---
type: research
repos: []
status: initial-platform-comparison-complete-validation-open
date: 2026-11-14
---

# Platform execution enforcement: initial comparison

## Summary

Research supports separating application authority from OS-enforced tool execution. Reusing an existing cross-platform sandbox runtime deserves evaluation before writing helpers, but no candidate is proven to meet our requirements. Native Windows support, protected local app state, local SQL/network needs, per-user toolchains and process cleanup all need validation. No sandbox package, installation or privileged operation has been selected.

## Method and limits

Official vendor/project documentation reviewed on 14 November 2026. No repository checkout was pinned; no runtime/helper was installed or exercised. This is descriptive feasibility research, not a security audit or a complete threat model. Earlier Node permission and Windows Job Object findings are in 07-workspace-ownership-and-enforcement.md.

## Platform mechanisms provide different pieces

| Platform | Documented mechanism | What remains to establish |
| --- | --- | --- |
| Linux | bubblewrap constructs sandbox environments with user namespaces and configurable mounts/process/network boundaries. Its maintainers explicitly assign security-policy responsibility to the caller. | Distribution support, namespace restrictions, correct rules, toolchain/cache access and process/network behavior. |
| Windows | AppContainer provides resource/capability isolation. Job Objects manage groups of processes and termination, with child-association/breakaway caveats. | Which launch/access/network combination fits native PowerShell and the actual toolchains. Job Objects alone do not establish filesystem/network containment. |
| macOS | Apple App Sandbox documents entitlement-based app resource restrictions. | How a distributed Node CLI and arbitrary compiler/test children fit signing, inheritance and required tool access. This is not a drop-in CLI integration established by this research. |

Sources: [bubblewrap](https://github.com/containers/bubblewrap), [Microsoft AppContainer](https://learn.microsoft.com/en-us/windows/win32/secauthz/appcontainer-isolation), [Job Objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects), [Apple App Sandbox](https://developer.apple.com/documentation/security/app-sandbox.md).

Node's permission model explicitly does not protect against malicious code. It can be a restriction within a trusted runtime design, not the sole boundary for arbitrary repository scripts. [Node permissions](https://nodejs.org/api/permissions.html).

## A reusable runtime is a candidate, with material caveats

Anthropic Sandbox Runtime documents macOS sandbox-exec, Linux bubblewrap and Windows native helper paths. It is a research preview; Windows is alpha. The Windows srt-win setup requires elevation and a dedicated account/WFP configuration; an experimental MXC alternative has device/API limits. Default read policy is broad unless configured. Loopback allowances can expose other local services, and domain filtering does not generally restrict the operations performed on an allowed host. Per-user toolchain access and other Windows compatibility limits are documented. These findings justify a bounded evaluation, not automatic adoption. The old anthropic-experimental URL redirects to anthropics. [Official runtime README](https://github.com/anthropics/sandbox-runtime).

This paragraph is a concise description of that candidate, not a selection or permission to run its installer. The product's required strict read boundary and protected app state must be tested explicitly; default settings cannot be assumed suitable.

## Required enforcement scope

The helper boundary must apply to the actual tools, repository scripts, compiler/test descendants and supported access paths. Tool processes must not be able to rewrite approval/policy/evidence authority. The coordinator may need its approved local inference endpoint; that does not imply repository scripts need all host loopback access. Approved SQL fixtures and test servers need deliberate access rules. This is design synthesis from the agreed requirements, not a claim that one candidate already provides the necessary separation.

An approved documentation/dependency hostname is not equivalent to approval for arbitrary upload or authenticated actions against that host. Prefer a mediated documentation fetch path and deliberately controlled dependency access where possible; exact network design remains open. Any allowed service must be assessed for its authority and data effects, not only its address.

Missing required controls block execution, as already agreed. A fallback can be selected only if it is separately approved and demonstrates the required controls; never silently weaken them. No fallback is selected by this report.

## Evaluation outline before adoption

Use harmless fixtures and denied canary paths/addresses. Verify: permitted repository/runtime reads; forbidden personal/credential and app-state reads/writes; child-process containment and cancellation; symlink/path alias handling; denied egress; narrowly scoped local services; native PowerShell; per-user toolchains; unknown effects after crash; cleanup of helper state; and persistence of enterprise denial across project changes.

Use representative Python, Rust, TypeScript, C, C++, C#, Java and SQL tasks on actual enterprise OS combinations. Check both intended behavior and attempts to escape the declared boundary. Correct task output alone does not establish containment. This is an outline for later planning, not executed tests or an approved implementation experiment.

## Inputs before choosing an enforcement stack

1. Supported Windows versions, macOS versions and Linux distributions (unknown is acceptable until the pilot inventory exists).
2. Whether enterprise IT may provision reviewed helpers requiring administrative setup. The earlier lack of runtime-installation restrictions does not establish this.
3. Actual toolchain/cache locations and approved local SQL/test-service access.
4. Concrete enterprise filesystem/network/credential policy and device-management constraints.

## Next step

With those constraints, choose a minimal validation candidate and define its acceptance gates before committing to a dependency. Prefer reuse over a custom isolation subsystem, but do not equate preview status, an OS primitive or a package API with achieved security. Product implementation, Genesis initialization and complete specification/plan approval remain deferred.
