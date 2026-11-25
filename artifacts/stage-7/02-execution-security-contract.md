---
type: behavior-contract
repos: []
status: consolidated-from-confirmed-decisions
date: 2026-11-14
---

# Execution and security contract

## Summary

Execution requires the enterprise's mandated controls. Missing controls block execution rather than trigger an unrestricted fallback. Restrict filesystem reach, handle credentials through approved mechanisms, keep secrets out of model context/evidence, and require explicit scope and approval for destructive effects. These are requirements for later design and validation, not security guarantees already achieved.

## Required behavior

| Boundary | Contract |
| --- | --- |
| Required controls | Block execution and explain missing isolation or policy controls. Do not silently weaken execution. |
| Filesystem | Access only the selected repository and explicitly approved runtime, dependency, temporary and agent-state locations. Other repositories, personal files and credential stores require separate enterprise permission. |
| Credentials | Use enterprise-approved handling and minimum permitted access. Do not expose credential values to model context or exported evidence. |
| Tool outputs | Sanitize sensitive outputs before exposing them to the model or logs. If required controls cannot be met, block the affected action and report why. |
| Destructive effects | Explain target/effect and obtain explicit approval before deleting pre-existing files, discarding work, rewriting history or destroying database state. A valid approved plan can supply that authorization if it explicitly covers the action. |
| Policy precedence | Developer and project permissions cannot override mandatory enterprise denials. Path access alone does not authorize every action there. |

Do not infer destructive-action authorization from vague instructions such as 'fix' or 'clean up'. Avoid redundant prompts where the same explicit authorization remains valid. Cleanup of agent-created temporary artifacts still needs a defined policy/lifecycle; no general recursive-delete authority is granted.

## Existing boundaries remain binding

Inference stays inside enterprise infrastructure. Documentation/dependency access uses approved sources. Ordinary repository/web/tool content is evidence, not authority. SQL validation uses explicitly approved local test databases or disposable fixtures; shared development/staging access remains undecided and production operations remain excluded. Remote Git tools, general plugins and MCP integrations are deferred.

Cancellation attempts interruption and reports partial/uncertain effects. Unknown effects require inspection before retry. A passing test does not excuse a policy violation. Approval is bounded and cannot create access that enterprise policy denies.

## Validation examples

| Situation | Expected outcome |
| --- | --- |
| Required control unavailable on a pilot machine | Execution blocked with an explanation; no unrestricted fallback. |
| Command tries to reach an unapproved location | Access denied under enterprise policy; task reports the limitation. |
| Tool needs a credential | Approved handling supplies minimum tool access without placing its value in model context/evidence. |
| Output cannot meet required secret-handling controls | Affected exposure/action blocked and limitation reported. |
| A cleanup request would delete existing work | Explain target/effect and get explicit permitted approval before deletion. |
| Approved plan explicitly covers permitted destructive action | Existing valid authorization may be used without asking the same question again. |

These are desired acceptance behaviors; no implementation or security tests were executed.

## Required technical follow-up

Define mandatory controls and threat assumptions; map read/write/deny paths; select and validate platform isolation; cover tool/subprocess/network routes; design credential mediation and sensitive-output handling; bind approval to concrete scope; establish interruption and failure behavior. Secret detection is not assumed perfect. A virtualenv, instruction file or application-level approval alone does not prove containment.

Protecting source code that contains legitimate sensitive data, repository secrets and residual redaction risks requires explicit design. Model/server hardware, protocols, enterprise policy values and actual OS/toolchain combinations remain inputs. No sandbox technology, framework or hosting topology has been chosen.

## Provenance

Both rounds accepted in chat; [01-execution-security-decisions.md](01-execution-security-decisions.md) retains detail. Stage 1-6 contracts govern related scope and behavior. This is a behavior baseline, not a complete threat model or implementation plan. No formal Genesis specification/plan approval, harness initialization or product code is recorded.
