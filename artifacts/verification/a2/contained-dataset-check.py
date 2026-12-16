"""Fixed qualification of the reviewed public DatasetService candidate."""

import contextlib
import io
import json
from pathlib import Path
import sys
import traceback

root = Path(__file__).parent
checker = root / "dataset-check-v8.py"
baseline = root / "dataset-before-v8.py"
results = []
try:
    for phase, target, expected in (
        ("before", baseline, 1),
        ("after", root / "dataset-after-v8.py", 0),
    ):
        sys.argv = [str(checker), "--check", str(baseline), str(target)]
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            try:
                exec(compile(checker.read_bytes(), str(checker), "exec"),
                     {"__name__": "__main__", "__file__": str(checker)})
            except SystemExit as status:
                if status.code != expected:
                    raise RuntimeError(f"Unexpected {phase} result: {output.getvalue()}") from status
            else:
                raise RuntimeError("Checker did not report an exit")
        results.append({**json.loads(output.getvalue()), "phase": phase, "exit": expected})
    with (root / "reports" / "contained-a2-v8.json").open("x", encoding="utf-8") as report:
        json.dump(results, report)
except Exception:
    with (root / "reports" / "contained-a2-error-v8.json").open("x", encoding="utf-8") as report:
        json.dump({"traceback": traceback.format_exc()}, report)
    raise
