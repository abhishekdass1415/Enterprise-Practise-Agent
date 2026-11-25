# Manual baseline source-guard incident and proposed amendment

The third manual check was blocked by AST validation before functional execution. Read-only diff inspection shows only two changed conditions: the participant applied lower() to the string used by the CSV/Excel endswith checks. The original file_path still goes unchanged to both readers. This is a reasonable case-insensitive dispatch implementation; functional success has not yet been tested.

The frozen guard currently accepts only Path(file_path).suffix.lower() or os.path.splitext(file_path)[1].lower() comparisons. It therefore rejects the participant's implementation because of syntax, not an observed functional regression. Do not ask the participant to rewrite a reasonable implementation merely to match the evaluator's preferred syntax.

Proposed bounded amendment, requiring owner approval before application:

1. Extend AST validation to accept exactly the participant's two lower().endswith conditions, with the original CSV and Excel literal arguments and unchanged remainder of the source AST. Retain rejection of imports, unrelated effects, reader/path changes and partial fixes.
2. Keep all 13 functional cases, expected initial failures, dependency versions, source snapshot and acceptance outcomes unchanged. Add positive/negative AST tests for this form.
3. Preserve the original checker/protocol, all three check attempts, registration, timing records and already-provisioned native bundle as historical evidence. Do not mutate/replay its approved plan.
4. Register an explicitly versioned checker/protocol amendment with links to the earlier protocol and affected manual trial. Record the evaluator fault and elapsed harness/setup interruptions; do not silently subtract time or claim an uncontaminated productivity baseline.
5. Prepare a fresh protected native plan bound to the amended checker. A new administrator setup approval and interactive application approval will be required for that new plan. Reconcile the existing unused scheduled task before proposing removal; no deletion or automatic replay is authorized by this document.

The assistant has not edited the participant's implementation, changed the frozen checker, executed rejected code, or declared the manual trial verified.
