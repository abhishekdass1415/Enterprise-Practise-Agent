# A3 evidence access, export, and retention draft

- **Task ID** `A3-EVIDENCE-LIFECYCLE`
- **Status** Draft for owner review
- **Risk** High
- **Dependency** `A3-POLICY-DIAGNOSTICS`
- **Requirements** FR-06, FR-07, FR-09, NFR-02, NFR-03, and NFR-04
- **Acceptance criteria addressed** AC-07 and AC-09 for public or synthetic local Windows evidence

## Outcome

An authorized operator can inspect a selected task, produce a sanitized local export, and see the retention decision for its evidence from the installed Windows CLI. The application applies protected organization policy before reading task evidence or writing an export. Project and developer preferences may further restrict access. Inspection, export, and retention assessment preserve original records and carry forward any uncertainty about execution or recovery.

## Scope

- Use the installed fixture inspection and export commands and the alpha inspection flow as starting points. Reuse current SQLite stores, artifact verification, and sanitization. Add an alpha export entry point with the same policy and destination checks.
- Limit access to an explicitly selected task in approved application-owned state. Require separate policy permission for inspection and export. Validate approved roots and protect against path aliases and linked source or destination entries.
- Export an allowlisted record with task, revision, approval provenance, observed result, and integrity or recovery status. Place it in a fresh destination under a policy-approved local root. Leave raw model context, credentials, and unapproved attachments out of the export.
- Apply the current retention baseline of local preservation until explicit reviewed removal. Report the applicable policy, any retention deadline, and the reason to preserve or review a record. Uncertain execution, missing provenance, or a hold requires preservation. This slice covers retention assessment and review eligibility. Deletion and purge workflows require separate review.
- Keep the qualification to public and synthetic evidence on the supported Windows setup. Central collection, private repository data, and organization-wide retention rollout require later qualification.

## Acceptance checks

| Scenario | Pass condition |
|---|---|
| Authorized access | An allowed operator can inspect the selected fixture and alpha task through the installed launcher. Missing or invalid mandatory policy, a policy denial, a disallowed root, or an unknown task prevents the affected operation. Local preferences cannot expand policy access. Denied requests expose no record contents. |
| Safe destination and write behavior | Export succeeds in a fresh directory under an approved local root. Existing targets, paths inside the source state or repository, and linked or redirected destinations are rejected. Concurrent attempts at the same destination produce at most one completed export. Interrupted writes leave no partial export that appears complete, and original state remains intact. |
| Sanitization | Synthetic secret canaries in task data, model context, diffs, and error details are absent from exported bytes and terminal or JSON error output. If a field cannot be safely included, the app omits it or blocks the export according to policy. |
| Provenance and uncertain data | A checked export preserves task and revision identity, approval provenance, and observed verification state. Missing or altered artifacts and interrupted attempts remain visibly incomplete or unverified. Exported records cannot confer execution or resume authority. Existing supported state remains readable. |
| Retention assessment | With a controlled clock, test default preservation, a configured deadline before and after the cutoff, and preservation under a hold or uncertain state. Display the effective policy and reason. Assessment and uninstall preserve records and artifacts. |
| Installed Windows proof | From the offline installed package, demonstrate allowed inspection and export, denied access, and retention assessment using disposable public or synthetic state. Exercise policy enforcement with the standard worker identity. Compare database and artifact hashes before and after, and retain sanitized observations for independent review. |

## Proposed Genesis gates

| Gate | Evidence |
|---|---|
| `typecheck` | `npm.cmd run typecheck` |
| `evidence-lifecycle` | Proposed `npm.cmd run test:a3-evidence-lifecycle` for policy enforcement, sanitization, integrity, retention boundaries, and write recovery. |
| `package` | `npm.cmd run verify:package` with installed inspection, export, retention assessment, and uninstall coverage. |
| `windows-evidence` | Proposed `npm.cmd run verify:a3-windows-evidence` to verify retained observations tied to the installed package and Windows setup. |
| `independent-review` | Owner review of the implementation, current gate results, observed Windows behavior, and scope limits. |

**Proposed implementation scope** `src/a3-policy.ts`, `src/evidence.ts`, `src/store.ts`, `src/alpha-store.ts`, `src/cli.tsx`, relevant tests and package verification tools, `package.json`, and Windows development documentation.
