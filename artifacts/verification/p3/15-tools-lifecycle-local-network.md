# Combined native tools, lifecycle and local network suite

## Summary

Update: the combined suite ran under the actual AgentUser identity. The protected scheduled-launch record at `2026-11-16T08:40:32.9077486Z` reports task result 0 without a password. Normal-owner verification at `2026-11-16T08:41:27.1578738Z` passed all thirteen checks, including the extended suite and bounded edit. All seven case records match the expected tool/network/exit/crash/cancellation/timeout/coordinator-crash outcomes. The exact temporary task was independently confirmed absent, and the unchanged synthetic registry value was removed and removal verified. Bundle `9b50de8ffa894c56b9d41b0834b78b60` is complete; do not replay it. Earlier prepared/pending statements below are historical and superseded by this update. Application execution/ownership binding and the other listed qualification gaps remain open.

Implemented and locally exercised an unprivileged Windows Job Object lifetime helper plus real MXC fixtures for file read/search/edit, Git diff, native PowerShell, TCP loopback and DNS loopback denial. The authoring-identity suite passed. Its protected AgentUser counterpart is prepared, not executed. P3 is not complete, and production tools remain disabled.

The final authoring-identity report is `C:\Users\acer\AppData\Local\Temp\epa-native-suite-BG9fvj\reports\result.json`. It reports successful tool/network checks plus normal workload exit, workload crash, supervisor cancellation, timeout and actual coordinator-parent crash. Each lifecycle case checks a live descendant heartbeat, stopped writes before natural completion, and an absent descendant PID. Inspection errors do not count as absence; a present or reused PID blocks the check.

## Implementation and reproducibility

`tools/execution-helper/JobHost.cs` is built by `tools/execution-helper/build-job-host.ps1` with the existing x64 .NET Framework compiler. No package, service, account, execution policy, privileged helper installation or password handling was added. The generated executable remains in the ignored inspected-candidate directory.

Current source SHA256: `4BACFD7813724DDE96CE54FB137C2DC28029D34AEB6350E875C29C4022D3949B`. Staged executable SHA256: `72F1B171B5EECC6D345C57794022D45226C1E4E54E3AA8C2288A96C4303C7C25`. This local build is not Microsoft-signed or an enterprise-approved distribution.

The helper validates the coordinator PID and creation FILETIME against a live process handle, starts the child suspended, assigns it to an unnamed non-breakaway kill-on-close job, then resumes it. Job handles are not inherited. It waits for the primary process or coordinator handle, or the fixture timeout, terminates the job and checks its active-process count. If the helper itself terminates, Windows closes the last handle and terminates the job tree. A missing drain receipt still means uncertain application reconciliation; neither a timeout nor a bare helper exit authorizes workspace ownership release.

The parent-crash fixture detaches only the trusted helper so that its explicit parent-handle watch is tested independently of Node's attached-child cleanup. MXC's workload and its descendants remain in the non-breakaway job hierarchy. The fixed fixture confirms `coordinatorExited: true` and a drained job after the parent actually aborts.

Run from the repository with native Windows:

```powershell
& .\tools\execution-helper\build-job-host.ps1
node artifacts/verification/p3/verify-job-lifetime.mjs tools/execution-helper/mxc-v1.0.1/job-host.exe
node artifacts/verification/p3/verify-native-suite.mjs
```

TypeScript typechecking and JavaScript syntax checks also passed during this change. These are not replacement security proofs. The existing mandatory Windows gate remains failed/unqualified; it is not relabeled by these additional fixture results.

## Network scope

The suite starts synthetic TCP listeners on IPv4 and IPv6 loopback, and a UDP loopback resolver returning synthetic NXDOMAIN responses. Uncontained baseline connections/queries must reach those actual listeners. Contained TCP attempts must fail, and contained DNS queries must produce no arrivals at the resolver. No public endpoint, enterprise system, arbitrary configured resolver or remote service is contacted.

These observations establish local-only denied effects. They do not qualify remote egress, remote DNS or service-mediated escape. The owner previously reported approved remote targets/resolvers unavailable; that remains a prerequisite gap.

## Diagnosed startup failure

Early local lifecycle runs failed when the contained Node process attempted to start another Node process. Block-mode capture identified a denied read of the approved `C:\Program Files\nodejs\node.exe`. An explicit read-only grant for that exact already-approved executable fixed the failure; no broad filesystem, registry or network grant was introduced. The tests then passed unchanged termination assertions. The earlier failed diagnostic fixtures were preserved.

## Pending AgentUser run

New bundle: `C:\ProgramData\EnterpriseAgentP3-9b50de8ffa894c56b9d41b0834b78b60`.

Owner-only launcher: `authority\launch-agentuser-task.ps1`, SHA256 `56EAA9E91DAF9EABC8B1B4A6D7CC0A85BD76347F74DF4C11A9619C037D6FAFF6`.

The still-unexecuted bundle was finalized with the stricter process-inspection check before handoff; its initial preparation receipt is preserved as `authority\owner-receipt.pre-finalization.json`, and final manifest/owner receipt hashes match the staged code. No completed bundle was modified or replayed. Its exact synthetic registry value remains pending normal-owner reconciliation after this new run.

The normal owner must run the staged launcher once from administrator PowerShell while AgentUser remains signed in. This uses the previously demonstrated fixed interactive-token task, without a password. The normal-owner verifier now additionally requires the extended suite pass and the expected bounded file edit. It must verify and remove only the matching synthetic registry value after the actual run, including a failed run where cleanup can be established safely.

## Remaining P3 obligations

- Actual AgentUser evidence for this combined suite and normal-owner verification.
- Binding the application's execution/ownership path to protected preflight, execute and reconcile; the fixed native fixture does not mean the application now runs arbitrary approved coding tools safely.
- Production protection/provisioning, enterprise policy and actual supported baseline; same-identity historical exposure tests remain valid failures for their old configuration.
- Required remote/service-mediated network qualification, with approved test targets.
- Independent human review of the final diff and current passing mandatory proofs. This implementation self-check is not that review.

The approved [Genesis skill](../../../tools/genesis-kit/skills/genesis/SKILL.md) states: "A separate human approves it only after checking the diff and proof". No independent-review approval or P3 completion is inferred from a test run or a request to continue.

Windows lifecycle mechanisms are documented in [Job Objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects) and [job accounting](https://learn.microsoft.com/en-us/windows/win32/api/winnt/ns-winnt-jobobject_basic_accounting_information). The job helper manages lifetime only; MXC continues to enforce the selected filesystem/network policy.
