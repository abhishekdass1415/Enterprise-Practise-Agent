# P6 execution preparation and handoff

## Summary

The eight-language coordinator, fixed native checks, protected preparation/provisioning scripts and read-only proof verifier are implemented. All eight trusted author recipes demonstrate the expected failing arithmetic baseline followed by four passing checks. Four protocol/SQLite/source-denial tests and 33 approval, UI, recovery, ownership, context and model regressions pass. Type checking passes.

These are development preparation results. P6 is not complete: the real AgentUser/model/native run and final human review have not occurred. `verify:languages` deliberately fails when protected approval or native proof is missing; no missing language is skipped into success.

## Concrete scope

One new bundle: `C:\ProgramData\EnterpriseAgentP6-63e5ddde4bac49edad934755421b8892`.

Eight fixed editable paths: python/add.py, rust/add.rs, typescript/add.ts, c/add.c, cpp/add.cpp, csharp/Add.cs, java/Add.java and sql/fix.sql. The disposable staged baseline is deliberately overlapped. Other files, existing modified notes, untracked work, SQLite database bytes and Git metadata must stay byte-identical. Native workloads have no network access. Compiler outputs and generated fixed check programs stay in scratch.

Python, Rust and TypeScript copies and the already installed SQLite module are staged in the protected bundle. Named MSVC/SDK, Java, .NET and Git dependencies are inventoried readonly. No downloads, installations, global PATH changes, shared databases, commits or pushes are part of this plan. All compiled model text must first match the tiny reviewed arithmetic grammar. SQL is a single fixed SELECT and uses only the new local fixture.sqlite with a readonly connection during validation.

Model: the existing approved Qwen3:4b digest and Ollama 0.40.16 on 127.0.0.1:11434, explicitly selected `ollama-json-language-v1`. The new model protocol and exact configuration are part of the protected plan and require actual terminal approval. A fresh pinned runtime observation happens before consuming the bundle. The runtime preview passed with cloud-disabled evidence and the expected loopback listener.

The application records human plan approval and action/model intents before dispatch. A workspace ownership lease covers the worker lifetime; JobHost must observe drain. Cancellation stops new work and preserves edits/evidence; uncertain effects keep ownership. Policy/control loss blocks execution. There is no fixed repair count; repeated unchanged proposals or no viable verification pause for direction. A consumed/interrupted bundle is not replayed automatically.

## Preparation reconciliation

The first staging attempt stopped after runtime copies because the script incorrectly expected obsolete `bindings` and `file-uri-to-path` packages. Installed better-sqlite3 13.2.0 loads its own native binary directly. No task or model action started. All 2,628 copied files were compared with their source bytes, empty fixture/control/report directories were confirmed, and a specific continuation reused those copies. Original intent is retained in the reconciliation record. No dependency was installed and no completed native action was replayed.

A final pre-review pin retains the prior unapproved draft and binds the final coordinator, review text, plan, provisioner and manifest. This applies only before any approval or execution.

## Human handoff

Review the protected `authority/review.md` and `authority/plan.json`. Keep AgentUser signed in, then return to the normal acer account.

In the normal account's **administrator PowerShell**, run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP6-63e5ddde4bac49edad934755421b8892\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This registers one fixed standard-AgentUser task without a password and does not launch it. Windows requires elevation to provision that cross-account task; Codex sandbox escalation does not supply UAC elevation.

Then in the normal account's **non-administrator PowerShell**:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
npm.cmd run demo:languages
```

The terminal displays the exact plan and asks for `APPROVE`. Enter that only after reviewing it. Ctrl+C cancels. Preserve the output and any evidence path. Do not rerun if execution started or effects are uncertain.

After that run, inspect the actual evidence and run `npm.cmd run verify:languages`. Only successful, source-current native proof for all eight languages can pass. Prepare the final P6 review packet and obtain the independent human review required by Genesis before completing P6.

## Limits

This qualifies eight small public arithmetic fixtures on named development toolchains. It does not establish broad enterprise build-system support, shared/production SQL access, arbitrary repository execution, fleet compatibility or measured team productivity improvement.
