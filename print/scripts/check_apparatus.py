"""Mechanical check of the editor's apparatus against the source text. No AI involved.

For every question in the apparatus, each quoted passage (in curly quotes; "…" splits a quote into
fragments) must appear word for word in the book or work the question sits under, whose heading must be one of the
title's. Questions under "The whole book" (or the title's own "questions_whole") may quote any of it. For every
timeline row that cites "(Book N, §M)", "(<work>, §N)" or "(<work>, ch. N)", that section or chapter must exist.

Exit code 1 if anything fails, so the build can refuse to continue.
Usage: python3 print/scripts/check_apparatus.py <slug> [--source=auto|db|files]
"""
import pathlib
import re
import sys
import unicodedata

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import from_argv  # noqa: E402

ROMAN = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}


def norm(s):
    s = unicodedata.normalize("NFC", s).replace("*", "")
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"').replace("—", "-").replace("–", "-")
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()


def text_of(paras):
    """The running text, then its notes, so a note never breaks a quotation that runs across its marker."""
    segs = [p.get("segs", []) for p in paras]
    body = " ".join("".join(s.get("t") or s.get("sc") or s.get("i") or s.get("sup") or "" for s in g) for g in segs)
    return norm(body + " " + " ".join(s["fn"] for g in segs for s in g if "fn" in s))


def sections_of(paras):
    """Section numbers, and chapter numbers where a work has chapter headings."""
    return ({p["section"] for p in paras if p.get("section")}
            | {int(p["num"]) for p in paras if str(p.get("num", "")).isdigit()})


def check(ed):
    """Number of problems found, printed one per line."""
    parts = {heading.lower(): paras for heading, paras in ed.parts()}
    texts = {h: text_of(p) for h, p in parts.items()}
    sections = {h: sections_of(p) for h, p in parts.items()}
    whole = ed.settings.get("questions_whole", "The whole book").lower()
    fails, checked = [], 0

    part = None
    for block in ed.apparatus("questions")["text"].split("\n\n"):
        block = block.strip()
        if block.startswith("# "):
            heading = block[2:].strip().lower()
            part = heading if heading in texts else None
            if part is None and heading != whole:
                fails.append(f"questions: the heading “{heading}” names no part of this book")
            continue
        for quote in re.findall(r"“([^”]+)”", block):
            for frag in re.split(r"\s*…\s*", quote):
                frag = norm(frag).strip(" ,.;:!?\"'")
                if len(frag) < 4:
                    continue
                checked += 1
                if not any(frag in texts[h] for h in ([part] if part else texts)):
                    found = [h for h in texts if frag in texts[h]]
                    fails.append(f"questions, {part or 'any part'}: “{frag}” not found"
                                 + (f" (it is in {', '.join(found)})" if found else ""))

    headings = list(parts)
    for row in ed.apparatus("timeline")["rows"]:
        refs = [(headings[ROMAN[b] - 1], n) for b, n in re.findall(r"Book ([IVX]+), §(\d+)", row[1])] if "books" in ed.settings \
            else re.findall(r"\(([^,()]+), (?:§|ch\. )(\d+)\)", row[1])
        for heading, n in refs:
            checked += 1
            if int(n) not in sections.get(heading.strip().lower(), ()):
                fails.append(f"timeline: {heading}, {n} does not exist")

    print(f"apparatus check: {checked} quotations and references checked, {len(fails)} problems")
    for f in fails:
        print("  -", f)
    return len(fails)


if __name__ == "__main__":
    sys.exit(1 if check(from_argv()) else 0)
