# P6 native timeout and per-action dependency policies

## Summary

The fourth approved attempt reached the first Python native verification, returned native code 124 with drain observed, then cleaned up. Inspection confirms one action, zero model calls, zero owners and one ownership history entry. All workspace and staged-code hashes remain unchanged.

The policy configuration was 1,179,081 bytes with 13,457 readonly path entries. The report arrived about 50,136 ms after configuration creation, matching the 50-second outer JobHost bound and its timeout exit convention. No native-tool result was present. The original report did not retain the helper timedOut flag or native entry/checker-stage markers, so the exact stalled stage is unknown. Excess policy initialization work is a supported hypothesis, not proof of the cause. No passing Python check is inferred.

Preserved bundle: C:\ProgramData\EnterpriseAgentP6-f0b4773b2f684df5a190e750bfba55c3. Final evidence: authority/artifacts/b4c77eaf-9361-4e62-a88b-8ef12b284995.json, SHA256 d27d5e99d812a8047fbd042ba08518d1c1e2b069ef5744a4e7f52c8632086c73. Inspection is .genesis/local/p6-timeout-failure-inspection.json. The consumed bundle is not replayed.

## Changes

Previously every action received every toolchain's files, including 6,492 Git files and 2,363 Python files. Each action now selects a subset of the existing reviewed inventory: fixed Python stdlib reads for Python checks, the appropriate Rust/TypeScript files or Java/.NET/MSVC dependency roots for their checks, and only Git cmd/mingw64-bin for diffs. Read/edit actions receive no external compiler dependencies. Selected bundled directories remain readonly to support module discovery. No new runtime, model, network permission or write target was introduced.

Concrete audit counts for verification: Python 311; Rust 924; TypeScript 249; C and C++ 1,231 each; C# 664; Java 302; SQLite 138. Read/edit policies have 138/137 entries; Git diffs have 307. These are policy-size/subset checks, not native isolation proof or measured startup speed.

The 50-second native bound remains unchanged. Reports now retain elapsed milliseconds, policy size/count, raw JobHost lifecycle flags and whether native-tool/checker entry markers were observed. Markers are diagnostics only and cannot approve or verify work. Attributable drained failure reports are persisted before reporting their exit reason instead of being hidden behind a generic mismatch error.

All nine local P6 tests pass, covering per-language dependency subsets/denials, a real Windows reader lock, JSON publication concurrency, startup diagnostics, lease validity, model path/hash binding and SQLite denials. Native/model language qualification and final review remain pending.

## Fresh protected plan

New bundle: C:\ProgramData\EnterpriseAgentP6-079a8fc014f9493694867b13d55b59b1.

Review its authority/review.md and authority/plan.json. The task remains the eight public arithmetic targets, named installed toolchains, approved local Qwen runtime/digest, network-denied native tools, scratch-only compiler outputs and readonly disposable SQLite checks. The new nonce and final source/dependency-selection hashes require actual new approval. No previous task approval is carried forward.

Keep AgentUser signed in and return to the normal account. In administrator PowerShell, run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP6-079a8fc014f9493694867b13d55b59b1\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

Windows requires elevation for the cross-account task registration. This command registers one standard-AgentUser task without a password and does not execute it.

In normal, non-administrator PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:languages:policy
```

Review the plan and type APPROVE only if accepted. Return the output/evidence. If it stops, preserve the new diagnostic records and do not rerun the consumed bundle. P6 cannot complete until actual proof for all eight languages passes verify:languages and a human reviews the final results.
