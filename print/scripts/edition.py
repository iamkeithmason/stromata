"""One print title: its settings, its text, and its apparatus (notes, corrections, preface, timeline…).

Settings and the base text are files in print/<slug>/. The apparatus is stored in Supabase, one row per kind in
`print_edition_apparatus` (migration 051), with the files as a fallback until every kind has moved:

  --source=auto   (default) the database where it holds a kind, else the file; says which it used
  --source=db     the database only; stops if a kind is missing or the database can't be reached
  --source=files  the files only

A kind held in both places is compared, and a difference is printed, so the two copies can't drift unseen.
Reading needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment. The meter: one request
for one edition's rows, about 45 KB of Supabase egress. It never reads texts.body.
"""
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

PRINT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_URL = "https://hhfjfbuiuhhdhwhfwlpv.supabase.co"

# kind -> its file under print/<slug>/. Those in private/ are the editor's own writing: this repository is
# public, so private/ is gitignored and those kinds live in the database (and in the Drive kit) only.
FILES = {
    "corrections": "corrections.json",
    "notes": "notes.json",
    "introduction": "introduction.json",
    "map": "map.json",
    "frontispiece": "frontispiece.json",
    "timeline": "private/timeline.json",
    "preface": "private/preface.txt",
    "questions": "private/questions.txt",
}


class ApparatusError(Exception):
    pass


def request(path, method="GET", body=None, prefer=None):
    """Call the Supabase REST API with the service key. Raises ApparatusError with the server's own words."""
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    if not key:
        raise ApparatusError("SUPABASE_SERVICE_ROLE_KEY is not set")
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", DEFAULT_URL).rstrip("/") + "/rest/v1/" + path
    headers = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    if prefer:
        headers["Prefer"] = prefer
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data, headers, method=method), timeout=30) as r:
            raw = r.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raise ApparatusError(f"{e.code}: {e.read().decode(errors='replace')[:300]}") from e
    except (urllib.error.URLError, TimeoutError) as e:
        raise ApparatusError(str(e)) from e


def fetch_rows(edition_slug):
    q = urllib.parse.urlencode({"select": "kind,content,print_editions!inner(slug)",
                                "print_editions.slug": f"eq.{edition_slug}"})
    return {r["kind"]: r["content"] for r in request("print_edition_apparatus?" + q)}


class Edition:
    def __init__(self, slug, source="auto", fetch=fetch_rows):
        self.slug, self.source = slug, source
        self.dir = PRINT / slug
        if not (self.dir / "edition.json").exists():
            sys.exit(f"no print edition at {self.dir} (expected an edition.json)")
        self.settings = json.loads((self.dir / "edition.json").read_text(encoding="utf-8"))
        self.build = self.dir / "build"
        self.used, self._db = {}, {}
        if source != "files":
            try:
                self._db = fetch(self.settings["edition_slug"])
            except ApparatusError as e:
                if source == "db":
                    sys.exit(f"apparatus: the database can't be read: {e}")
                print(f"apparatus: the database can't be read ({e}); using the files")

    def file(self, kind):
        """A kind's content from its file, in the shape the database holds, or None."""
        f = self.dir / FILES[kind]
        if not f.exists():
            return None
        raw = f.read_text(encoding="utf-8")
        return json.loads(raw) if f.suffix == ".json" else {"text": raw}

    def apparatus(self, kind):
        filed, stored = self.file(kind), self._db.get(kind)
        if stored is not None:
            if filed is not None and filed != stored and kind not in self.used:
                print(f"apparatus: {kind} differs between the database and {FILES[kind]}; using the database")
            self.used[kind] = "database"
            return stored
        if self.source == "db":
            sys.exit(f"apparatus: the database has no {kind} for {self.settings['edition_slug']}")
        if filed is None:
            sys.exit(f"apparatus: no {kind}. It is not in the database, and {self.dir / FILES[kind]} is missing"
                     + (" (the editor's own writing is not kept in this public repository; copy it from the title's "
                        "Drive kit)" if "private/" in FILES[kind] else ""))
        self.used[kind] = "file"
        return filed

    def text(self, name):
        return json.loads((self.dir / "text" / name).read_text(encoding="utf-8"))

    def book(self, n):
        """Book n's paragraphs, with the wording of its notes taken from the apparatus, in order."""
        paras = self.text(f"book{n}-1889.json")
        slots = [s for p in paras for s in p["segs"] if "fn" in s]
        notes = self.apparatus("notes")[self.settings["books"][n - 1]["text_slug"]]
        if len(slots) != len(notes):
            sys.exit(f"book {n}: {len(slots)} note markers in the text but {len(notes)} notes in the apparatus")
        for slot, note in zip(slots, notes):
            slot["fn"] = note
        return paras

    def report(self):
        by = {}
        for k, where in self.used.items():
            by.setdefault(where, []).append(k)
        return "apparatus from " + "; ".join(f"{w}: {', '.join(sorted(k))}" for w, k in sorted(by.items()))


def from_argv(argv=None):
    """`<slug> [--source=auto|db|files]`, shared by every build script."""
    argv = sys.argv[1:] if argv is None else argv
    source = next((a.split("=", 1)[1] for a in argv if a.startswith("--source=")), "auto")
    slugs = [a for a in argv if not a.startswith("--")]
    if len(slugs) != 1 or source not in ("auto", "db", "files"):
        sys.exit("usage: python3 print/scripts/<script>.py <slug> [--source=auto|db|files]")
    return Edition(slugs[0], source)
