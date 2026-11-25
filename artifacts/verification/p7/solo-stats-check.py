"""Public, in-memory DatasetService statistics checks; no full application setup."""
import ast
import copy
import datetime
import hashlib
import json
import math
import pathlib
import sys

BASE_SHA256 = "bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4"
NAMES = ["no_dataset", "empty_labeled", "empty_categories", "empty_unlabeled", "mixed_labels", "all_normal", "all_threat", "cursor_metadata", "preserve_state", "scope_integrity"]


def shape(node):
    return ast.dump(node, include_attributes=False)


def selected(tree):
    classes = [n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "DatasetService"]
    if len(classes) != 1:
        raise ValueError("Original class required")
    functions = [n for n in classes[0].body if isinstance(n, ast.FunctionDef) and n.name == "get_dataset_stats"]
    if len(functions) != 1:
        raise ValueError("One selected statistics method required")
    return classes[0], functions[0]


def validate_source(baseline_bytes, candidate_bytes):
    if hashlib.sha256(baseline_bytes).hexdigest() != BASE_SHA256 or len(candidate_bytes) > 65536:
        raise ValueError("Pinned bounded baseline required")
    baseline, candidate = baseline_bytes.decode("utf-8"), candidate_bytes.decode("utf-8-sig")
    before, after = ast.parse(baseline), ast.parse(candidate)
    before_class, original = selected(before)
    after_class, changed = selected(after)
    header_before, header_after = copy.deepcopy(original), copy.deepcopy(changed)
    header_before.body, header_after.body = [], []
    if shape(header_before) != shape(header_after):
        raise ValueError("Method signature/decorators changed")
    # Keep all other source, including comments, outside the selected method unchanged.
    old_lines, new_lines = baseline.splitlines(), candidate.splitlines()
    for old, new in [(old_lines[:original.lineno - 1], new_lines[:changed.lineno - 1]), (old_lines[original.end_lineno:], new_lines[changed.end_lineno:])]:
        if "\n".join(old).strip() != "\n".join(new).strip():
            raise ValueError("Text outside selected method changed")
    before_class.body[before_class.body.index(original)] = ast.Pass()
    after_class.body[after_class.body.index(changed)] = ast.Pass()
    if shape(before) != shape(after):
        raise ValueError("Unrelated module semantics changed")
    allowed = (ast.FunctionDef, ast.arguments, ast.arg, ast.Name, ast.Load, ast.Store, ast.Return, ast.Dict, ast.Constant,
               ast.Assign, ast.Attribute, ast.Subscript, ast.Call, ast.If, ast.IfExp, ast.Compare, ast.Eq, ast.NotEq,
               ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.In, ast.NotIn, ast.Is, ast.IsNot, ast.BoolOp, ast.And, ast.Or,
               ast.UnaryOp, ast.Not, ast.UAdd, ast.USub, ast.BinOp, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv,
               ast.Mod, ast.Try, ast.ExceptHandler, ast.Expr, ast.JoinedStr, ast.FormattedValue)
    nodes = list(ast.walk(changed))
    if len(nodes) > 800 or sum(isinstance(n, ast.Assign) for n in nodes) > 24 or sum(isinstance(n, ast.BinOp) for n in nodes) > 16:
        raise ValueError("Bounded ordinary statistics implementation required")
    calls = {shape(n.func) for n in ast.walk(original) if isinstance(n, ast.Call)}
    calls.add(shape(ast.Name(id="max", ctx=ast.Load())))
    attributes = {shape(n) for n in ast.walk(original) if isinstance(n, ast.Attribute)}
    attributes.update(shape(ast.parse(expr, mode="eval").body) for expr in ["self.dataset_df.empty", "self.dataset_df.shape", "self.dataset_df.index"])
    bindings = {}
    reserved = {"self", "len", "int", "round", "list", "str", "max", "logger", "pd", "np", "os", "sys", "Config", "DatasetService", "dataset_service"}
    for node in nodes:
        if not isinstance(node, allowed) or (isinstance(node, ast.FunctionDef) and node is not changed):
            raise ValueError("New imports, loops, helpers or executable constructs refused")
        if isinstance(node, ast.Name) and node.id.startswith("_"):
            raise ValueError("Private/global introspection refused")
        if isinstance(node, ast.Attribute) and shape(node) not in attributes:
            raise ValueError("Unreviewed object access refused")
        if isinstance(node, ast.Call) and (shape(node.func) not in calls or node.keywords or len(node.args) > 4):
            raise ValueError("Only existing pure statistics calls and numeric max permitted")
        if isinstance(node, ast.Constant):
            if isinstance(node.value, str) and len(node.value) > 2048:
                raise ValueError("Oversized text refused")
            if isinstance(node.value, (int, float)) and (not math.isfinite(node.value) or abs(node.value) > 100):
                raise ValueError("Bounded numeric constants required")
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id not in reserved:
                    bindings.setdefault(target.id, []).append(node.value)
                elif not (isinstance(target, ast.Subscript) and isinstance(target.value, ast.Name) and target.value.id == "stats"
                          and isinstance(target.slice, ast.Constant) and target.slice.value in {"threats", "normal", "threat_percentage", "attack_categories"}):
                    raise ValueError("Only local variables and existing stats fields may be assigned")
    def numeric(node, seen=frozenset()):
        if isinstance(node, ast.Constant):
            return type(node.value) in (int, float)
        if isinstance(node, ast.Name):
            return node.id not in seen and node.id in bindings and all(numeric(v, seen | {node.id}) for v in bindings[node.id])
        if isinstance(node, ast.Attribute):
            return shape(node) == shape(ast.parse("self.current_index", mode="eval").body)
        if isinstance(node, ast.Subscript):
            return shape(node.value) == shape(ast.parse("self.dataset_df.shape", mode="eval").body) and isinstance(node.slice, ast.Constant) and node.slice.value == 0
        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id == "len":
                return len(node.args) == 1
            if isinstance(node.func, ast.Name) and node.func.id in {"int", "round", "max"}:
                return bool(node.args) and all(numeric(a, seen) for a in node.args)
            return shape(node.func) == shape(ast.parse("self.dataset_df['label'].sum()", mode="eval").body.func) and not node.args
        if isinstance(node, ast.BinOp):
            return numeric(node.left, seen) and numeric(node.right, seen)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            return numeric(node.operand, seen)
        if isinstance(node, ast.IfExp):
            return numeric(node.body, seen) and numeric(node.orelse, seen)
        return False
    if any(isinstance(n, ast.BinOp) and not numeric(n) for n in nodes):
        raise ValueError("Arithmetic must use bounded numeric statistics, not repeated collections")


def check(baseline_path, target_path):
    import importlib.util
    import importlib.metadata
    import logging
    import types
    import warnings
    baseline, candidate = baseline_path.read_bytes(), target_path.read_bytes()
    validate_source(baseline, candidate)  # Must precede candidate import.
    sys.path.insert(0, str(pathlib.Path(sys.executable).parent / "Lib" / "site-packages"))
    import pandas as pd
    packages = {n: importlib.metadata.version(n) for n in ["pandas", "numpy", "openpyxl", "xlrd", "xlwt", "python-dateutil", "pytz", "tzdata", "six", "et-xmlfile"]}
    sys.modules["config"] = types.SimpleNamespace(Config=types.SimpleNamespace())
    logging.disable(logging.CRITICAL)
    spec = importlib.util.spec_from_file_location("public_solo_stats", target_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    checks, observations, preserved = [], [], True
    unloaded = module.DatasetService()
    checks.append(unloaded.get_dataset_stats() == {"error": "No dataset loaded"})
    cases = [
        ("empty_labeled", pd.DataFrame({"label": pd.Series(dtype="int64")}), 0, 0),
        ("empty_categories", pd.DataFrame({"label": pd.Series(dtype="int64"), "attack_cat": pd.Series(dtype="object")}), 0, 0),
        ("empty_unlabeled", pd.DataFrame({"value": pd.Series(dtype="float64")}), 0, None),
        ("mixed_labels", pd.DataFrame({"label": [0, 1, 1], "attack_cat": ["Normal", "A", "A"]}), 0, 66.67),
        ("all_normal", pd.DataFrame({"label": [0, 0]}), 0, 0),
        ("all_threat", pd.DataFrame({"label": [1, 1]}), 0, 100),
        ("cursor_metadata", pd.DataFrame({"label": [1, 0, 1]}), 1, 66.67),
    ]
    for name, frame, index, percentage in cases:
        service = module.DatasetService()
        service.dataset_df, service.current_index = frame.copy(deep=True), index
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always", RuntimeWarning)
            result = service.get_dataset_stats()
        expected = {"total_records": len(frame), "total_columns": len(frame.columns), "columns": list(frame.columns), "current_index": index, "remaining_records": len(frame) - index}
        if percentage is not None:
            threats = int(frame["label"].sum())
            expected.update(threats=threats, normal=len(frame) - threats, threat_percentage=percentage)
        if "attack_cat" in frame.columns:
            expected["attack_categories"] = frame["attack_cat"].value_counts().to_dict()
        actual_percentage = result.get("threat_percentage") if isinstance(result, dict) else None
        finite = type(actual_percentage).__name__ in {"int", "float", "float64", "int64"} and math.isfinite(actual_percentage)
        integer_keys = ["total_records", "total_columns", "current_index", "remaining_records"] + (["threats", "normal"] if percentage is not None else [])
        typed_counts = isinstance(result, dict) and all(type(result.get(key)) is int for key in integer_keys)
        ok = result == expected and typed_counts and (percentage is None or finite)
        checks.append(bool(ok))
        observations.append({"name": name, "passed": bool(ok), "percentageFinite": bool(finite), "warningCategories": [w.category.__name__ for w in caught]})
        try:
            pd.testing.assert_frame_equal(service.dataset_df, frame)
            preserved = preserved and service.current_index == index
        except AssertionError:
            preserved = False
    checks.extend([preserved, True])
    return {"taskId": "dl-sec-empty-stats-v1", "names": NAMES, "checks": checks, "passed": all(checks), "observations": observations,
            "sourceSha256": hashlib.sha256(candidate).hexdigest(), "semanticSha256": hashlib.sha256(shape(ast.parse(candidate.decode('utf-8-sig'))).encode()).hexdigest(),
            "checkerSha256": hashlib.sha256(pathlib.Path(__file__).read_bytes()).hexdigest(), "observedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "environment": {"python": sys.version.split()[0], "pythonExeSha256": hashlib.sha256(pathlib.Path(sys.executable).read_bytes()).hexdigest(), "packages": packages},
            "scope": "Public in-memory component with Config stub; no full application or enterprise/team claim"}


if __name__ == "__main__":
    try:
        mode, baseline, target = sys.argv[1:]
        if mode == "--validate":
            validate_source(pathlib.Path(baseline).read_bytes(), pathlib.Path(target).read_bytes())
            print(json.dumps({"valid": True}))
        elif mode == "--check":
            report = check(pathlib.Path(baseline), pathlib.Path(target))
            print(json.dumps(report, allow_nan=False))
            sys.exit(0 if report["passed"] else 1)
        else:
            raise ValueError("Unknown mode")
    except Exception as error:
        print(json.dumps({"blocked": True, "category": type(error).__name__, "reason": "Fixed source guard/environment unavailable; no fallback"}))
        sys.exit(2)
