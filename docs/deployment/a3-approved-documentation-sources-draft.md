# A3 approved documentation sources draft

- **Task ID** `A3-DOCUMENTATION-SOURCES`
- **Status** Draft for owner review
- **Risk** High
- **Dependencies** `A3-POLICY-DIAGNOSTICS` and `A3-EVIDENCE-LIFECYCLE`
- **Requirements** FR-06, FR-07, FR-09, NFR-02, NFR-03, and NFR-04
- **Acceptance criteria addressed** AC-05 and AC-07 for public documentation on the supported Windows setup

## Outcome

An operator can select an organization-approved public documentation source from the installed Windows CLI, inspect a bounded excerpt and its provenance, and explicitly include it in an alpha planning revision. The application checks effective policy before fetching and before submitting the excerpt to the approved local model. Policy and source changes invalidate affected planning context and require fresh review.

## Scope

- Add an optional source list to protected organization policy. Each entry has a stable identifier and one exact public HTTPS URL. Project and developer preferences may disable sources or documentation access. Existing policies without sources leave retrieval disabled.
- Reuse the installed terminal, setup diagnostics, context provenance, and evidence mechanisms. The operator selects a configured source by ID. The model and retrieved content cannot add sources, request fetches, or grant authority.
- Use bounded, read-only text retrieval by the application with standard TLS validation. Reject redirects and non-public destinations. Verify the address used by the connection against the approved public destination, including after DNS resolution. Send only the configured request, with no repository or task content, credentials, cookies, or operator-supplied query parameters.
- Support bounded plain text and Markdown for this slice. Show the source ID, approved URL, retrieval time, and content fingerprint. Sanitize excerpts before display and before model submission. Retain provenance and the exclusion reason when policy or sanitization blocks an excerpt.
- Keep native workers outside the documentation retrieval path. Private or authenticated sources, web search and crawling, arbitrary URL inputs, and general worker network access require separate scope.

## Acceptance checks

| Scenario | Pass condition |
|---|---|
| Approved retrieval | The installed operator command fetches one selected public source and displays a bounded sanitized excerpt and its provenance. The planning model receives the excerpt only after the operator includes it. |
| Denial and preference precedence | Missing or malformed policy, an unapproved source ID, and a disabled source each block the request before connection. Project and developer preferences can remove access. Preference or repository content cannot add a new address. |
| Network and response bounds | Controlled fixtures exercise redirects, unavailable responses, invalid TLS, non-public destinations, changed DNS answers, unsupported media, oversized responses, and timeouts. Each produces a clear failure and contributes no partial planning context. |
| Request privacy and untrusted text | Captured requests contain no task or repository canaries, credentials, or cookies. Returned secret canaries are absent from terminal output, model context, and exports in the tested cases. Instructions embedded in retrieved text confer no policy, approval, or dispatch authority. |
| Provenance and freshness | Source ID, URL, retrieval time, and content fingerprint remain associated with the selected context. Removing or changing a source, changing its content on refresh, or changing applicable policy invalidates the affected planning revision before use or approval. Older task state remains readable. |
| Installed Windows proof | From the verified offline-installed package, use a separately reviewed public documentation URL to demonstrate selected retrieval and an actionable denial. Retain sanitized observations tied to the package hash, and verify that the existing install and app-only uninstall behavior remains intact. |

## Proposed Genesis gates

| Gate | Evidence |
|---|---|
| `typecheck` | `npm.cmd run typecheck` |
| `documentation-sources` | Proposed `npm.cmd run test:a3-documentation-sources` for precedence, network bounds, privacy, provenance, and stale-context checks using controlled fixtures. |
| `package` | `npm.cmd run verify:package` with coverage for the installed documentation path. |
| `windows-documentation` | Proposed `npm.cmd run verify:a3-windows-documentation` to verify the retained observations against the installed archive. |
| `independent-review` | Owner review of current source, gate results, the approved public source, and the live Windows evidence. |

**Proposed implementation scope** Protected policy and diagnostics, alpha CLI and context integration, a bounded documentation retrieval module, relevant tests and package verification, and Windows development documentation.
