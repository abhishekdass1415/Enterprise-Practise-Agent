# Security owner, policy and development baseline

## Authority

The user explicitly designated themselves enterprise security and pilot Windows baseline approval owner on 16 November 2026. They can decide the mandatory policy and reviewed provisioning for this project. This role designation grants no new filesystem/network capability and does not qualify unfinished controls.

## Previously confirmed mandatory requirements

These are carried forward from the user's existing decisions, not new approval requests:

- Inference remains on enterprise-controlled developer devices, using an explicitly approved model/version. No silent substitutions, downloads or external inference.
- Enterprise denials bind the application and tools. Project preferences and employee instructions cannot override them. Missing mandatory controls block affected execution.
- A human approves a bounded plan revision before execution; material expansion or policy-required actions need explicit approval. The model cannot approve itself.
- Preserve existing work. Destructive actions require authorization naming target/effect. No automatic reset, stash, discard, push, PR, merge, deployment or production operation.
- Constrain repository tools to the selected workspace and approved runtime/dependency/temp locations. Protect application policy, approval, state, evidence and credentials from tool processes.
- Tool networking is denied by default; approved documentation/dependency access requires separate mediation. A coordinator's local inference connection does not grant tools general localhost access.
- Use approved credential handling and sanitize before model/UI/export exposure. Do not include passwords in model context, configuration or exported evidence.
- One workspace writer; sequential actions; durable intent before action and attributable observation afterward. Uncertain outcomes hold ownership and require inspection before replay or resume.
- Cancellation stops new actions, attempts interruption and preserves work/evidence. No fixed repair-attempt count; pause on lack of progress or missing prerequisites.

The current source and fixture evidence do not demonstrate all of these requirements in a production application. Remaining mechanisms are listed in the P3 completion register.

## Concrete baseline proposal for owner review

Use the observed laptop as the **initial development-qualification baseline only**: Windows x64, edition `CoreSingleLanguage`, display version `26H2`, build `26300.9711`; Node `22.23.3`; a separate enabled, non-administrator local AgentUser with an initialized profile; existing PowerShell and Git; inspected MXC v1.0.1 pinned artifacts plus the reviewed local JobHost source/build. Keep execution policy unchanged. Require an existing signed-in worker session for the tested interactive-token fixture path.

The security owner explicitly accepted this development baseline in chat on 16 November 2026. It identifies the development target against which checks are run. It does not establish support for other Windows 11 editions/builds, fleet-wide qualification, approved product distribution, an unattended production dispatcher, or a passing P3 gate.

## Outstanding approval/evidence boundaries

No approved remote endpoint/resolver is currently available. Local DNS/loopback tests cannot establish remote-egress or service-mediated denial. Selecting actual remote targets remains an owner decision before those tests.

The production protected installation and cross-account dispatcher/reconciliation mechanism still need implementation and a reviewable provisioning proposal. Existing fixed-task fixture approvals do not approve a persistent service, machine-policy change or broad account rights.

Final independent human review follows the current mandatory proof and diff. Security-owner designation is not that review; the implementing agent cannot supply it.
