# P5 runtime observer diagnosis and explicit replacement

## Summary

The cancelled negative bundle correctly rejected reuse. The refreshed positive task remains approved and unstarted. Its launch was blocked by the old runtime observer, not by a failed coding attempt.

The recorded Ollama process remained alive at its pinned path/start time; `/api/version` responded with 0.40.16 and the approved model digest remained installed. Windows TCP state fields were inconsistent even for independent controlled sockets. This supports a diagnosis of unreliable state reporting on the accepted development laptop. The responsible Windows component, driver or other cause is not established; this is not a fleet-wide/vendor defect claim.

## Reproduction

`diagnose-runtime-listener.ps1` queried Microsoft's IP Helper API and opened only a temporary local-loopback canary. Both samples returned the runtime endpoint in the explicitly requested listener table, while its raw state differed between tables (including 6 and 1). A known live canary listener returned state 0. The CIM state also differed. The diagnostic receipt is `.genesis/local/p5-runtime-listener-diagnostic.json`, explicitly `qualification: false`.

The original P4 observer filters `Get-NetTCPConnection -State Listen`, so it cannot qualify this observed state. It is preserved unchanged; its failure is not suppressed.

Primary API references:

- [GetExtendedTcpTable](https://learn.microsoft.com/en-us/windows/win32/api/iphlpapi/nf-iphlpapi-getextendedtcptable)
- [Explicit listener, connections and all-endpoint table classes](https://learn.microsoft.com/en-us/windows/win32/api/iprtrmib/ne-iprtrmib-tcp_table_class)
- [IPv4 owner/PID row fields](https://learn.microsoft.com/en-us/windows/win32/api/tcpmib/ns-tcpmib-mib_tcprow_owner_pid)
- [IPv6 owner/PID row fields](https://learn.microsoft.com/en-us/windows/win32/api/tcpmib/ns-tcpmib-mib_tcp6row_owner_pid)

## Explicit P5 observer

`artifacts/verification/p5/inspect-runtime.ps1` selects one documented observer directly; it does not retry the old failure with weaker predicates or relabel an unknown state as Listen. It uses native table classes to classify endpoints, preserves the anomalous raw state values, and requires all of the following:

- The original PID, process start time, executable hash, runtime version and approved local model name/digest match.
- Cloud-disable confirmation is present and the API endpoint is the approved numeric loopback address.
- Live IPv4 and IPv6 loopback controls each transfer an expected byte. Across two samples, their one listener and two connected endpoints must appear in the correct table classes, with the all-endpoint table matching that complete union.
- Across both address families, the runtime has exactly one listener: IPv4 `127.0.0.1:11434`. Wildcard, extra or unexpected listeners fail.
- Every runtime endpoint in the all-endpoint table is accounted for by the listener/connection tables. Any non-loopback connection fails regardless of its state field.
- Process identity is rechecked and temporary canary listener cleanup is observed before success is recorded.

`test-runtime-tables.ps1` passed one valid case and seven denial cases: missing listener, wildcard bind, wrong port, non-loopback connection, unclassified endpoint, duplicate listener and wrong owner. No remote IP is contacted by these predicate fixtures. The live inspector then passed using the same running runtime/model, without restarting it, downloading anything, changing firewall/policy/runtime settings or modifying product coordinator bytes.

Receipt: `.genesis/local/p5-runtime-inspection.json`; status `p5-local-runtime-inspected`, PID 27132, loopback-only listener, cloud confirmation and canary cleanup observed. Source SHA256 `c3ed993be92bd74d5aaa5f59a65c5770972347fd8359bed81f13ed21d28fcf44`; reader SHA256 `e9e192306caea8cb7214a72afb90f9ed05544a6b48af2f33d05b201b53118578`.

This is an explicit point-in-time development observer. It does not repair the Windows state-reporting anomaly, establish continuous network isolation or expand the accepted fleet baseline. The qualified native execution/network boundary remains unchanged. Final human review must include this observer change and its limitations.

## Next step

The refresh bundle `735150fd520c4c4a954b0c2769b5bf18` still passes provisioning inspection: current approval, no running instances/triggers, no worker marker or task database. No new administrator provisioning is required.

In the normal owner terminal:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
powershell.exe -NoProfile -File artifacts/verification/p5/inspect-runtime.ps1
if ($LASTEXITCODE -eq 0) {
    npm.cmd run demo:repository:refresh
}
```

Review the separately displayed plan and press `y` if approved. Wait for final evidence before quitting. If inspection fails, stop and inspect its error. Do not replay either consumed negative bundle. After the actual refreshed result, run current P5 gates and the explicit observer checks, then obtain final human review before completing P5.
