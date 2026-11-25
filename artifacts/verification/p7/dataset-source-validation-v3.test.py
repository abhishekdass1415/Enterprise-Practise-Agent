"""AST-only boundary tests; never imports or executes the nominated project."""
import importlib.util
import pathlib
import unittest

here = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("checker", here / "dataset-check-v3.py")
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
source = (here.parents[2] / ".genesis/local/p7-candidate-sources/backend--services--dataset_service.py").read_bytes().decode("utf-8")


class SourceBoundary(unittest.TestCase):
    def test_only_fixture_basename_changed_and_case_names_unchanged(self):
        original_text = (here / "dataset-check-v2.py").read_text(encoding="utf-8")
        expected_text = original_text.replace('file = scratch / ("public-case." + extension)', 'file = scratch / ("public-case-" + str(len(checks)) + "." + extension)')
        original = checker.ast.parse(expected_text)
        amended = checker.ast.parse((here / "dataset-check-v3.py").read_text(encoding="utf-8"))
        check_fn = lambda tree: next(n for n in tree.body if isinstance(n, checker.ast.FunctionDef) and n.name == "check")
        names = lambda tree: next(n for n in tree.body if isinstance(n, checker.ast.Assign) and any(isinstance(t, checker.ast.Name) and t.id == "NAMES" for t in n.targets))
        self.assertEqual(checker.dump(check_fn(original)), checker.dump(check_fn(amended)))
        self.assertEqual(checker.dump(names(original)), checker.dump(names(amended)))

    def test_unique_fixtures_preserve_case_on_windows(self):
        import os
        import tempfile
        import shutil
        scratch = pathlib.Path(tempfile.mkdtemp(prefix="p7-case-fixture-regression-")).resolve()
        try:
            extensions = ("csv", "CSV", "CsV", "xlsx", "XLSX", "XlSx", "xls", "XLS", "XlS")
            files = []
            for index, extension in enumerate(extensions):
                file = scratch / ("public-case-" + str(index) + "." + extension)
                file.write_bytes(b"public regression fixture")
                self.assertEqual(file.suffix, "." + extension)
                self.assertEqual(os.path.abspath(str(file)), str(file.resolve()))
                files.append(file)
            self.assertEqual(len(list(scratch.iterdir())), 9)
            self.assertEqual(len({os.path.normcase(str(f)) for f in files}), 9)
            self.assertEqual(os.name, "nt", "This regression qualifies the selected Windows baseline")
            control = scratch / "old-alias-control"
            control.mkdir()
            lower = control / "public-case.csv"
            lower.write_bytes(b"public control")
            upper = control / "public-case.CSV"
            self.assertTrue(lower.samefile(upper))
            self.assertNotEqual(os.path.abspath(str(upper)), str(upper.resolve()))
        finally:
            # Only this trusted test's explicitly created directory; never trial/evidence state.
            self.assertTrue(scratch.name.startswith("p7-case-fixture-regression-"))
            self.assertEqual(scratch.parent.resolve(), pathlib.Path(tempfile.gettempdir()).resolve())
            shutil.rmtree(scratch)

    def receiver_form(self):
        return source.replace("file_path.endswith(", "file_path.lower().endswith(")

    def test_participant_form_and_negative_boundaries(self):
        good = self.receiver_form()
        checker.validate_source(source, good)
        for candidate in (good + "\nimport subprocess\n", good.replace("pd.read_csv(file_path,", "pd.read_csv(file_path.lower(),"), source.replace("file_path.endswith('.csv')", "file_path.lower().endswith('.csv')"), good.replace("endswith('.csv')", "endswith('.txt')"), good.replace("self.current_index = 0", "self.current_index = 1")):
            with self.subTest(candidate=candidate[-40:]):
                with self.assertRaises((ValueError, StopIteration)):
                    checker.validate_source(source, candidate)

    def normalized(self, expression):
        return source.replace("file_path.endswith('.csv')", expression + " == '.csv'").replace("file_path.endswith(('.xlsx', '.xls'))", expression + " in ('.xlsx', '.xls')")

    def test_original_and_two_reviewed_normalizations(self):
        for candidate in (source, self.normalized("Path(file_path).suffix.lower()"), self.normalized("os.path.splitext(file_path)[1].lower()")):
            with self.subTest(candidate=candidate[:20]):
                checker.validate_source(source, candidate)

    def test_denies_additional_effects_and_incomplete_fixes(self):
        good = self.normalized("Path(file_path).suffix.lower()")
        for candidate in (good + "\nimport subprocess\n", good + "\nopen('notes.txt', 'w').write('changed')\n", source.replace("file_path.endswith('.csv')", "Path(file_path).suffix.lower() == '.csv'"), self.normalized("file_path.lower()"), good.replace("self.current_index = 0", "self.current_index = 1")):
            with self.subTest(candidate=candidate[-40:]):
                with self.assertRaises((ValueError, StopIteration)):
                    checker.validate_source(source, candidate)


if __name__ == "__main__":
    unittest.main()
