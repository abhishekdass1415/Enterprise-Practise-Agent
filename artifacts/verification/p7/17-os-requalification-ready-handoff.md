# OS requalification: final prepared target and handoff

## Summary

The public coding qualification passed independent verification. Its five native actions, one model edit, 13 passing cases, 25 boundary denials, unchanged unrelated files/Git metadata and removed worker task are captured in the local review evidence described in packet 15. Agent human rework was explicitly declared 0 seconds; this remains a development qualification, not a measured productivity comparison.

The security owner then selected Windows build 26300.9818 as the development requalification target after the old accepted 26300.9711 check failed only on build revision. A separate preflight passes the 14 current-target controls without changing the original validator or old baseline proof. Packet 16 describes the fixed network/process-lifetime suite; this handoff supersedes its draft hashes/address.

## Address/lifecycle correction before approval

WSL stopped automatically after discovery and regenerated its IPv6 address on restart. No Windows requalification task or receiver had been started. The still-unapproved draft was refreshed to the currently held VM address, with all earlier draft bytes preserved under `.genesis/local/p7/os-held-address-draft-026b110d638c4bf39b30fe8ae48275d4`.

One non-root idle WSL shell keeps the VM alive for up to approximately one hour while awaiting approval. It opens no network listener and changes no configuration. The controller writes its exact stop marker once the approved receiver takes over, or during approved-run cleanup. A pre-approval exit can leave the idle hold until its time bound; this is not an active DNS/HTTP receiver or test pass. The receiver's separate 1800-second lifetime starts only after application approval. If the address changes later, execution blocks rather than substituting another endpoint. The hold is recorded in `.genesis/local/p7/wsl-address-hold.json`; no arbitrary process is killed for cleanup.

Current pinned guest: Ubuntu WSL2 NAT, IPv4 `192.168.105.220`, IPv6 `fe80::215:5dff:fe48:52f`, Windows scope 53; HTTP46229/37589 and synthetic UDP/TCP DNS53. No upstream DNS/public target. Existing Python and receiver source are hash-bound. Before/after positive controls, independent guest observations with zero contained arrivals, and normal cleanup are required. Syntax checks, preflight, readonly Git ACL inspection and provisioner preview passed; actual suite evidence is pending.

## Operator steps

Keep AgentUser signed in. In the normal **acer** account, open **PowerShell as administrator**, review the bundle's authority/review.md, then run once:

```powershell
& 'C:\ProgramData\EnterpriseAgentP7Check-026b110d638c4bf39b30fe8ae48275d4\authority\provision-task.ps1' -ProvisionOnly -ApprovePlan
```

Current manifest SHA256: `5855c52ec469a8ab686a604f618fa0862d04dcf19de2f94c611b1d66e05ab656`. Review SHA256: `1e77a8521ea8e066e97a11ed37e9ab6121daea85a12c8d0d1e218db2d8e6b22c`. Prior draft hashes remain historical. This creates only the fixed standard-user task; no password or native suite/receiver execution.

Then, in ordinary PowerShell:

```powershell
Set-Location -LiteralPath 'E:\Enterprise Practise Agent'
node artifacts/verification/p7/run-os-requalification.mjs
```

Review the exact plan and type uppercase `APPROVE` if acceptable. Send the final output. Do not replay the completed coding task or a consumed OS suite. Unsupported controls, stale target, missing evidence or uncertain effects remain blocked. No firewall/DNS/service policy changes, installs or arbitrary external services are authorized.

After actual execution the read-only verifier is `node artifacts/verification/p7/verify-os-requalification.mjs`. It checks both approvals/current pins, exact target, all eight suite outcomes, independent before/after network observations, worker/listener stop and task absence. Final human review and the real-team measured pilot remain pending; no P7 completion, fleet support or exhaustive broker coverage is inferred.
