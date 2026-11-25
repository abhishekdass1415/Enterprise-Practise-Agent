# Application ownership integration: supervised qualification path

## Result

The application execution module now provides `WorkspaceLease.runJobFixture` backed by the existing SQLite ownership registry. Three real Windows process tests pass. The existing fifteen recovery/ownership regressions and TypeScript typechecking pass after the change.

This is a qualification API, not an enabled production tool runner. No task/UI caller uses it, and `productionReadiness()` continues to block real tools. It intentionally cannot establish AgentUser identity isolation, filesystem restrictions, enterprise approval or permission merely because a process was supervised.

## Observed behavior

- Preflight requires native Windows x64, pinned absolute executable/helper files, matching hashes, a bounded fixture command timeout, a current workspace lease and an observed coordinator creation time. An already-cancelled action starts nothing.
- A pending activity blocks another supervised launch. Attributable intent is persisted before spawning the helper; fixture argv and environment are excluded from the record. The process receives an explicit minimal environment.
- Only the live helper's captured start/drain protocol, expected exit code and absence of interruption can resolve this activity. The native helper does not pass its output handles to the workload. Output limits, malformed/missing results, launch failure or cancellation leave the activity pending.
- Workspace release and competing acquisition remain blocked while the activity is uncertain. A failed command with an observed job drain is recorded as known termination, not as successful verification.
- This change does not add a boolean or PID-only API that clears uncertain execution. A production cross-account reconciliation path is still required.

The executable test cases check a nonzero primary exit and correct Windows argv quoting, actual cancellation after fixture readiness with retained SQLite intent/ownership, and helper hash rejection plus observed timeout/drain. The initial sandboxed run could not create disposable `.git/config` files; the same tests passed outside that filesystem sandbox. No root repository Git state was changed.

Run `npm.cmd run test:windows:ownership` after building the reviewed helper using `tools/execution-helper/build-job-host.ps1`. Current tests live under the approved P3 `test/support` scope.

## Security and remaining application work

The caller supplies inspected pins for this fixture API; these are not model-provided permissions or an enterprise trust anchor. Hash preflight alone cannot replace protected installation/provisioning or prevent a writable executable from changing between inspection and launch. Product execution must load mandatory policy/pins from a trusted protected source, validate current plan approval, use the isolated identity and constrain all repository tools, then bind results and cancellation/reconciliation to the same workspace activity.

The previously owner-verified AgentUser suite demonstrates native tool, credential, lifetime and local-network fixture effects. It does not demonstrate that this new application ownership path has been connected to an enterprise-provisioned cross-account dispatcher. That connection remains open; no production fallback was added.
