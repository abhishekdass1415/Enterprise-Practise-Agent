"""Fixed A2 qualification check. Accepts only the two arithmetic fixtures."""

import hashlib
import json
from pathlib import Path
import sys


EXPECTED = {
    "before": b"def add(a, b):\n    return a - b\n",
    "after": b"def add(a, b):\n    return a + b\n",
}


def main():
    if len(sys.argv) != 3 or sys.argv[1] not in EXPECTED:
        raise SystemExit(2)
    phase = sys.argv[1]
    source = Path(sys.argv[2]).read_bytes()
    if source != EXPECTED[phase]:
        raise SystemExit(2)

    scope = {}
    exec(compile(source, "add.py", "exec"), scope)
    add = scope["add"]
    passed = [add(a, b) == expected for a, b, expected in (
        (3, 4, 7), (-2, -3, -5), (0, 5, 5), (0, 0, 0),
    )]
    print(json.dumps({"phase": phase, "sourceSha256": hashlib.sha256(source).hexdigest(), "checks": passed}))
    raise SystemExit(0 if all(passed) else 1)


if __name__ == "__main__":
    main()
