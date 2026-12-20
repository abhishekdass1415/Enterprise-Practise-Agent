# A3 first task draft

**Task ID** `A3-POLICY-DIAGNOSTICS`  
**Status** Draft for owner review  
**Risk** High  
**Dependency** `A2-REPAIR`  
**Requirements** FR-06, FR-07, FR-08, NFR-01, NFR-02, NFR-03 and NFR-04  
**Acceptance criteria addressed** AC-05, AC-06, AC-07 and AC-08, within the scope below

## Outcome

The installed Windows CLI applies protected organization policy before project and developer preferences. An operator can run `--doctor` to find why the approved local model or qualified Windows worker is unavailable and see a concrete next step. The same checks govern the affected installed workflow before context submission to the model or native dispatch.

## Scope

- Define which settings organization policy owns, which settings projects and developers may refine, and how the application identifies the source of each effective setting. Policy must come from a protected application-managed location outside the repository. Preferences can further restrict policy-permitted behavior.
- Reuse the existing package launcher, model identity checks, and native worker controls. Improve `--doctor` and the corresponding terminal blocker messages for the supported Windows x64 setup. Doctor inspection is read-only.
- Cover the existing approved local model and qualified worker profiles. Keep approved documentation sources, evidence access/export/retention, and expansion of repository or worker capabilities for separate tasks.

## Acceptance checks

| Scenario | Pass condition |
|---|---|
| Preference precedence | On a supported setup, permitted project and developer preferences take effect with visible provenance. Both layers can restrict an allowed setting. A fixture that asks to loosen a protected restriction is rejected, and repository text or model output cannot grant authority. |
| Policy integrity and drift | Missing, malformed, or untrusted mandatory policy blocks the affected operation. Changing effective policy between review and execution invalidates the affected approval before dispatch. A Windows test exercises the protected policy location using the qualified worker identity. |
| Model identity and availability | Separate cases cover unreachable local inference and unexpected model or runtime identity. Doctor identifies the actual blocker, and the workflow pauses before sending task context or selecting a substitute. A matching approved configuration passes. |
| Worker readiness | Doctor distinguishes a missing or mismatched worker, a disabled or spent profile, and an unavailable required worker session. The Click v18 failure scenario yields actionable instructions. If session inspection is unavailable, doctor reports readiness as unknown and the affected dispatch stays blocked. Readiness inspection starts no worker. |
| Diagnostic safety | Terminal and JSON output include status, reason, and a next step. Synthetic secret values in settings or probe errors do not appear in output, and untrusted text cannot change the effective decision. |
| Installed package behavior | On a clean supported Windows setup using the existing offline package path, verify healthy and blocked diagnostic results through the installed launcher. Reconcile the readiness output with the actual entry-point decision. Preserve the existing install and app-only uninstall behavior. |

## Proposed Genesis gates

| Gate | Evidence |
|---|---|
| `typecheck` | `npm.cmd run typecheck` |
| `policy-diagnostics` | Proposed `npm.cmd run test:a3-policy-diagnostics` for precedence, policy drift, availability, and diagnostic safety checks. |
| `package` | `npm.cmd run verify:package` with installed diagnostic coverage added to the suite. |
| `windows-setup` | Proposed `npm.cmd run verify:a3-windows-setup` to validate retained healthy and blocked observations from the supported Windows setup, including the worker-session case. |
| `independent-review` | Owner review of the current source, gate results, Windows evidence, and scope limits. |

**Proposed implementation scope** `src/policy.ts`, `src/model.ts`, `src/cli.tsx`, `src/alpha-ui.tsx`, `tools/package`, relevant policy and package tests, `package.json`, and Windows development documentation. The contract should identify any new configuration or diagnostic modules before implementation.
