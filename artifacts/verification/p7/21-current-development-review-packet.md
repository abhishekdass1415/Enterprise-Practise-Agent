# P7 current development review packet

## Summary

The selected Windows26300.9974 backend requalification is verified. The standard AgentUser outside controls reached the controlled WSL receiver over IPv4/IPv6 HTTP, direct synthetic DNS, Windows UDP/TCP DNS and BITS. Contained probes produced no matching receiver arrivals; contained BITS job creation was denied. Tool and exit/crash/cancel/timeout/coordinator-loss checks passed. The worker, receiver and foreground hold stopped, and the exact new scheduled task was removed. Independent read-only validation passed. Earlier failed runs remain preserved and were not replayed.

P7 is **not complete**. This packet requests review of the observed development results and limitations; it does not request approval to waive the measured real-team pilot, qualify general repository execution or declare enterprise/fleet readiness. There are also package-specific interactive checks and security acceptance items described below. No final human approval has been recorded for this packet.

## Verified evidence

| Check | Observed result |
| --- | --- |
| Selected target | Windows11 x64 CoreSingleLanguage26H2 build26300.9974, explicitly selected by the security owner; original baselines retained |
| New native bundle | `C:\ProgramData\EnterpriseAgentP7Check-a4724f5c3b27475f8ff9e559990f2841` |
| Setup/application approvals | Administrator setup and separate human-terminal approval bind the plan, manifest and exact live WSL target |
| Network controls | Outside and after-control arrivals required; zero matching contained arrivals; outside BITS transferred and contained BITS jobId is null |
| Eight suite events | tools0, guest-network0, network0, native-exit0, native-crash134, native-cancel SIGKILL, native-timeout124, native-coordinator-crash134 |
| Termination/removal | workerStopped, guestStopped, holdStopped and taskRemoved all true; failure null |
| Independent verifier | `node artifacts/verification/p7/verify-live-os-requalification-v2.mjs` passed after the operator run |
| Type checking | `npm.cmd run typecheck` passed |
| Offline packaging/lifecycle | `npm.cmd run verify:package` passed all four tests on the current laptop; app-only uninstall preserved sibling evidence |
| Pilot/security regression | Four tests passed within `npm.cmd run verify:pilot` |
| Actual measured-pilot gate | Overall `verify:pilot` command exited1 with `p7-pilot-blocked`; detailed reasons below |

DNS outside controls intentionally receive synthetic negative answers. Their independent arrival records establish reachability; NXDOMAIN/ENOTFOUND outside is not treated as a containment denial. Contained Windows DNS reported access denied, direct DNS timed out, HTTP failed and no corresponding guest arrivals were observed. Missing logs would block qualification rather than count as zero traffic.

Native final record: `authority/final.json`, SHA256 `33c45c58aa6c1693fba1b811ba9c76db962596b0c24b02dfc581ed7186938042`.

Guest observer: `authority/guest-observer.json`, SHA256 `ec68c38e7cc4b3c8ba2d225e5dd260f5b439e2276647af4ad55d6f238a0de176`.

Append-only review capture: `.genesis/local/p7/completed-os-qualification-a4724f5c3b27475f8ff9e559990f2841/`. Its52 inventoried files preserve approvals, manifest, selected target, reports, control records, staged source and coordinator source copies alongside the independent proof. Native helper/runtime hashes remain bound by the original manifest. Originals are unchanged.

The fresh package remains SHA256 `abde4973f700eaf63c0f3b1fa24d33a2f6d8ccc92f1d1f432d40b77a8dc49ccc`. Receipts `.genesis/local/p7-package.json` and `.genesis/local/p7-package-verification.json` identify the exact archive and disposable offline install run. Automated lifecycle tests cover read-only inspection, sanitized export, preservation of uncertainty/source records, tampered/linked evidence rejection, future-schema refusal, fresh resume revision requirements, package install/diagnose/default denial and application-only uninstall. Literal synthetic canaries do not establish comprehensive real-secret detection or enterprise DLP.

## Earlier coding qualification and measurement limits

The read-only pilot verifier again validated the preserved public DatasetService qualification: bundle94d03c4b87f344408d8bfb95a2c0a2cb, five actions, one model edit and13 passing component checks. This is historical selected-file proof from its own recorded environment, not a new coding-model run on9974. No model was started or substituted for this backend requalification. Handoff15 and its preserved capture retain that proof and the terminal-display limitation.

The measured-pilot gate reports these real blockers:

- No verified measured agent trial: the existing agent record is explicitly development qualification.
- Manual rework is unknown; raw timing includes multiple days of interruption and checker repairs.
- Qualification/interrupted records are not an eligible comparison.
- Solo development records do not meet the real-team pilot requirement.

The manual record remains functionally verified with rework null and measurementEligible=false. Agent qualification remains functionally verified with owner-declared0seconds rework and measurementEligible=false. Their raw elapsed durations are retained but must not be compared as a productivity improvement. No baseline, participant, rework value or numerical gain has been fabricated.

## Remaining review and acceptance work

1. Human review of the current native proof, package/evidence results, earlier coding proof and recorded failures. Review this packet as a bounded development milestone; it cannot supply missing test evidence or approve P7 by itself.
2. Package-specific interactive start, approval, cancellation and explicit-resume walkthrough with retained evidence. Backend and automated tests are established, but an actual installed-terminal walkthrough has not been recorded. General packaged repository continuation remains blocked.
3. Security-owner acceptance of the development limitations and evidence-access/retention boundaries. The selected policy is local-only evidence, no telemetry/uploads and preservation until explicitly reviewed removal. Real private-data sanitization, enterprise retention/access configuration, exhaustive service-broker coverage and fleet support are unqualified. The deployment guide still names the original9711 development baseline;9974 has been selected and requalified here, but final reviewed baseline acceptance and documentation promotion have not been recorded.
4. A prospective measured pilot with nominated participants and representative tasks, agreed acceptance checks, clean manual baselines, eligible agent runs, correctness, actual elapsed/active-time interpretation and human-rework records. Retain unsuccessful attempts. The original real-team requirement remains binding while participants are unavailable; another solo task alone cannot close it.

## VPN comparison and preservation

The ordinary owner BITS diagnostic passed after the owner disconnected Proton VPN without changing internal settings. Before that, the controlled HTTP connection returned EACCES before BITS creation. The comparison identifies a VPN-connected-state association, not the specific blocking setting. Read-only inspection found a direct WSL route and separately scoped Codex account rules; no firewall, DNS, proxy or service setting was changed. This qualification was performed with Proton disconnected and makes no compatibility claim for its connected state.

Do not rerun the consumed native task, overwrite approvals, erase failure records, promote the development build as a general enterprise agent or mark the P7 pilot/review gates passed from this packet.
