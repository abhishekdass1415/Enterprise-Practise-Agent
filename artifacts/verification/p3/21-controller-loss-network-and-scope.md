# P3 scope correction and remaining qualification

## Why P3 was not finishing

Status reports repeatedly mixed P3's native execution-boundary qualification with P5's complete model/context/task/policy/store/UI integration. The approved implementation plan assigns that full connection and first model-driven coding task to P5, after P3 and P4. P3 still requires a selected preflight/execute/reconcile path, effective restrictions for every repository tool, interruption/ownership behavior, baseline and security review. This clarification does not waive or relabel any failed security test.

The fixed application-to-AgentUser path has passed. It is not yet a qualified general execution backend: hard-coded suite commands cannot stand in for arbitrary bounded approved actions, protected production provisioning and current-plan enforcement. Those limits must remain visible; there is no production fallback.

## Controller-loss implementation

The application now publishes an atomic, nonce/epoch/sequence-bound liveness record in a worker-readable, owner-writable control directory. It renews only while ownership, current fixed-suite policy and cancellation state remain valid. Publication stops on coordinator death; policy change or cancellation publishes inactive control. The worker checks freshness with both bounded wall-clock validity and a monotonic renewal deadline, rejects identity/sequence changes, stops a live native process when control is lost and checks before starting another action. A five-second liveness deadline is a command-control bound, not a repair-attempt cap.

The initial native check was converted from synchronous execution so controller revocation can interrupt it. Extended native operations subscribe to the same signal. Contained workloads are denied the entire control directory. New worker/owner checks require that the trusted worker cannot open the lease for writing and the contained workload cannot read it. Application manifests must explicitly request this provisioned mechanism; old bundles are not silently accepted as current proof.

Two executable tests in `dispatch-control.test.mjs` pass: malformed/revoked/replaced/stale control is rejected, and stopped renewals terminate a real job tree with stopped heartbeat and an absent descendant before natural completion. Eight policy/ownership/recovery tests and TypeScript typechecking pass after the integration. PowerShell/JavaScript syntax checks pass. These observations are local authoring-identity proof. The changed mechanism still needs actual AgentUser coordinator-loss/policy-revocation qualification; no new cross-account pass is inferred from old completed bundles.

No fresh happy-path bundle, task or registry canary was prepared in this work. Existing completed trials remain intact. The application driver now refuses completed/attempted bundles before opening ownership state, avoiding accidental replay/history mutation.

## Network authorization and measured result

The owner authorized using their laptop's own IP/ports, but supplied no separate controlled remote endpoint or resolver. The suite now selects an assigned private, non-loopback IPv4 address from the local interface inventory and binds temporary TCP and synthetic NXDOMAIN DNS listeners to that exact address. Reachable uncontained baselines are required. It neither queries configured ISP/router DNS nor contacts another machine, forwards DNS or changes firewall policy. No MAC address is needed or collected.

The actual authoring-identity native suite passed, including `hostNonLoopbackTested: true`, zero contained TCP arrivals and zero contained DNS queries at both loopback and own-address listeners. Evidence is `C:\Users\acer\AppData\Local\Temp\epa-native-suite-d9DxCh\reports\result.json`. This is a same-host non-loopback test, not an off-machine egress or service-mediated test. Those categories remain unqualified; the laptop's IP cannot be honestly relabeled as a controlled remote machine.

## Remaining P3 exit work

1. Finish and qualify the bounded execution backend's protected policy/current-approval contract; keep P5's complete model-driven product integration in P5.
2. Run actual AgentUser interruption/revocation and explicit recovery cases for the changed control path, preserving unknown effects and ownership. Batch these cases rather than requesting repeated unchanged happy-path trials.
3. Supply approved off-machine/service-mediated fixtures, or leave those required controls unqualified. Do not substitute arbitrary public services, local routes or mocked denial.
4. Reconcile the automated Windows verifier with the selected configuration while retaining historical same-identity negative controls; produce fresh source-bound mandatory proof. The Windows gate currently remains failed/unqualified.
5. Obtain the security owner's final human review of the current diff and passing required evidence. The implementing agent cannot record its own independent approval.

The owner-accepted development baseline already passed all fourteen checks. Its acceptance is not a substitute for the outstanding tests. P3 is incomplete, and no P4/P5 activation or final approval is claimed here.
