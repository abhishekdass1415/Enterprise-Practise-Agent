# Checker v3: approved Windows fixture correction

## Summary

The owner approved proposal 11. Checker v3 gives each extension case a distinct basename, preventing case-insensitive Windows aliasing. All 13 check names, data/metadata assertions, reader formats, negative tests, dependencies and v2 source grammar remain unchanged. The participant's implementation was not edited. Five Python regression/AST tests and four JavaScript protocol/boundary tests pass. These are evaluator tests, not a claimed successful manual or agent trial.

The Windows regression reproduces the old alias (`public-case.csv` and `public-case.CSV` identify one file with lowercase canonical spelling) and verifies all nine distinct new names preserve extension spelling and path equality. A test-directory parent spelling mismatch in Codex's temporary path was corrected by resolving the trusted temporary root before testing; this did not change the evaluator.

Checker SHA256: `c8ac03dc06be4531dda75bb0521d1ee813b677bd2989c8a6c16173aee52a3509`. Protocol `12-pilot-protocol-v3.json` SHA256: `bf68099c89f9a638040ccc9f602155f76fe62c46cb6436907281a7af606937e3`.

Original registrations/protocols/checkers v1/v2 and manual start/checks 1–4 remain unchanged. New append-only registration-v3 and trial amendment records retain hashes and explicit links to the earlier versions. The original raw elapsed time remains; evaluator/setup interruptions are disclosed and not silently subtracted. This trial cannot establish an uncontaminated productivity baseline or real-team readiness.

## Next: manual functional check

In ordinary PowerShell in the normal acer account:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/pilot-records.mjs check af049d797f6748008131476c5637473a
```

This appends the next check using v3. Review the result before declaring the outcome or recording actual rework. No participant code was executed by the assistant as part of registering this amendment.

## Fresh native plan, after the manual result

Prepared but not provisioned/executed: `C:\ProgramData\EnterpriseAgentP7-94d03c4b87f344408d8bfb95a2c0a2cb`. Manifest SHA256: `a8011a73b1b67646491251cbc36e726d89623e860c22a6f77e591e7bd3c67b69`. Review SHA256: `b6fd742b9d2ad29837301057dbd8753eae3c5fd2e790802310b3b1d4f4bc7f1e`.

The original provisioned bundle has zero running instances and no application start/requests; it remains unchanged. Checker-v2's unused staging was inspected and remains unapproved/unused. Do not provision or run either earlier bundle for v3. No task deletion, disabling, replay, downloads or installation occurred.

When ready for the native step, keep AgentUser signed in. From the normal acer account, open PowerShell as administrator, review the new bundle's authority/review.md, and run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7-94d03c4b87f344408d8bfb95a2c0a2cb\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

This registers the fixed standard-user task without running it or using a password. The approved checker change requires this fresh hash-bound setup approval; application execution still needs its own human plan approval and a completed validated manual trial. `demo:pilot` and the proof verifiers now select the checker-v3 pointer.

P7 remains active. Actual functional/native results, review/rework records, remaining enterprise qualification, measured team pilot and final independent review remain pending.
