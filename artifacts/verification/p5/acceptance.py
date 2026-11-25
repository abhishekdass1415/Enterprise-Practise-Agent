"""Fixed disposable-task acceptance check. Not an arbitrary project test runner."""
import ast
import json
import pathlib
import sys

source = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
tree = ast.parse(source)
assert len(tree.body) == 1 and isinstance(tree.body[0], ast.FunctionDef)
fn = tree.body[0]
assert fn.name == "add" and not fn.decorator_list and fn.returns is None
assert not getattr(fn, "type_params", [])
assert [a.arg for a in fn.args.args] == ["a", "b"] and not fn.args.defaults
assert not fn.args.posonlyargs and not fn.args.kwonlyargs and fn.args.vararg is None and fn.args.kwarg is None
assert all(a.annotation is None for a in fn.args.args)
assert len(fn.body) == 1 and isinstance(fn.body[0], ast.Return)
value = fn.body[0].value
assert isinstance(value, ast.BinOp) and isinstance(value.op, (ast.Add, ast.Sub))
assert isinstance(value.left, ast.Name) and value.left.id == "a"
assert isinstance(value.right, ast.Name) and value.right.id == "b"
# Validate a tiny side-effect-free AST before running the edited code.
namespace = {}
exec(compile(tree, "calc.py", "exec"), {"__builtins__": {}}, namespace)
cases = [(2, 3, 5), (-1, 1, 0), (0, 0, 0), (1.5, 2.5, 4)]
results = [namespace["add"](a, b) == expected for a, b, expected in cases]
print(json.dumps({"passed": all(results), "checks": results}))
sys.exit(0 if all(results) else 1)
