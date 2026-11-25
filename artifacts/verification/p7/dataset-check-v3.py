"""Fixed public DatasetService checks. No server, model, database or real traffic."""
import ast
import copy
import hashlib
import json
import pathlib
import sys
import datetime

BASE_SHA256 = "bc8285f53a42a75b25c375e122714c9f67d2cfeb5b5e719870a958bd828ca1c4"
NAMES = ["csv_lower", "csv_upper", "csv_mixed", "xlsx_lower", "xlsx_upper", "xlsx_mixed", "xls_lower", "xls_upper", "xls_mixed", "unsupported", "missing", "malformed_csv", "preserve_semantics"]


def dump(value):
    return ast.dump(value, include_attributes=False)


def validate_source(baseline, candidate):
    if hashlib.sha256(baseline.encode()).hexdigest() != BASE_SHA256:
        raise ValueError("Pinned public baseline required")
    before = ast.parse(baseline)
    after = ast.parse(candidate)
    if dump(before) == dump(after):
        return
    original_fn = next(n for n in ast.walk(before) if isinstance(n, ast.FunctionDef) and n.name == "load_dataset")
    candidate_fn = next(n for n in ast.walk(after) if isinstance(n, ast.FunctionDef) and n.name == "load_dataset")
    original_if = next(n for n in ast.walk(original_fn) if isinstance(n, ast.If) and isinstance(n.test, ast.Call) and isinstance(n.test.func, ast.Attribute) and n.test.func.attr == "endswith")
    body_shape = [dump(n) for n in original_if.body]
    candidate_if = next(n for n in ast.walk(candidate_fn) if isinstance(n, ast.If) and [dump(x) for x in n.body] == body_shape)
    if not candidate_if.orelse or not isinstance(candidate_if.orelse[0], ast.If):
        raise ValueError("Original Excel branch required")
    # Approved v2 amendment: normalize only the predicate receiver, never the reader path.
    csv_form = ast.parse("file_path.lower().endswith('.csv')", mode="eval").body
    excel_form = ast.parse("file_path.lower().endswith(('.xlsx', '.xls'))", mode="eval").body
    if dump(candidate_if.test) == dump(csv_form) and dump(candidate_if.orelse[0].test) == dump(excel_form):
        candidate_if.test = copy.deepcopy(original_if.test)
        candidate_if.orelse[0].test = copy.deepcopy(original_if.orelse[0].test)
        if dump(before) != dump(after):
            raise ValueError("Unrelated source semantics changed")
        return
    allowed = {dump(ast.parse(expr, mode="eval").body) for expr in ("Path(file_path).suffix.lower()", "os.path.splitext(file_path)[1].lower()")}
    optional_assignment = None
    for node in ast.walk(candidate_fn):
        if not isinstance(node, ast.Try) or candidate_if not in node.body:
            continue
        index = node.body.index(candidate_if)
        if index and isinstance(node.body[index - 1], ast.Assign):
            assignment = node.body[index - 1]
            if len(assignment.targets) == 1 and isinstance(assignment.targets[0], ast.Name) and assignment.targets[0].id in {"suffix", "extension", "file_extension", "ext"} and dump(assignment.value) in allowed:
                allowed.add(dump(ast.Name(id=assignment.targets[0].id, ctx=ast.Load())))
                optional_assignment = (node.body, index - 1)
    csv_test, excel_test = candidate_if.test, candidate_if.orelse[0].test
    if not (isinstance(csv_test, ast.Compare) and len(csv_test.ops) == 1 and isinstance(csv_test.ops[0], ast.Eq) and dump(csv_test.left) in allowed and len(csv_test.comparators) == 1 and isinstance(csv_test.comparators[0], ast.Constant) and csv_test.comparators[0].value == ".csv"):
        raise ValueError("Only normalized CSV suffix comparison permitted")
    if not (isinstance(excel_test, ast.Compare) and len(excel_test.ops) == 1 and isinstance(excel_test.ops[0], ast.In) and dump(excel_test.left) in allowed and len(excel_test.comparators) == 1 and isinstance(excel_test.comparators[0], (ast.Tuple, ast.List)) and len(excel_test.comparators[0].elts) == 2 and all(isinstance(e, ast.Constant) for e in excel_test.comparators[0].elts) and {e.value for e in excel_test.comparators[0].elts} == {".xlsx", ".xls"}):
        raise ValueError("Only normalized Excel suffix comparison permitted")
    candidate_if.test = copy.deepcopy(original_if.test)
    candidate_if.orelse[0].test = copy.deepcopy(original_if.orelse[0].test)
    if optional_assignment:
        del optional_assignment[0][optional_assignment[1]]
    if dump(before) != dump(after):
        raise ValueError("Unrelated source semantics changed")


def check(baseline_path, target_path, scratch):
    import importlib.util
    import logging
    import types
    sys.path.insert(0, str(pathlib.Path(sys.executable).parent / "Lib" / "site-packages"))
    import pandas as pd
    import xlwt
    import importlib.metadata
    versions = {name: importlib.metadata.version(name) for name in ["pandas", "numpy", "openpyxl", "xlrd", "xlwt", "python-dateutil", "pytz", "tzdata", "six", "et-xmlfile"]}
    baseline, candidate = baseline_path.read_bytes().decode("utf-8"), target_path.read_bytes().decode("utf-8")
    validate_source(baseline, candidate)
    # Explicit component-test Config stub: no .env/config, model paths or database are loaded.
    sys.modules["config"] = types.SimpleNamespace(Config=types.SimpleNamespace())
    logging.disable(logging.CRITICAL)
    spec = importlib.util.spec_from_file_location("public_dataset_service", target_path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    expected = {"proto": ["tcp", "udp"], "service": ["-", "dns"], "state": ["CON", "FIN"], "value": [1, 2], "attack_cat": ["Normal", "Generic"]}
    frame = pd.DataFrame(expected)
    scratch.mkdir()  # Unique check output directory, never overwrite an earlier trial.
    outputs, checks = [], []
    for extension in ("csv", "CSV", "CsV", "xlsx", "XLSX", "XlSx", "xls", "XLS", "XlS"):
        file = scratch / ("public-case-" + str(len(checks)) + "." + extension)
        if extension.lower() == "csv":
            frame.to_csv(file, index=False)
        elif extension.lower() == "xlsx":
            template = scratch / ("template-" + str(len(checks)) + ".xlsx")
            frame.to_excel(template, index=False, engine="openpyxl")
            file.write_bytes(template.read_bytes())
        else:
            workbook = xlwt.Workbook()
            sheet = workbook.add_sheet("public")
            for col, name in enumerate(frame.columns):
                sheet.write(0, col, name)
                for row, value in enumerate(frame[name], 1):
                    sheet.write(row, col, value)
            workbook.save(str(file))
        service = module.DatasetService()
        result = service.load_dataset(str(file))
        ok = result.get("success") is True and result.get("total_records") == 2 and result.get("file_path") == str(file.resolve())
        checks.append(ok)
        if ok:
            outputs.append(service.dataset_df.to_dict(orient="list"))
    invalid = scratch / "unsupported.txt"
    invalid.write_text("public", encoding="utf-8")
    checks.append(module.DatasetService().load_dataset(str(invalid)).get("success") is False)
    checks.append(module.DatasetService().load_dataset(str(scratch / "missing.csv")).get("success") is False)
    malformed = scratch / "malformed.csv"
    malformed.write_text('a,b\n"unterminated', encoding="utf-8")
    checks.append(module.DatasetService().load_dataset(str(malformed)).get("success") is False)
    checks.append(bool(outputs) and all(value == outputs[0] for value in outputs) and outputs[0]["service"] == ["unknown", "dns"] and outputs[0]["label"] == [0, 1])
    return {"names": NAMES, "checks": checks, "passed": all(checks), "sourceSha256": hashlib.sha256(candidate.encode()).hexdigest(), "semanticSha256": hashlib.sha256(dump(ast.parse(candidate)).encode()).hexdigest(),
            "checkerSha256": hashlib.sha256(pathlib.Path(__file__).read_bytes()).hexdigest(), "observedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "environment": {"python": sys.version.split()[0], "pythonExeSha256": hashlib.sha256(pathlib.Path(sys.executable).read_bytes()).hexdigest(), "packages": versions},
            "scope": "public component test with Config stub; no full application integration"}


if __name__ == "__main__":
    try:
        mode, baseline, target = sys.argv[1:4]
        for file in (baseline, target):
            if pathlib.Path(file).stat().st_size > 65536:
                raise ValueError("Bounded source required")
        if mode == "--validate" and len(sys.argv) == 4:
            validate_source(pathlib.Path(baseline).read_bytes().decode("utf-8"), pathlib.Path(target).read_bytes().decode("utf-8"))
            print(json.dumps({"valid": True}))
        elif mode == "--check" and len(sys.argv) == 5:
            result = check(pathlib.Path(baseline), pathlib.Path(target), pathlib.Path(sys.argv[4]))
            print(json.dumps(result))
            sys.exit(0 if result["passed"] else 1)
        else:
            raise ValueError("Unknown fixed check mode")
    except Exception as error:
        print(json.dumps({"blocked": True, "category": type(error).__name__, "reason": "Fixed source validation or test environment unavailable; inspect locally, no fallback"}))
        sys.exit(2)
