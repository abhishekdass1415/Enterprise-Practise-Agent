"""Find public stdlib files used by the fixed acceptance checker; no user code."""
import ast
import json
import pathlib
import sys

ast.parse("def add(a,b): return a+b\n")
json.dumps({"checks": [True, False]})
root = pathlib.Path(sys.executable).parent.resolve()
files = {pathlib.Path(module.__file__).resolve() for module in list(sys.modules.values()) if module.__name__ != "__main__" and getattr(module, "__file__", None)}
# Standard-library encoding modules keep pipe/console codec initialization deterministic.
files.update((root / "Lib" / "encodings").glob("*.py"))
assert all(file.is_relative_to(root) for file in files)
print(json.dumps(sorted(str(file.relative_to(root)) for file in files if file.is_file())))
