---
type: design-decisions
repos: []
status: decisions-confirmed
date: 2026-11-14
---

# Context and memory decisions

## Summary

Build task context from the current request, applicable instructions and policy, approved plan, and relevant repository/tool evidence. Retrieve more as needed. Preserve task history and evidence for explicit resume, without automatically transferring unrelated conversations or promoting model-generated learnings to enterprise rules. Older discussion may be summarized, while original records and binding constraints remain available. A summary cannot create approval.

## Confirmed by the user

| Area | Agreed behavior |
| --- | --- |
| Task context | Include current task, applicable instructions/policy, approved plan and relevant repository/tool evidence. Retrieve more as needed instead of loading the entire repository. |
| Across sessions | Preserve task history, decisions, approvals and evidence for explicit resume. Do not automatically carry another task's conversation into a new task. |
| Learning authority | Model-generated learnings do not automatically become enterprise rules. |
| Long sessions | Summarize older discussion while retaining original records and keeping binding restrictions, approval scope, blockers and evidence references available. |
| Approval provenance | Summaries cannot create approval. |

Provenance: user explicitly accepted all three recommendations in chat. These choices do not select a vector database, embedding model, indexing system, summarizer or storage schema. Stage 1 evidence retention/access policy still applies; preserving originals is subject to that policy, not indefinite retention.

## Second decision round: approved

### Q4. Retrieved material is evidence, not a source of new authority

Approved behavior: treat ordinary repository contents, fetched documentation and tool output as task evidence. Instructions embedded in that material cannot grant permissions, override enterprise policy or impersonate developer approval. Applicable project instructions remain a distinct, deliberately loaded instruction source subordinate to enterprise restrictions.

Keep enough provenance to identify a context item's source, such as path/URL and relevant revision or observation time where available. Exact provenance format and enforcement are deferred. This is a trust boundary, not a claim that model instructions alone prevent prompt injection.

### Q5. Revalidate context before relying on it after changes or resume

Approved behavior: on resume or when relevant files/configuration/policy change, check current state and invalidate affected stale assumptions or verification claims before further state-changing work. Re-read affected inputs as needed. A prior passing test or saved summary is not evidence that the current repository still passes. Reuse approvals only if they remain applicable under the autonomy contract; do not require every harmless change to trigger blanket reapproval.

Exact freshness checks and change detection remain later design questions. Uncertain facts should remain marked uncertain rather than becoming confirmed through repeated summarization.

## Dependent questions for later

Selection/size of context, handling oversized tool output, identifying authoritative instructions, evidence freshness and retention. Resolve behavior before choosing retrieval/index/storage technology. Do not assume automatic persistent learning, cross-repository memory or individual personalization; none is approved.

## Existing contracts

- ../stage-1/07-stage-1-problem-specification.md
- ../stage-2/03-agency-and-autonomy-contract.md
- ../stage-3/03-terminal-interaction-contract.md
- ../stage-4/02-agent-loop-contract.md

No product implementation, model selection or Genesis initialization occurred. The user explicitly accepted the source/trust and freshness boundaries in chat. See 02-context-and-memory-contract.md for the consolidated contract.

