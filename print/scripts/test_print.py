"""python3 -m unittest discover -s print/scripts -p 'test_*.py'   (no TeX, network or database needed)"""
import contextlib
import io
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from check_apparatus import check  # noqa: E402
from edition import PRINT, ApparatusError, Edition  # noqa: E402
from push_apparatus import plan  # noqa: E402
from verify_build import compare  # noqa: E402

OTP = "on-the-priesthood"
FOE = "fathers-on-education"
JEROME, EVELYN = "letter-107-to-laeta", "the-golden-book-on-the-education-of-children"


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


class Works(unittest.TestCase):
    """A title of several works: The Fathers on Education, from the files in the repository."""

    def setUp(self):
        self.ed = Edition(FOE, "files")

    def notes(self, paras):
        return [s["fn"] for p in paras for s in p.get("segs", []) if "fn" in s]

    def test_every_work_and_every_part_finds_its_own_notes(self):
        self.assertEqual([len(self.notes(p)) for _, p in self.ed.parts()], [68, 21, 73, 183])
        self.assertEqual(len(self.notes(self.ed.work(EVELYN, "dedication"))), 5)
        self.assertEqual(self.notes(self.ed.work(EVELYN, "epitaph")), [])

    def test_repairs_reach_the_notes_and_the_file_is_untouched(self):
        self.assertTrue(any("not reprinted here" in n for n in self.notes(self.ed.work(JEROME))))
        self.assertFalse(any("not reprinted here" in n for n in self.ed.apparatus("notes")[JEROME]))

    def test_a_repair_that_matches_nothing_stops_the_build(self):
        rows = {"corrections": {"fixes": [], "repairs": [{"text": JEROME, "find": "no such words", "replace": "x"}]}}
        with contextlib.redirect_stdout(io.StringIO()):
            ed = Edition(FOE, "auto", lambda slug: rows)
        with self.assertRaises(SystemExit):
            ed.work(JEROME)


class Check(unittest.TestCase):
    def problems(self, questions):
        ed = Edition(FOE, "db", lambda slug: {**{k: Edition(FOE, "files").file(k) for k in ("notes", "corrections")},
                                              "questions": {"text": questions}, "timeline": {"rows": [["400", "x (Letter to Laeta, §99)"]]}})
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            return check(ed), out.getvalue()

    def test_a_quotation_must_be_in_its_own_work_and_a_heading_must_name_one(self):
        good = "# Letter to Laeta\n\n“offer prizes for good spelling”"
        self.assertEqual(self.problems(good)[0], 1)   # only the timeline's section 99
        n, said = self.problems(good.replace("Letter to Laeta", "The Golden Book"))
        self.assertEqual(n, 2)
        self.assertIn("it is in letter to laeta", said)
        self.assertEqual(self.problems(good.replace("Letter to Laeta", "Letter to Leta"))[0], 2)


class Private(unittest.TestCase):
    def test_the_editors_introduction_is_never_beside_the_public_files(self):
        """The repository is public, and this introduction and its headnotes are the editor's own writing."""
        self.assertFalse((PRINT / FOE / "introduction.json").exists())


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
