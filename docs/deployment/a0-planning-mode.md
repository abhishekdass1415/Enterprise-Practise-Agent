# A0 planning mode — implementation in progress

The source CLI accepts:

```powershell
node dist/cli.js --alpha-plan --repository 'C:\approved-public-repository' --state-dir 'C:\approved-agent-state' --model-config 'C:\approved-alpha-model.json'
```

The model configuration must explicitly use protocol `ollama-json-alpha-plan-v1`, with the approved endpoint, model, digest, runtimeVersion, contextTokens and approvalReference. No configuration or runtime substitution is automatic. Do not change a qualification configuration in place; use a separately reviewed alpha configuration.

Enter a task with acceptance checks, then comma-separated tracked paths. Contents of selected public/nonconfidential files are supplied to the configured local model. Review the QRSPI plan. `changes YOUR REQUEST` generates a new revision, `approve` records approval only when questions are answered and context remains current, and `cancel` preserves records. A0 cannot execute the plan. State belongs outside the repository.

Current automated proof covers repository preservation, bounded context, plan shape/path restrictions and stale/unanswered approval rejection. Installed-package integration, mocked planning transport/UI cancellation/restart tests and actual approved-model terminal observations remain required before A0 completion. This mode is not yet qualified for private repositories or enterprise deployment.
