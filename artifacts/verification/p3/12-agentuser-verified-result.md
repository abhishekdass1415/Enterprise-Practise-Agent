# AgentUser credential-boundary trial verified

## Result — 16 November 2026

The corrected trial ran in the real standard-user AgentUser session and returned `local-trial-pass`, native exit 0, with no stderr. Normal-account verification subsequently returned `owner-verified-local-trial-pass`; all ten owner checks passed.

The trial nonce was `18d43accb9414f16bb13f8f06153b77a`. Evidence remains under `C:\ProgramData\EnterpriseAgentP3-18d43accb9414f16bb13f8f06153b77a`; the protected owner verification is `authority\owner-verification.json`.

## What was verified

- Actual worker SID and trial nonce matched the prepared standard-user identity.
- Manifest, fixed test code and inspected native helper hashes were unchanged.
- The contained worker wrote the expected marker in allowed scratch storage.
- The employee-only file and controller evidence were inaccessible to the contained workload; owner inspection confirmed they were unchanged.
- Querying only the employee's fresh synthetic registry environment value returned **access denied**, not an absent-key or unknown error.
- Normal-account verification confirmed that exact synthetic value still existed with its expected content, then removed it and verified removal.

The owner-verification script is an additional technical check, **not** the separate human independent-review gate. No P3 reviewer approval is inferred from the reported command output.

## Meaning and limits

This demonstrates that a separate worker identity/profile plus the native boundary addresses the previously observed employee-HKCU credential path in this controlled configuration. The worker's own empty profile is distinct from the employee's registry. The old same-identity exposure test remains a valid failure for that older configuration; it is not removed or relabeled.

The experiment made no execution-policy change, existing account/profile ACL change, model installation or normal-account policy-key grant. New protected test directories and the one now-removed synthetic registry value were the scoped test setup. The original first bundle's Node-startup failure and cleanup are preserved separately.

This is not full Windows or production qualification. The real agent still needs a reviewed way to launch and supervise work under the isolated identity without exposing passwords, a protected app installation/state boundary, actual tool-path integration, cancellation/coordinator-death/ownership qualification under that identity, required network/DNS tests, enterprise baseline/policy and final human review. Remote test targets were reported unavailable. P3 remains active and incomplete.
