# Windows fixture collision: diagnosis and proposed correction

## Diagnosis

Check 4 accepted the participant's source but marked all six uppercase/mixed-case cases false. Read-only inspection with `inspect-case-fixtures.py` establishes that each format reuses one case-insensitive Windows filename: `public-case.csv`, `public-case.CSV` and `public-case.CsV` all resolve to the lowercase name created first. The same occurs for XLSX and XLS. The checker compares returned input-path spelling against Path.resolve(), which returns the already-created lowercase spelling. This creates six false metadata failures independently of whether loading succeeds. The participant's code was not imported/executed during this diagnostic, so individual successful loads have not yet been independently established.

## Proposed bounded fix for owner review

Use a distinct basename for every case while preserving the requested extension capitalization:

```diff
-        file = scratch / ("public-case." + extension)
+        file = scratch / ("public-case-" + str(len(checks)) + "." + extension)
```

Keep all 13 check names, reader formats, negative tests, data/metadata assertions, source grammar, dependencies and acceptance outcomes unchanged. Add a Windows regression demonstrating distinct case-fixture paths and unchanged requested extension spellings, using trusted fixture code only.

Preserve checkers/protocols v1/v2, all four manual attempts and both earlier native bundles. Publish checker/protocol v3 and an explicit amendment referencing this evaluator incident; do not rewrite start times, suppress failures or present the interrupted trial as a clean productivity baseline. Bind a fresh native plan to v3 rather than mutating/replaying either earlier approved/prepared plan. Activation requires owner review because the frozen evaluator's fixture generation changes after measurement began.

No participant code or frozen checker/protocol has been changed by this diagnosis. The earlier checker-v2 native bundle remains unprovisioned. No new native execution or functional success is claimed.
