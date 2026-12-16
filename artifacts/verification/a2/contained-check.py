"""Run the fixed A2 checker twice inside the Windows container."""

import contextlib
import io
import json
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
checker = root / "check.py"
results = []
for phase, expected in (("before", 1), ("after", 0)):
    sys.argv = [str(checker), phase, str(root / (phase + ".py"))]
    output = io.StringIO()
    with contextlib.redirect_stdout(output):
        try:
            exec(compile(checker.read_bytes(), str(checker), "exec"), {"__name__": "__main__"})
        except SystemExit as status:
            if status.code != expected:
                raise RuntimeError("Unexpected checker exit") from status
        else:
            raise RuntimeError("Checker did not report an exit")
    results.append({**json.loads(output.getvalue()), "exit": expected})
with (root / "reports" / "contained-a2.json").open("x", encoding="utf-8") as report:
    json.dump(results, report)
