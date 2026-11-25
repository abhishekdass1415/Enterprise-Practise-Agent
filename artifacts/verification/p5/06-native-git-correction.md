# P5 resumed checkpoint — 2026-11-17

## Summary

P5 remains active. Both consumed application trials are preserved and must not be replayed. The corrected fixed native pipeline passed author diagnostics; a fresh bundle now requires administrator provisioning and real application plan approval before end-to-end qualification.

The second trial (`ba1b1ee228a445febc3e8af81bec7bd3`) failed Git directory access before any model call or edit. Native denial capture identified denied directory execute access. Explicit Git roots alone did not solve this. The correction runs bounded Git index inspection and no-index diff from writable scratch, keeping repository files read-only except the approved edit target. It reports index/file observations rather than claiming a successful general Git status.

The fixed synthetic diagnostic completed inspection, an expected failing Python check, a scoped edit, passing checks, and an attributable Git diff. All five jobs drained; 25 protected-access denials and preservation of unrelated files were observed. Receipt: `.genesis/local/p5-candidate-readonly-git.json`; raw results: `.genesis/local/p5-tool-probe-17d005ab-3e62-4d5f-80ef-5b692c46c1db/results.json`. Its `qualification: false` is intentional: this trusted-owner diagnostic does not replace AgentUser/model/application qualification.

## Fresh bundle

`C:\ProgramData\EnterpriseAgentP5-b3a8081c8b9644689ab4f942907b1fda`

The staged audit verified current plan/coordinator pins, 2,363 runtime file hashes, 158 narrow runtime read grants, 24 repository read grants and staged code hashes. Five repository author test groups passed using the actual isolated Python runtime. At that audit no setup approval, worker start or task database existed.

Keep AgentUser signed in. From the normal owner account, open PowerShell **as administrator** and run:

```powershell
& "C:\ProgramData\EnterpriseAgentP5-b3a8081c8b9644689ab4f942907b1fda\authority\provision-task.ps1" -ProvisionOnly -ApprovePlan
```

This provisions the fixed task without starting it. Return its JSON output for read-only verification. Application approval is a separate later step in a normal, non-administrator terminal; do not reuse an old consumed bundle.

## Inference reconciliation

The approved Ollama executable was observed running at its pinned path as PID 19408, listening at 127.0.0.1:11434. The API returned the approved qwen3:4b digest `359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7`. No download or model substitution occurred.

Process visibility/listener filtering differed between tool invocations. A duplicate launch exited with address-in-use and overwrote the local launch receipt/log, while the original process remained alive. The strict runtime inspection is therefore pending reconciliation; API reachability alone is not accepted as qualification. Do not restart again or weaken the inspection to conceal this discrepancy.

## Remaining

### Owner-terminal reconciliation

The owner subsequently ran the unchanged strict runtime inspector in a normal terminal. Its saved receipt (`.genesis/local/p4/runtime-inspection.json`, observed 2026-11-17T08:38:49.0994407Z) passed: PID 27132 and start time matched, executable hash and version 0.40.16 matched, the sole listener was 127.0.0.1:11434, cloud-disable log confirmation was present, and zero non-loopback connections were observed. This resolves the pending point-in-time inspection without relaxing any check; the discrepancy between execution surfaces is not diagnosed as a product defect.

Read-only provisioning inspection also passed: current approval, matching principal, zero triggers/running instances, and no worker-start marker or task database. The next step is the real owner-terminal application plan review and execution using `npm.cmd run demo:repository`. Keep AgentUser signed in; press `y` only after reviewing the displayed plan and wait for the final outcome before quitting. P5 is still incomplete.

Verify provisioning and reconcile inference identity/receipt before real application execution. Then inspect native/model results, ownership cleanup and preserved work. Cancellation/recovery and other outstanding P5 scenarios, current executable gates and separate human review remain required. This checkpoint does not complete P5.
