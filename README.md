# Enterprise Practise Agent

Development qualification build for a Windows enterprise coding agent. P0–P6 have been reviewed; P7 bounded functional/security qualification, packaging and evidence review are in progress. Comparative productivity remains deferred and unqualified.

The current product entrypoint supports a harmless conversational fixture plus version and diagnostic commands. General repository coding execution is blocked. P5/P6 demonstrated separately approved, fixed native/model tasks; those disposable runners and their approvals are not bundled as a general executor.

## Development

The accepted development runtime is Windows x64 with Node 22.23.3 and npm 12.0.2. Inference is a separately managed enterprise-local service. This package does not install or download models, execution helpers or runtimes.

```powershell
npm.cmd run build
node tools/package/launch.mjs --version
node tools/package/launch.mjs --doctor
```

`--doctor` reports this build's limits. It does not certify enterprise policy, inference availability or native isolation.

## Offline development package

```powershell
npm.cmd run build:package
npm.cmd run verify:package
```

Packaging uses already installed production dependencies, an explicit file whitelist and offline npm with install scripts disabled. No publish, global install or model setup occurs. Output and verification receipts stay under `.genesis/local/p7`. See [Windows development setup](docs/deployment/windows-development.md).

## Evidence policy and limits

The owner selected a development policy of local evidence, no telemetry or central upload, and preservation until explicit reviewed removal. App uninstall must preserve task state, evidence, separately managed models/helpers and employee repositories. Enterprise retention/access approval and real-data secret handling are separate qualification items.

The owner approved a bounded development qualification milestone after interrupted and AI-assisted manual attempts. Those records remain preserved and cannot supply an unassisted baseline. The separate development-qualification path requires a fresh protected plan, standard AgentUser execution, exact approved local model and actual application approval; current native proof and final review remain pending. See [Windows development setup](docs/deployment/windows-development.md) and [deferred productivity evaluation](docs/deployment/deferred-productivity.md). No productivity benefit, enterprise/fleet or production readiness is claimed.
