# P5 native cancellation and recovery result

## Summary

The actual owner used `r`, `n`, then reviewed and approved revision 2 in the native cancellation fixture. The first active native action was deliberately interrupted. Independent verification passed for native cancellation, revised approval and explicit inspected recovery. No model call or source edit occurred. The separately approved fresh positive task remains unstarted; P5 is not complete yet.

Bundle: `C:\ProgramData\EnterpriseAgentP5-e419b4317c144c0b95b7acbfba2e75f0`.

Final evidence: `authority/artifacts/a90482c1-84f7-4673-996f-6c35c974c5e1.json`, SHA256 `ace82a56a691c47bcb70121e4fb4223719cc323706e52588b5384ad628925187`.

Read-only recovery inspection returned `interruption-inspected-no-replay`, `fixtureTransport: false`, unchanged baseline `51f86715603f2885abecf2d8c31fc47b376d98f4291e9bdb6c8050a6dc242af5` and a late drained worker result for action `fbd9baa0e39b413c87f6736268980595`. Cleanup, released ownership and absence of the consumed scheduled task were checked. The verifier also checked revision-2 approval, five real protected-access denials in the active marker, zero model calls and unchanged original file hashes.

Under the owner's standing instruction to complete the recovery tests, the assistant invoked explicit `--resume` after the successful inspection. This recorded a freshly inspected recovery request at `authority/recovery/7d7b5451-1152-433a-8b08-2d03e3d5714b.json`, SHA256 `693b25c03ab902ba6ab82a176d5aeec6eccffd92f4bedb7a290abf21383a83d9`. It reused no approval and replayed zero actions; a new protected runner and plan approval remain required. This was not a human final-review approval or automatic continuation of the cancelled worker.

`verifyNegativeRun()` returned `p5-native-cancellation-revised-approval-and-explicit-recovery-verified`.

## Remaining

Read-only provisioning inspection of refresh bundle `735150fd520c4c4a954b0c2769b5bf18` still shows current approval, matching principal, zero running instances/triggers and no worker marker/task database. It is ready for a separate actual plan review.

The unchanged runtime inspector again could not resolve the listener from the assistant execution surface. Earlier it passed from the owner's normal terminal, so do not relax its checks or restart the observed service blindly. The next owner-terminal command should run that strict inspector and launch `demo:repository:refresh` only if it exits successfully. After the fresh positive result, run current gates and obtain final human review.
