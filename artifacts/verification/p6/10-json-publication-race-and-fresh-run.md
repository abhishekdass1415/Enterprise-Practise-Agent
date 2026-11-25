# P6 partial-JSON publication diagnosis and fresh run

## Summary

The second approved attempt reached worker readiness, then the coordinator reported `Unexpected end of JSON input` before dispatch. Its cleanup succeeded. Actual records show zero actions, zero model calls, stopped sequence zero, no pending ownership, one ownership history record, and unchanged workspace/staged code. Both ready.json and stopped.json are valid when inspected after completion. Evidence: authority/artifacts/5666c42b-865f-4775-9d49-2c099d457c05.json, SHA256 a7d4fc468bc000628f6be761bf0c1a6e1b07049987a310969fde10d3b48e8df2 in bundle 5c9c3a6185ae4cceaf8a1a7106519eed.

The file transport had a concrete race: writeFileSync creates the advertised JSON path before writing its content; the reader immediately parsed any existing final path. The ready read is the changing JSON read before any dispatch, making partial ready publication the supported diagnosis. The original parse stack was not retained, so a retrospective exact stack location is unavailable. The prior control-lease fix worked: this attempt reached readiness.

## Fix and validation

A shared publisher writes a unique temporary file in the same directory, flushes and closes it, then renames it to the final message name. Readers enumerate/watch final .json names only. Existing messages are rejected rather than overwritten; malformed published JSON still blocks instead of being silently accepted or endlessly retried.

The fix covers coordinator requests/stop signals, worker ready/action/stopped/startup-failure records, and native result records. The control lease already used temporary-file replacement. No model, isolation, source grammar, approval or policy permission was broadened.

A concurrent writer/reader regression exercised 40 large JSON messages and checked complete payloads and preservation of existing records. The final seven local P6 tests passed, including lease, startup diagnostics, proposal binding, arithmetic source scope and SQLite denial checks. These local tests do not complete native language qualification.

The prior consumed bundles are preserved. The first still has retained ownership; the second has independently inspected cleanup/release. Neither is replayed.

## Fresh plan and commands

Fresh disposable bundle: C:\ProgramData\EnterpriseAgentP6-737dc35ab05b45f4b11ab4eda4e5c259.

Review its authority/review.md and authority/plan.json. Scope stays the same eight public arithmetic targets, named development toolchains, readonly dependencies, scratch outputs, no native network, readonly disposable SQLite validation, and the same local Qwen model/runtime/digest. A new nonce binds this plan; previous approvals do not authorize this run automatically.

Keep AgentUser signed in, return to your normal account, and in administrator PowerShell run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP6-737dc35ab05b45f4b11ab4eda4e5c259\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This registers one standard-AgentUser task, without a password or launch. Windows needs administrator permission for this cross-account registration; Codex sandbox escalation is not UAC elevation.

In normal, non-administrator PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:languages:json
```

Review the plan and type APPROVE only if accepted. Send the output/evidence. Do not rerun if it starts and stops unexpectedly. The new native run, verify:languages gate and final human review remain pending; P6 is not complete yet.
