# P3 native local isolation progress and remaining gates

## Summary

**Latest result:** the expanded suite now has two passes and one failure. A newly added exact-value HKCU Environment canary is readable despite clean process environment; see `09-credential-isolation-blocker.md`. The earlier three-pass result below predates this added credential check and remains historical evidence only. The failing assertion is retained.

Three runnable native integration cases now pass on the authoring Windows x64 host. They cover protected files and an actual SQLite authority database, a synthetic private registry canary, a junction escape, controlled IPv4/IPv6 loopback, inherited descendant denials, normal parent exit, and abrupt launcher termination. Every case verifies restoration of the temporary policy-key permission and an unchanged execution-policy value.

P3 is **not complete**. The owner explicitly reported that an isolated IT-approved remote endpoint and DNS resolver are unavailable. The production permission lifecycle, complete agent tool boundary, coordinator-death recovery, actual enterprise baseline/policy, and full independent review are also open. No missing check is counted as passed or skipped into success.

## Runnable checks and evidence

```powershell
npm.cmd run test:windows:local
npm.cmd run verify:windows
```

The local command builds tests and executes `test/windows.integration.test.ts`. Each case invokes the real pinned Microsoft MXC executable and a fresh disposable fixture, temporarily grants only the known policy-key ReadKey ACE, and verifies the actual request and permission receipts. A separate host query then independently confirms the original DACL, unchanged policy value and absence of that temporary capability ACE. It does not read an old successful result as a substitute for a new run. Unknown platforms, missing artifacts, failed cleanup, missing child identity or uncertain process queries fail rather than skip.

The complete Windows command runs that same local suite and then returns an explicit blocked status for the outstanding requirements. `qualification-status.mjs` is a prerequisite-status guard, not a security test or a fabricated passing runtime receipt. Its non-success is intentional until those requirements are actually implemented and demonstrated.

The inspected candidate and byte hash remain the v1.0.1 x64 release documented in `01-windows-control-evaluation.md`. Requests retain denied ingress/egress/host loopback, no DACL fallback, telemetry disabled, no clipboard or input injection, and the previously approved fixture-only UI initialization setting. No model, unrestricted runner, new runtime or installer was introduced.

## New native results

| Case | Actual assertions |
| --- | --- |
| Protected state / registry | Native PowerShell exits 0; allowed read/write works. Outside synthetic credential, authority file, actual SQLite file and junction-target reads/writes are denied. Controller verifies unchanged protected bytes and the allowed-write marker. |
| Registry canary | A fresh isolated HKCU key holds one synthetic value. The contained process cannot read or write it. Controller verifies its original value/count and removes only that newly created, unchanged fixture key. No real credential store is inspected. |
| Loopback | Both IP families are reachable from the controller before containment; contained connects fail and the controlled listener receives zero workload connections. This is not a remote-egress or DNS result. |
| Normal parent exit | A trusted child signals PID plus process-start identity, performs its own denied file/SQLite/junction accesses, and starts a heartbeat. It is gone and its heartbeat is stable after parent exit, before its natural 10-second completion. |
| Launcher crash | Controller terminates only its own just-launched MXC process after the fixture's readiness signal. The identified trusted descendant stops; protected state is unchanged. This is not a test of death of the Node coordinator or permission-owning PowerShell controller. |
| Permission lifecycle | Each fresh receipt binds the tested scenario to one actual native request; reports restored original DACL, unchanged policy value, ReadKey-only and no inheritance. The experimental controller stays alive for finally-based restoration. |

The host verifies child PID **and start time**, and treats access errors/unknown process-query failures as uncertain. It does not infer exit merely from a timer, a successful kill request or inability to query a process. These remain trusted fixed fixtures, not a production process-identity protocol accepting untrusted workload metadata.

## Remaining work before final independent review

1. **Remote network/DNS:** obtain isolated authorized targets/resolver, prove controller reachability, then demonstrate actual denial for the required traffic paths. Do not probe public services or infer denial from a missing route.
2. **Production permission setup:** platform/security must select an approved scoped identity/provisioning and recovery mechanism. The current finally-based experiment cannot guarantee ACL restoration after its own controller is killed or the machine crashes. Do not ship it as a crash-safe permission broker.
3. **Full runner integration:** qualify actual app read/search/edit/Git/shell operations, authority-state separation, descendants, cancellation and coordinator death. The app still disables real tools; a standalone fixture does not prove those future paths.
4. **Enterprise baseline/policy:** the pilot build/architecture and mandatory allowed paths/toolchains, credential/network rules remain unknown. Authoring-host evidence does not certify the fleet.
5. **Independent review:** a separate human reviews complete diff/current proof after mandatory checks pass. No review approval has been fabricated or inferred from the instruction to continue work.

An owner may review these local results now, but that cannot substitute for the remaining qualification or close P3. Earlier startup failures, the targeted solution, all fresh native requests/results and permission receipts are preserved locally; no project commit or push was made.
