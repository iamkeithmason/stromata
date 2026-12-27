"""Is this build word for word the book that was printed?

Compares the text of every page of the built interior and cover with fingerprints taken from the files that went
to KDP (print/<slug>/printed.json: a page count and one hash per page, so a mismatch names its page). The text is
compared with white space collapsed; this proves the words, not the look, so after a layout change compare the pages
as images too.

Usage: python3 print/scripts/verify_build.py <slug>
       python3 print/scripts/verify_build.py <slug> --record=<interior.pdf>,<cover.pdf>   # after a new printing
"""
import hashlib
import json
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import PRINT  # noqa: E402


def fingerprint(pdf):
    text = subprocess.run(["pdftotext", str(pdf), "-"], capture_output=True, text=True, check=True).stdout
    pages = text.split("\f")[:-1]
    return [hashlib.sha256(" ".join(p.split()).encode()).hexdigest()[:16] for p in pages]


def compare(name, printed, built):
    """The differences between two lists of page fingerprints, in words."""
    out = []
    if len(printed) != len(built):
        out.append(f"{name}: {len(built)} pages, the printed book has {len(printed)}")
    bad = [i for i, (a, b) in enumerate(zip(printed, built), 1) if a != b]
    if bad:
        out.append(f"{name}: the words differ on {len(bad)} pages, first at PDF page {bad[0]}")
    return out


def main(argv):
    slug = next((a for a in argv if not a.startswith("--")), None)
    if not slug:
        sys.exit("usage: python3 print/scripts/verify_build.py <slug>")
    record = PRINT / slug / "printed.json"
    new = next((a.split("=", 1)[1] for a in argv if a.startswith("--record=")), None)
    if new:
        interior, cover = new.split(",")
        record.write_text(json.dumps({"_about": "Page fingerprints of the files sent to KDP. See verify_build.py.",
                                      "interior": fingerprint(interior), "cover": fingerprint(cover)}, indent=1) + "\n")
        print(f"recorded {record}")
        return 0
    printed = json.loads(record.read_text())
    build = PRINT / slug / "build"
    problems = []
    for name, pdf in (("interior", build / f"{slug}.pdf"), ("cover", build / "cover.pdf")):
        built = fingerprint(pdf)
        found = compare(name, printed[name], built)
        problems += found
        if not found:
            print(f"{name}: all {len(built)} pages match the printed book" if len(built) > 1 else f"{name}: matches the printed book")
    for p in problems:
        print("  -", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
