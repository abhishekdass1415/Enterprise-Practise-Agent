# Completed untimed workflow and runtime preflight correction

Human VS Code save/check evidence after-save-4e7b24bc-8d2e-4485-893f-6b351e0628ec confirms sourceChanged=true, no added/unrelated files, ten passes, cacheBefore=false, cacheAfter=false and checker preserving workspace bytes. The untimed full edit-save-check sequence is validated on the observed workflow. It neither attributes the original cache nor qualifies either failed timed trial.

A subsequent mandatory environment-inventory preflight correctly blocked. Investigation found 367 added .cpython-312.pyc files written at08:44:41–08:44:46UTC by the assistant's earlier diagnostic positive control that deliberately omitted -B. No expected file was changed or missing. This was an assistant diagnostic mistake, separate from the earlier trial181 cache created around08:33UTC.

Correction: verified every added file was an unlinked regular cache in the diagnostic time window, validated all source/destination absolute paths inside the workspace, saved a complete intent with original paths/hashes, and moved only those additions into `.genesis/local/p7/runtime-cache-quarantine-eeff940b-2591-4b14-86f1-fd9ebf732ad6/files`. Verified each retained hash and the entire frozen runtime inventory afterwards: 7,585 pinned files unchanged, 367 cache files preserved, zero deleted. Existing measurement protocol, registration, trials, edits and cache evidence were not changed.

The original diagnostic script was retained as original-diagnostic.mjs in that quarantine, and its old entry point now refuses execution. Future bytecode-enabled controls require a separate runtime or redirected cache tree; they must not use the shared frozen runtime unprotected. This correction is recorded rather than silently repinning the environment.

No new timer or native/model execution started. Subject to the current evaluator confirming only missing-manual/agent blockers, the next action is another explicit operator-started exposed repeat using packet35 and the same frozen rules, retaining all earlier attempts. It remains familiar-task descriptive evidence; no causal productivity, enterprise/fleet or production claim.
