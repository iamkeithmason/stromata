"""Mechanical check of the editor's apparatus against the source text. No AI involved.

For every question in the apparatus, each quoted passage (in curly quotes; "…" splits a quote into
fragments) must appear word for word in the book the question sits under. Questions under "The whole book" may
quote any book. For every timeline row that cites "(Book N, §M)", that section must exist.

Exit code 1 if anything fails, so the build can refuse to continue.
Usage: python3 print/scripts/check_apparatus.py <slug> [--source=auto|db|files]
"""
import pathlib
import re
import sys
import unicodedata

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import from_argv  # noqa: E402

BOOKS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}


def norm(s):
    s = unicodedata.normalize("NFC", s)
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').replace("—", "-").replace("–", "-")
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()


def book_text(ed, n):
    P = ed.text(f"book{n}-1889.json")
    return norm(" ".join("".join(s.get("t") or s.get("sc") or s.get("i") or "" for s in p["segs"]) for p in P))


def book_sections(ed, n):
    P = ed.text(f"book{n}-1889.json")
    return {p.get("section") for p in P if p.get("section")}


def check(ed):
    """Number of problems found, printed one per line."""
    texts = {n: book_text(ed, n) for n in range(1, len(ed.settings["books"]) + 1)}
    fails, checked = [], 0

    book = None
    for block in ed.apparatus("questions")["text"].split("\n\n"):
        block = block.strip()
        if block.startswith("# "):
            word = block[2:].split()[-1].lower()
            book = BOOKS.get(word)          # None for "The whole book"
            continue
        for quote in re.findall(r"“([^”]+)”", block):
            for frag in re.split(r"\s*…\s*", quote):
                frag = norm(frag).strip(" ,.;:!?\"'")
                if len(frag) < 4:
                    continue
                checked += 1
                where = [book] if book else list(texts)
                if not any(frag in texts[b] for b in where):
                    found = [b for b in texts if frag in texts[b]]
                    fails.append(f"questions, Book {book or 'any'}: “{frag}” not found"
                                 + (f" (it is in Book {found})" if found else ""))

    T = ed.apparatus("timeline")
    for row in T["rows"]:
        for b, sec in re.findall(r"Book ([IVX]+), §(\d+)", row[1]):
            checked += 1
            if int(sec) not in book_sections(ed, ROMAN[b]):
                fails.append(f"timeline: Book {b}, §{sec} does not exist")

    print(f"apparatus check: {checked} quotations and references checked, {len(fails)} problems")
    for f in fails:
        print("  -", f)
    return len(fails)


if __name__ == "__main__":
    sys.exit(1 if check(from_argv()) else 0)
