# P5 successful integration and remaining coverage

## Summary

On 17 November 2026, the owner reviewed and approved revision 1 in the real Ink application. The approved local model and standard-account Windows runner completed the disposable Python task. The independently checked result is verified for that bounded task. P5 remains active because its approved implementation plan also calls for negative-path integration coverage and final human review.

## Observed evidence

Bundle: `C:\ProgramData\EnterpriseAgentP5-b3a8081c8b9644689ab4f942907b1fda`.

Final artifact: `authority/artifacts/8d20e457-1946-4f14-bbda-7bac89c0653f.json`.

SHA256: `b40b492958be4b1ed0548c7c085ad2afd97e1e65d12dff56d86b1014ab143863`.

- Six native actions completed and drained; all 30 protected-access denial observations passed.
- Native Git index/file inspection identified the tracked source, modified notes and untracked fixture. This is bounded index/file inspection, not general Git status qualification.
- Initial Python verification failed: `[false, false, true, false]`.
- One recorded call to the pinned local qwen3:4b configuration proposed the approved edit.
- Actual diff changed only `return a - b` to `return a + b` in `calc.py`.
- Final Python verification passed: `[true, true, true, true]`.
- The independent verifier checked the unchanged notes/untracked hashes, approval binding, model-to-edit attribution, source/runtime pins and final artifact hash.
- Worker cleanup was observed. Ownership database contains zero current owners and one archived ownership record.
- Git no-index diff returned 1 because a difference exists; that is an expected diff result, not a failed verification.

Genesis ran the current typecheck, flow, recovery and repository gates successfully. The repository gate additionally ran five author test groups against the isolated Python copy. The recovery gate passed 15 tests of the shared recovery/ownership components; those tests are not a claim that every P5 coordinator path was exercised.

## Coverage required before final P5 approval

The approved plan, `artifacts/implementation/01-implementation-plan.md`, requires the following beyond a successful task:

| Behavior | Current evidence | Remaining integration work |
| --- | --- | --- |
| Approved edit, failed check and productive repair | Actual model/native task passed | Preserve the completed trial; no replay |
| Existing dirty/untracked work and approved overlap | Actual native run preserved unrelated files | Retain precise bounded-fixture limitation |
| No-progress pause | Implemented repeated-proposal guard | Exercise through the P5 coordinator and validate durable outcome |
| Correction/material revision | Application can pause and invalidate its in-memory approval | Demonstrate renewed protected scope/review; revision 1 is currently fixed |
| Cancellation and explicit inspected resume | Earlier unstarted cancellation/reopening; shared recovery tests | Exercise cancellation during P5 execution and safe explicit reconciliation/resume; existing executed task reopening is deliberately blocked |
| Stale approval/policy changes | Preflight/component checks and per-action guards | Show denied continuation in P5 integration without new effects |
| Tool-output instruction injection | Strict proposal schema and source-authority context | Exercise an adversarial P5 evidence case; model instructions alone do not establish protection |
| Final human review | Application task approval recorded | Separate review after remaining implementation/qualification |

Do not promote passing executable gates into completion while this coverage is missing. Any further source changes make the successful run historical evidence; preserve its pins and require current candidate proof before completion. General repository execution, arbitrary shell/test commands, automatic interrupted-task resume and enterprise deployment remain unqualified.
