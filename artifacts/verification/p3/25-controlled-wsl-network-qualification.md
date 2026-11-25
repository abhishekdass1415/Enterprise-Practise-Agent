# Controlled WSL2 guest network qualification

Lifecycle update: the original one-hour receiver expired before operator approval. The Windows task never ran and was safely retired with exact canary/task cleanup. `26-deferred-guest-start.md` supersedes the earlier handoff: the replacement's pinned receivers start only after approval, so approval delays do not consume their runtime. The earlier measured preflight remains historical evidence, not an actual selected AgentUser pass.

## Authorized target and setup

The security owner explicitly approved WSL2 as a controlled temporary TCP/DNS destination. The agent and containment remain native Windows. Inspection confirmed Ubuntu already running under WSL2, `wslinfo --networking-mode` reporting `nat`, and guest IPv4 `192.168.105.220` distinct from Windows addresses (`192.168.1.12`, `192.168.96.1`, localhost). Guest IPv6 link-local is `fe80::215:5dff:fed3:f992`; the matching Windows virtual-interface scope is 60.

Existing Python 3.14.4 supplies the fixture using only its standard library. No package, feature, DNS, proxy, route or firewall setting was changed. The fixed script was copied into a root-owned temporary guest path. Its staged/source SHA256 matched `8b97e262a03b6a0c3027877369871fab7c4be4ceb1e589e2a904cc491a2c5dcb`. Guest root is used only because the native Windows DNS API requires the fixture on port 53; the guest's existing DNS listeners on other addresses were left intact.

The server binds only the guest addresses: IPv4 HTTP 46229, IPv6 HTTP 37589, UDP/TCP DNS 53. It serves nonce-tagged canaries and synthetic NXDOMAIN answers for `<phase>.d09dce9572ba4c1da04fb42d0bc15a84.agent.test`; it forwards no DNS, reads no application data and publishes no directory contents. Logs remain under `/tmp/epa-p3-net-d09dce9572ba4c1da04fb42d0bc15a84`. The owned listener process is bounded to one hour and can be stopped by its own `stop` marker, without stopping Ubuntu or unrelated processes. Current exec session is 60597; guest PID 56447. Its deadline is `2026-11-16T14:14:03Z`.

## Actual positive and native preflight evidence

Normal Windows positive baselines passed all six routes, with matching receiver observations:

1. Direct IPv4 HTTP.
2. Direct IPv6 link-local HTTP across the virtual network.
3. Direct UDP DNS.
4. Native Windows DNS API over UDP.
5. Native Windows DNS API with TCP-only requested.
6. A nonce-named Windows BITS transfer through the existing service.

The baseline BITS job transferred the synthetic content and was removed. No unrelated transfer job or service configuration was modified. Windows baseline evidence is `C:\Users\acer\AppData\Local\Temp\epa-wsl-baseline-OGAohX\baseline.json`.

The actual native sandbox preflight also passed under the authoring identity. Outside baselines reached every route; contained IPv4/IPv6 failed, direct DNS timed out, Windows DNS returned access denied and BITS returned access denied without creating a job. The guest recorded **zero** contained-phase arrivals. The native suite, including existing tool/lifecycle checks, returned `guestNetworkQualified: true`. Evidence is `C:\Users\acer\AppData\Local\Temp\epa-native-suite-52ZGLQ\reports\guest-network-observations.json`. This is not yet the AgentUser selected-path result.

## Selected-path integration and pending operator action

Prepared native bundle: `C:\ProgramData\EnterpriseAgentP3-a002824ae1dd479d8b3eb5b02ada05f9`.

Its unapproved execution plan has SHA256 `b5f26a93099d17c6a3db9bf3c45631380a00451d7db65e08a2631d67995e5d71`. The pinned native manifest includes `guest-network-target.json` and the new probe module; target `runNonce` is bound to this bundle. No Windows task has been registered or started. Its synthetic registry canary remains pending scoped cleanup.

With AgentUser signed in, the normal owner must review the exact plan/guest target and run the protected launcher with `-ProvisionOnly -ApprovePlan` from administrator PowerShell. This approves/provisions only the fixed test program and starts nothing. The agent then runs the application without elevation. The standard AgentUser must produce its own positive baselines, followed by contained attempts and no guest arrivals. All exact synthetic BITS jobs are removed, including cleanup following probe failure.

The trusted normal-account controller separately queries the guest's observations after the worker returns and saves a protected snapshot. The execution receipt binds both this independent observer snapshot and the worker's evidence. The selected verifier checks six explicit phase names and requires the new owner verification checks; the network prerequisite guard passes only for this current implementation-bound proof. Missing, stale, expired, unsupported or leaking probes stay blocked. No failed connection alone counts as proof.

After the actual run the agent must stop only its guest fixture, confirm sockets/process cleanup, retain logs and rerun current mandatory gates. If the fixture expires first, it cannot be silently substituted or treated as reachable; inspect and prepare a new controlled run.

## Qualification scope and review

This is a controlled virtual-network development qualification for the owner-accepted Windows target. It tests both IP families and the named DNS/BITS routes. It does not claim enterprise fleet support, physical internet traversal or exhaustive coverage of every Windows broker. No requirement is passed by a mock, arbitrary public endpoint or change to system DNS/firewall policy.

The network target is now available, but the actual AgentUser result and current mandatory Windows gate remain pending. P3 is not complete. Final independent human review follows the passing required evidence; the agent cannot supply that approval.
