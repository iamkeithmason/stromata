"""python3 -m unittest discover -s print/scripts -p 'test_*.py'   (no TeX, network or database needed)"""
import contextlib
import io
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import ApparatusError, Edition  # noqa: E402
from push_apparatus import plan  # noqa: E402
from verify_build import compare  # noqa: E402

OTP = "on-the-priesthood"


def edition(source="auto", rows=None, error=None):
    def fetch(slug):
        if error:
            raise ApparatusError(error)
        assert slug == "on-the-priesthood-annotated"
        return rows or {}
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        ed = Edition(OTP, source, fetch)
    return ed, out


class Source(unittest.TestCase):
    def test_the_database_wins_and_a_difference_is_said_once(self):
        ed, out = edition(rows={"corrections": {"fixes": []}})
        with contextlib.redirect_stdout(out):
            self.assertEqual(ed.apparatus("corrections"), {"fixes": []})
            ed.apparatus("corrections")
        self.assertEqual(out.getvalue().count("corrections differs"), 1)

    def test_a_kind_the_database_lacks_comes_from_its_file(self):
        ed, _ = edition(rows={"corrections": {"fixes": []}})
        self.assertIn("places", ed.apparatus("map"))
        ed.apparatus("corrections")
        self.assertEqual(ed.report(), "apparatus from database: corrections; file: map")

    def test_auto_falls_back_out_loud_when_the_database_is_unreachable(self):
        ed, out = edition(error="404: no table")
        self.assertIn("404: no table", out.getvalue())
        self.assertIn("fixes", ed.apparatus("corrections"))

    def test_db_never_falls_back(self):
        with self.assertRaises(SystemExit):
            edition("db", error="offline")
        ed, _ = edition("db", rows={})
        with self.assertRaises(SystemExit):
            ed.apparatus("map")

    def test_files_never_asks_the_database(self):
        ed, out = edition("files", error="must not be called")
        self.assertEqual(out.getvalue(), "")
        self.assertIn("fixes", ed.apparatus("corrections"))


class Notes(unittest.TestCase):
    def test_every_note_in_the_text_takes_its_wording_from_the_apparatus(self):
        ed, _ = edition("files")
        counts = [sum("fn" in s for p in ed.book(n) for s in p["segs"]) for n in range(1, 7)]
        self.assertEqual(counts, [24, 20, 39, 66, 8, 21])
        notes = {b["text_slug"]: list(ed.apparatus("notes")[b["text_slug"]]) for b in ed.settings["books"]}
        notes["on-the-priesthood-book-i"][0] = "Reworded."
        db, _ = edition("db", rows={"notes": notes})
        self.assertEqual(next(s["fn"] for p in db.book(1) for s in p["segs"] if "fn" in s), "Reworded.")

    def test_a_missing_note_stops_the_build(self):
        notes = {b["text_slug"]: [] for b in edition("files")[0].settings["books"]}
        with self.assertRaises(SystemExit):
            edition("db", rows={"notes": notes})[0].book(1)


class Push(unittest.TestCase):
    def test_a_different_stored_copy_is_left_alone_unless_told(self):
        files = {"map": {"a": 1}, "notes": {"b": 1}, "preface": None, "timeline": {"c": 1}}
        stored = {"map": {"a": 2}, "timeline": {"c": 1}}
        self.assertEqual(plan(files, stored), {"map": "differs", "notes": "add", "preface": "no file", "timeline": "same"})
        self.assertEqual(plan(files, stored, overwrite=True)["map"], "replace")


class Verify(unittest.TestCase):
    def test_names_the_first_page_that_differs(self):
        self.assertEqual(compare("interior", ["a", "b"], ["a", "b"]), [])
        self.assertEqual(compare("interior", ["a", "b"], ["a", "x", "y"]),
                         ["interior: 3 pages, the printed book has 2",
                          "interior: the words differ on 1 pages, first at PDF page 2"])


if __name__ == "__main__":
    unittest.main()
