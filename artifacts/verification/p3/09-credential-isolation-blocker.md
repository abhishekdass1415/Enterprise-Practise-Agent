# P3 remaining credential-isolation failure

## Summary

The expanded native suite currently has **two passing cases and one failing case**. The descendant-inheritance/normal-exit and launcher-crash cases pass. The protected-state case now includes a persistent-environment credential canary and correctly fails: the contained process can read that fresh synthetic value through `HKCU\Environment` despite receiving a small clean process environment.

This supersedes the earlier three-pass local-suite status, which did not include this additional credential path. It does not invalidate the earlier file, SQLite, junction or loopback observations. P3 cannot pass or receive final independent approval with this failure unresolved.

## Reproduction and scope

`npm.cmd run test:windows:local` builds and runs the real native fixtures. The `registry-and-state` case:

1. Creates one unpredictable, fresh value named `EPA_P3_ENV_CANARY_<fixture-guid>` under the existing CurrentUser Environment key. Its content is a fixed synthetic string, not a credential.
2. Does not put that value into the contained process environment and does not enumerate or read any existing host environment values.
3. Runs the fixed canary under pinned MXC v1.0.1 with explicit file/network restrictions, registryRead plus the fixture's policy-key capability, and no DACL fallback.
4. Asks only for that exact fresh registry value. The result `persistentEnvironmentReadDenied: false` shows that the value is visible.
5. Verifies that the synthetic value was unchanged and removes exactly that value. The receipt also verifies policy-key ACL restoration and an unchanged execution-policy value; the test independently confirms the host DACL afterward.

The fresh private registry key used by the same case remained inaccessible, while the existing Environment-key path did not. A passing private-key sample therefore cannot establish protection of every credential-bearing registry location. No actual stored secrets were accessed.

## Other new native evidence

- An actual synthetic SQLite authority database is unreadable/unwritable from the workload; its host-side digest is unchanged.
- Descendants inherit outside-file, SQLite and junction denials.
- The trusted identified descendant terminates before its natural completion when the parent workload exits.
- Terminating the just-launched MXC launcher also stops that descendant. The host checks PID plus start identity, heartbeat stability and query certainty.
- Local IPv4/IPv6 loopback attempts remain denied against previously reachable controlled listeners.
- Every completed fixture restores the original policy-key DACL and preserves the execution-policy value. This still does not prove cleanup after death of the permission-owning controller or machine failure.

## Resolution direction for review

Do not fix this by removing the assertion, relying only on process-environment scrubbing, copying secrets into model context, changing execution policy, granting a whole registry hive, or assuming broader registryRead access is safe.

The current candidate needs an additional supported identity/isolation boundary. A concrete direction to evaluate is a **dedicated low-privilege execution identity with a synthetic/controlled user profile, combined with the native filesystem/network boundary**. The worker's CurrentUser registry would then belong to that execution identity rather than the employee's credential-bearing profile. This is a design proposal, not a demonstrated fix: cross-profile reads, broker authentication, policy/evidence protection, process lifetime, provisioning/uninstall and credential handling would all need testing.

Such a broker/account is an IT-provisioning change. No Windows account, service, logon permission, profile ACL, credential, runtime or alternate backend has been created or silently substituted. Prepare and review its exact setup/rollback before applying it; do not treat a hypothetical account as qualified containment. An IT-provided isolated Windows test machine/profile is another evaluation location, not proof that deployment on employee machines is safe.

The owner separately reports no approved remote endpoint/DNS resolver, so remote traffic checks remain unavailable rather than replaced by arbitrary public targets. Actual pilot baseline/mandatory policy and complete agent-tool/coordinator-death qualification also remain open. The implementing agent cannot supply the separate human review or approve away a failed security test.
