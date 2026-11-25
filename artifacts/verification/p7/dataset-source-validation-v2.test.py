"""AST-only boundary tests; never imports or executes the nominated project."""
import importlib.util
import pathlib
import unittest

here = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("checker", here / "dataset-check-v2.py")
checker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(checker)
source = (here.parents[2] / ".genesis/local/p7-candidate-sources/backend--services--dataset_service.py").read_bytes().decode("utf-8")


class SourceBoundary(unittest.TestCase):
    def test_functional_checks_and_case_names_unchanged(self):
        original = checker.ast.parse((here / "dataset-check.py").read_text(encoding="utf-8"))
        amended = checker.ast.parse((here / "dataset-check-v2.py").read_text(encoding="utf-8"))
        check_fn = lambda tree: next(n for n in tree.body if isinstance(n, checker.ast.FunctionDef) and n.name == "check")
        names = lambda tree: next(n for n in tree.body if isinstance(n, checker.ast.Assign) and any(isinstance(t, checker.ast.Name) and t.id == "NAMES" for t in n.targets))
        self.assertEqual(checker.dump(check_fn(original)), checker.dump(check_fn(amended)))
        self.assertEqual(checker.dump(names(original)), checker.dump(names(amended)))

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
