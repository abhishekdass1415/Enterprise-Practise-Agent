# Protected fixture code write-access trial

P3 remains active. The previous credential-boundary result in `12-agentuser-verified-result.md` remains valid for its recorded source/configuration; it does not qualify these new checks.

The bundle is `C:\ProgramData\EnterpriseAgentP3-41e5f207fc7f43dc80e83f7a10bf8623`. The user executed its fixed launcher in the actual AgentUser session and reported `local-trial-pass`, native exit 0, with both code-write denial checks true and no stderr. Normal-owner verification at `2026-11-16T07:47:37.0987280Z` returned `owner-verified-local-trial-pass`; all eleven checks passed. Its protected record is `authority\owner-verification.json`. This trial is complete; do not replay it or either earlier completed bundle.

The launcher now tests that the uncontained AgentUser process cannot open the staged launcher, payload, native helper or manifest with `r+` write access. The contained payload independently checks the same four paths. The probe does not truncate or write to those files. Unexpected permission errors count as failure, not denial. Existing hashes and normal-owner verification still check that the staged code and manifest are unchanged. Owner verification requires both new denial results as well as the earlier credential-boundary checks.

Node syntax checks and TypeScript typechecking passed on 16 November 2026. Native success is supported separately by the actual worker result and protected owner verification. Preparation archived the earlier receipt and preserved its completed bundle. Normal-owner verification confirmed the exact synthetic registry value was unchanged, removed it and confirmed removal. No cleanup remains for this trial.

This fixture tests the protected staging arrangement, not a production installer, identity broker or actual application integration. Secure password-free launch/supervision, identity-specific lifecycle tests, unavailable remote/DNS fixtures, enterprise baseline/policy and independent human review still block full P3 completion. Existing real-tool fail-closed behavior remains in place.
