# Native failure diagnosed and output-budget fix prepared

The owner output from bundle86e0df10c07243158c92c540acd27147 showed the approved local runtime successfully inspected at PID34560 and the standard native worker running initial verify/read. Model JSON was rejected with done_reason length (tokenLimit=true), after the512-token response allowance was exhausted. It did not become an edit. This is a model-response truncation failure, not a Python test or isolation failure.

Read-only records confirm two actions (verify/read), unverified outcome, cleanup=true, stopped worker, zero remaining owners and target byte-identical to baseline. The task was consumed; it is not replayed. Failure evidence85783866-c50c-4630-ab4e-ed2b033f6147 has SHA2563306eae7a0f68941de432f10e2075bdadaea48398301a2b8a3a10a87d6583eac.

The complete failure capture is `.genesis/local/p7/development-qualification-v1/failed-86e0df10c07243158c92c540acd27147`, with60 record/workspace files and134 coordinator sources. The original model.ts was reconstructed only after matching its approved hash; original compiled model.js was recovered from the hash-verified prior package and matched the manifest. All original bundle files remain untouched. Machine-readable43-development-output-limit-failure.json binds the capture and is required by the current qualification verifier; this failed native attempt cannot be omitted from the final report.

Targeted fix: bounded-replacement protocol replies permit up to2048 output tokens instead of512. Other protocols retain512. Same approved model/digest/runtime, context4096, source/tool limits, policy and parser stay unchanged. A response marked length remains rejected even if it contains JSON. Regression now checks the outgoing replacement budget and rejects a length-terminated response.

15 development regressions plus6 transport/language/UI regressions passed. Refreshed package verification passed all4 checks. New package SHA256286f041c64ade1f3e6ded835fd8fe586a0364fc80d234bcfb47b36d0af1cf4e7, archive `.genesis/local/p7/package-420cbf51-9864-4ed0-901c-b9d9f559a77f/enterprise-practise-agent-0.1.0.tgz`.

Fresh staged bundlea2d339d2786546648be0ccd9c100549d binds the actual new source and makes the2048 response budget visible in its review. Setup preview passed with startsWork=false. Its active pointer was selected only after preserving the old pointer; no approval was copied, no task registered/started and no real model proposal requested. Manifest SHA25695c91acacd62ccc138fc6208361cce45dcf8176572de244d6ab227306483421d; review SHA2565cd3eb0d8c0677740a57cee34e2c03ec58c35b6b71d9a355ea388b908dbfa1ef.

Fresh runtime inspection still reports PID34560, approved0.40.16/qwen3:4b digest359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7, loopback127.0.0.1:11434, cloud disabled. No runtime restart or model substitution is needed. Native proof, current final gates and actual final human review remain pending. Productivity remains unqualified.
