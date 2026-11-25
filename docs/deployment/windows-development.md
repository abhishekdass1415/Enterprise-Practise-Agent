# Windows development package

## Supported test target

Windows x64 and Node 22.23.3 are required by the launcher. On 22 November 2026, the security owner accepted Windows 11 x64 CoreSingleLanguage 26H2 build 26300.9974 as the development baseline for the named tested scenarios, using the standard AgentUser worker and pinned execution helpers. Earlier 26300.9711 and 26300.9818 baselines and their evidence remain historical. This acceptance does not establish fleet support, production approval or compatibility with future Windows updates. Node, local inference, native helpers and enterprise controls remain separately managed and reviewed.

The 26300.9974 backend checks covered controlled WSL HTTP/DNS/BITS positive controls, contained network denial and process lifetime/interruption handling. They ran with Proton VPN disconnected; compatibility with its connected state is unqualified. The earlier public-file coding qualification remains evidence from its own recorded environment and was not replayed on this OS.

## Package and verify

Build using `npm.cmd run build:package`. The receipt `.genesis/local/p7-package.json` names the tarball and SHA256. The package includes compiled application code, public setup documentation and the production dependency graph. Private agent state, credentials, source repositories, disposable native-runner bundles, models and native isolation helpers are excluded.

`npm.cmd run verify:package` installs the exact tarball into a new disposable local prefix with offline npm and lifecycle scripts disabled. It checks version/diagnostic launch, default execution denial, blocked development-only native demos, package contents, fixture inspection/export and app-only uninstall with sibling evidence preserved. These checks do not provision an AgentUser task or qualify general repository execution, interactive terminal behavior, enterprise ACLs or real-data secret handling.

For a reviewed manual local installation, choose an empty destination under your control, verify the archive SHA256, and use local-prefix npm with `--offline --ignore-scripts --no-audit --no-fund`. Do not install globally or run scripts to repair missing native dependencies. Missing requirements block setup; no fallback download is authorized.

The installed `enterprise-agent --version` and `enterprise-agent --doctor` commands do not invoke inference or native tools. The fixture command needs an interactive terminal inside a Git repository and a new explicitly selected state directory. It runs only synthetic checks; approvals in that fixture cannot authorize native repository changes.

A separate operator walkthrough of the previously recorded package verified installed synthetic startup/approval, plan revision/cancellation, explicit resume with fresh approval and inspection/export while preserving source records. This is bounded fixture evidence; it does not qualify general repository execution or replace package verification for a changed build. In the terminal, `resume` creates a new plan revision for review, `approve` starts its synthetic check, and the commands prompt stays available until `quit`. Premature or duplicate approval is rejected. Whole-screen redraws, wrapped paths and generic rejection messages remain recorded readability limits.

## State and removal

Keep application files separate from state/evidence and repositories. The security owner accepted the public/synthetic development evidence policy: local records only, no telemetry or central uploads, and preservation until explicitly reviewed removal. The public synthetic fixture supports `--inspect-fixture --state-dir PATH --task ID` and `--export-fixture --state-dir PATH --task ID --output-dir NEW_DIRECTORY`. Inspection/export opens an existing current-schema database readonly, preserves original evidence and uncertainty, refuses linked/tampered records, and grants no execution authority. Export requires a new directory outside source state. Do not use private enterprise data; real-data sanitization/DLP and enterprise-wide retention/access acceptance remain unqualified. The development acceptance does not grant exports permission to execute or resume work.

`--resume-fixture --state-dir PATH --task ID` requires an interactive terminal in the original repository/branch. Inspect current facts, explicitly enter `resume`, then review and approve the new plan revision. Prior approval and exported records do not authorize continuation. Unknown effects require reconciliation; no automatic replay or rollback.

The development-only public DatasetService task uses `--public-task --bundle C:\ProgramData\EnterpriseAgentP7-NONCE`. Only a separately staged, administrator-provisioned, hash-bound plan is accepted. It permits one selected public source file, fixed checks, a reviewed local model configuration and the standard AgentUser worker. This is not a general repository executor or a general-purpose resume path. Consumed/interrupted bundles require inspection and a fresh reviewed plan.

Uninstall only the reviewed application prefix. Preserve state/evidence, all uncertain action records, repositories and separately managed runtimes/models/helpers. Never delete or reset old trial bundles to make them reusable. A package uninstall is not authority to remove scheduled tasks, clear workspace ownership or change enterprise policy.

## Bounded development qualification

On 25 November 2026, the owner approved a bounded functional/security milestone in packet40. It requires current source-bound controlled public-component agent proof, reviewed package/evidence lifecycle and named Windows policy/recovery proof, retained failures and actual final human review. Qualification implementation and preparation do not themselves establish completion.

The dedicated development protocol and verifier label results as functional-security qualification, with productivityQualified=false. They cannot produce a measured manual baseline. Fresh protected provisioning and actual interactive application approval remain necessary before the selected native work. Use only the approved separately managed local inference configuration; if it is unavailable, obtain setup direction without automatic download or substitution. Stale/consumed/uncertain bundles are never replayed.

All historical records remain intact: the earlier interrupted extension trial and qualification-only agent run, the interrupted statistics trial, the cache-blocked repeat, and the AI-assisted unverified repeat. Passing component checks demonstrate correctness only for those cases. Raw timing/rework and assistance disclosures are not repaired or relabelled. No unassisted comparative baseline is available.

The [deferred productivity evaluation](deferred-productivity.md) requires a separately agreed prospective protocol and eligible actual measurements before any productivity claim. Real-team, fleet, general repository execution, full application, private-data/DLP and production readiness remain unqualified. Final development acceptance cannot grant broader execution permission or satisfy the deferred evaluation.
