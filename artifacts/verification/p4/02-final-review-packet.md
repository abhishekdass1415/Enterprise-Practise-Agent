# P4 development model qualification — human review packet

## Summary and decision

Review the local inference adapter and its actual **synthetic proposal** qualification on this development laptop. This is not a coding-quality benchmark or enterprise deployment acceptance. Owner setup authorization is `DECISION-c54615f2`; final P4 human review is a separate gate. Current executable gate results are recorded by Genesis after this packet is finalized.

## Exact selection

- Device: Windows development laptop, i7-11800H, 16,948,453,376 bytes RAM, RTX 3050 Ti Laptop GPU approximately 4 GB VRAM.
- Ollama portable **0.40.16**, official archive SHA256 `50fcf5ad54277f2fa5d173ebfc93bcb017adbc0c9ef2314daabc96ca9e6aa64e`; executable `4ccefcbfecc50fb6526471adabbc20869dd614e29e351120b15083cb174b0b8a`. Windows signature was reported valid. Archive is 1,618,244,995 bytes. Extraction is under ignored `.genesis/local/p4/ollama-v0.40.16`.
- **qwen3:4b**, GGUF Q4_K_M, 4.0B parameters, manifest digest `359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7`; installed model size 2,497,293,931 bytes. All installed blob checksums were independently checked. Template digest `2d54db2b9bb29ce7db54fea63a891f5859603813c555b1f88b5e0994652897f9`.
- Explicit protocol **`ollama-json-fixture-v1`**: Ollama JSON-schema-constrained output, parsed again by the application into exactly one `fixture-check` proposal. Native Ollama function/tool-call mode did not qualify and is not an automatic fallback. The pinned model/runtime were not substituted.
- Normal context 4096 tokens; explicitly selected 2048-token same-model variant also exercised. Sampling: temperature 0.7, top_p 0.8, top_k 20, min_p 0, seed 42, output bound 512 tokens; `think:false` plus Qwen's `/no_think` prompt switch. Configuration, protocol and source identities accompany receipts.
- Process-local settings: `OLLAMA_HOST=127.0.0.1:11434`, `OLLAMA_NO_CLOUD=1`, one parallel request, one loaded model, two-minute idle keep-alive, project-local model storage. No installer, startup registration, machine execution-policy change or global PATH change was used.

## Implementation to review

| Files | Behavior |
| --- | --- |
| `src/model.ts` | Strict explicit configuration; numeric loopback only; standard-library HTTP with no redirects/proxy routing; bounded context/response; exact runtime/model checks before and after generation; application-supplied current-approval fingerprint; sequential calls; cancellation/timeout; strict proposal parser; no real-tool execution or automatic model management |
| `test/model.test.ts` | Reject alternate endpoints, unknown configuration/action fields, multiple/truncated/malformed actions, wrong identity, concurrent requests, in-flight identity drift and approval revocation; synthetic HTTP cancellation and unavailable transport |
| `test/model.integration.test.ts` | Actual random-challenge proposal, sequential feedback/proposal, missing-model and version mismatch, revocation, timed cancellation, explicitly selected same-model context variant, preserved historical identity; source-bound local receipts |
| `package.json` | `test:model` and mandatory `verify:model`; absent configuration is a hard failure, not a skip |
| `artifacts/verification/p4/*.ps1`, `check-unavailable.mjs` | Reviewed operator setup/inspection/stop scripts; pinned portable archive, process identity, cloud/log/listener checks, manifest-wrapper and every-blob checksums, deliberate stopped-service negative test |
| `approved-configuration.json`, `runtime-artifact.json`, `model-artifact.json` | Visible actual selection/provenance; these records are not model-created permissions |

No application CLI/task/UI execution was silently enabled. The existing production readiness guard still blocks unintegrated real operation. P5 owns the qualified bounded repository-task integration and its strict real-tool argument/policy/approval checks.

## Evidence and observations

Initial successful actual-model receipt: `.genesis/local/p4/runs/a401ee3a-bd7c-4347-943e-4f176938d191.json`, observed `2026-11-16T17:04:57.278Z`. It records both sequential actions and the selected context variant. Subsequent current-source gates write fresh, uniquely named local receipts instead of overwriting this record or changing source files during verification.

Client cancellation in that actual run completed in **109 ms**. Runtime HTTP logs showed the corresponding `/api/chat` request ending with status 500 after approximately 97.73 ms, followed by a successful later request. This demonstrates request cancellation and continued service responsiveness; it does not claim kernel-level attestation of every internal GPU operation. No proposed action from a cancelled request is returned to the application.

The service was deliberately stopped with no loaded model and the adapter reported `Local model unavailable; setup input required`; it did not restart, download or substitute. The operator explicitly restarted the identical runtime. That negative-test receipt is `.genesis/local/p4/unavailable-runtime.json` (before protocol selection changed); the subsequent missing-model/version/revocation tests cover the selected protocol too.

Independent post-inference process/listener/log inspection confirmed the pinned process/executable, only `127.0.0.1:11434` listening, cloud-disabled confirmation, and zero established non-loopback connections at inspection. This is trusted-runtime configuration plus point-in-time observation, **not** continuous packet capture or a general inference-server network sandbox. Approved artifact downloads contacted official sources during setup; inference used local synthetic requests. P3's untrusted tool-process isolation remains separate.

The actual model used mixed GPU/system-memory execution; 26/37 layers were initially offloaded. The first native-mode attempt took approximately 95 seconds including cold loading; the initial successful structured lifecycle fixture took approximately 35 seconds. These are diagnostic observations, not pilot performance targets or team productivity claims.

Existing authority/context/task regression suite: **15 passed, zero failed/skipped**. Two adapter test groups passed; one actual-model test covers the lifecycle cases above. Final typecheck/model gate status must be read from current Genesis evidence, not inferred from this narrative.

## Failures retained and limits

- Native function/tool-call attempts exhausted 256 and 512 output-token budgets without a valid call, including a non-greedy/non-thinking attempt. They failed closed. The selected JSON protocol is explicit; no native-tool qualification is claimed.
- Early setup checks exposed a PowerShell array/version-output assumption and Ollama's additional original-manifest reference layer; these were corrected without replacing artifacts. The initial stop script briefly reported non-exit; direct inspection established the process/listener were absent before any restart. The stop script now waits for observed process disappearance.
- Schema validity is not semantic correctness. In the initial successful receipt, free-text `nextStep` contained a corrupted/invented identifier and references to a nonexistent configuration database. Those strings were never executed or treated as verified facts. This receipt qualifies the bounded proposal/protocol boundary only. P5 must validate typed real-tool arguments against the approved plan and repository and verify effects; the pilot must measure task correctness/human rework. No reliable general coding capability is claimed for this small model.
- No private repository, employee credential, external inference provider, autonomous tool execution or alternate model was used. Runtime-reported model identity and local process inspection trust the separately managed runtime and administrator; they are not attestation.
- The current approval callback is a boundary exercised by a qualification harness. Connecting it to application-owned policy/task records, model selection UI and explicit pause/resume remains P5 integration; the harness does not manufacture a human task approval.
- Model change testing selects a context variant of the same pinned model; it does not qualify another model or device. HTTP cancellation bounds one request, not repair-attempt count.

## Human review

Genesis requires: **“A separate human approves it only after checking the diff and proof.”** The owner reviews the files and current gate evidence above and explicitly approves or requests changes. Setup authorization is not final review. Do not activate P5 or mark P4 complete on the model's or implementing agent's authority.

Primary sources: [Ollama structured output](https://docs.ollama.com/capabilities/structured-outputs), [local-only/cloud settings](https://docs.ollama.com/faq), [chat API](https://docs.ollama.com/api/chat), [Qwen model guidance](https://huggingface.co/Qwen/Qwen3-4B), [official pinned release](https://github.com/ollama/ollama/releases/tag/v0.40.16).
