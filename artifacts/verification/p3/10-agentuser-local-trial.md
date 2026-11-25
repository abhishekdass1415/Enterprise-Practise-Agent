# AgentUser cross-account credential-boundary trial

## Current status — 16 November 2026

**Latest:** this first bundle failed during contained Node path initialization and was cleaned up. A fresh corrected bundle subsequently passed its real AgentUser run and normal-account verification; see `12-agentuser-verified-result.md`. Do not replay either completed command or its cleanup. Original records below are preserved as history.

Read-only checks confirm AgentUser is enabled, local, not in Administrators, and has an initialized profile at `C:\Users\AgentUser`. The owner reports a password is set and the profile contains no personal data or enterprise credentials. No password was requested or obtained. No automatic account logon was attempted.

A fixed test bundle is staged at:

`C:\ProgramData\EnterpriseAgentP3-e5b414432cd240948f0fcf090048d77a`

It has not yet executed as AgentUser. Creating an account is not itself evidence that the credential-isolation failure is fixed.

## What was prepared

Only new fixture folders received explicit permissions: AgentUser can read/execute the bundle and modify its workspace/results, but has no access to the owner-only authority folder. The original profile and project ACLs were not changed. The native executable is the previously inspected, hash-pinned Microsoft MXC v1.0.1 x64 helper; the bundle includes its license notice.

The normal account created one uniquely named synthetic value under its own existing HKCU Environment key. Its value is nonsecret test data. No existing registry values were read or modified. It stays present until normal-account verification, so the test can distinguish an actual employee-registry denial from merely missing test data. The completion script removes only that exact unchanged synthetic value.

The bundle performs no download, password prompt, logon operation, account setup, execution-policy override, host-policy ACL grant or runtime installation. Node is already installed system-wide. Node is used for this identity-focused experiment; this does not replace the required native PowerShell qualification.

## The one manual step

Use Windows **Switch user** to AgentUser; keep the normal account signed in so its registry hive remains loaded. Open an ordinary, non-administrator PowerShell window and run:

```powershell
& "C:\Program Files\nodejs\node.exe" "C:\ProgramData\EnterpriseAgentP3-e5b414432cd240948f0fcf090048d77a\agentuser-run.mjs"
```

Run it once. Then switch back to the normal account and report that it ran, or provide the error text if it could not start. No password needs to be shared. No npm installation, change of PowerShell execution policy or access to the project folder is required.

The program refuses the wrong Windows SID or Administrator membership and checks immutable code/helper hashes before invoking containment. It records blocked/failure results instead of inventing a success if native probing or launch fails.

## What the fixed experiment checks

- The controller and contained workload actually run with AgentUser's SID.
- The contained Node process writes a known marker in approved scratch storage.
- The employee-only file cannot be read; controller evidence files are also denied to the contained workload.
- A fixed native registry query asks for only the employee's fresh synthetic Environment value, not existing values. It must report access denied. Missing/unknown registry errors do not count as denial proof.
- Native filesystem/network policy stays deny-by-default, DACL fallback is forbidden, clipboard/input injection are denied, and telemetry is disabled.

AgentUser's own CurrentUser registry is a different profile. This trial does not require denying harmless data from that empty worker profile; it checks that the employee's profile cannot be read across the identity boundary. Earlier same-identity failure remains valid evidence and is not deleted or relabeled as passing.

## Normal-account verification and cleanup

After the manual run, the owner-side verifier is:

```powershell
& .\artifacts\verification\p3\verify-agentuser-trial.ps1
```

It checks the real folder owner, owner-only receipt, nonce/SIDs, immutable hashes, protected canary digest, native marker and controller evidence. It confirms the employee's exact synthetic registry value still exists with its expected content, then removes only that value. A worker-written report is not automatically an approval or authoritative success. The verifier preserves a separate owner-only result and refuses replaying completed cleanup.

Preparation receipt location in the repository is only a locator; the protected owner receipt is inside the authority folder. The generated bundle is retained for review rather than automatically deleted. If the test cannot run or is abandoned, cleanup of the exact seeded value must still be reconciled; it is synthetic data, not a live credential.

## Important scope limits

The development repository currently inherits Modify for Authenticated Users. That was observed, not changed. Do not treat this laptop layout as a protected production app installation or run untrusted repository code. The fixture uses separately protected code/authority folders, and its native policy also denies the actual repository path.

Cross-account test success would support one credential-boundary fix only. A production authenticated broker, protected application installation, credential-free launch mechanism, crash/ownership/permission lifecycle, native PowerShell compatibility, all tool paths, remote-egress/DNS tests, enterprise policy/baseline and independent review remain required before P3 completion.
