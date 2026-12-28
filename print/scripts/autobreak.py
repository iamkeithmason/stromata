"""Propose editorial paragraph breaks for a book (Books II-VI).

Rule: in any paragraph over ~200 words, start a new paragraph at a sentence that opens
with a turning word (But, For, And, Now, Again ...) once the current paragraph has
reached ~110 words; if none comes, break at any sentence once it passes ~210 words.
Never leave a stub under 60 words. Breaks are written as the opening words of the
sentence, so they can be reviewed, moved or deleted by hand.

Usage: python3 -I autobreak.py <bookN-1889.json> <bookN-edits.json> [speech paragraph indexes...]
"""
import json
import re
import sys

src, out = sys.argv[1], sys.argv[2]
speech_paras = [int(x) for x in sys.argv[3:]]
P = json.load(open(src, encoding="utf-8"))

STARTERS = ("But ", "For ", "And ", "Now ", "Again", "Thus ", "Therefore", "Yet ", "If ", "What ",
            "How ", "When ", "Wherefore", "Hence", "Such ", "This ", "These ", "Moreover", "Then ",
            "So ", "Consider", "Why ", "Who ", "Well", "Nay", "Do ", "Dost ", "Seest", "Hear ",
            "Let ", "Since ", "Again,", "Further", "Besides", "Accordingly", "Wherefore,")
ABBREV = {"St", "Ib", "ib", "vol", "p", "pp", "ch", "cf", "viz", "Mr", "Gen", "Exod", "Matt",
          "Rom", "Cor", "Gal", "Eph", "Phil", "Philipp", "Col", "Thess", "Tim", "Heb", "Ps",
          "Prov", "Isa", "Jer", "Ezek", "Dan", "Numb", "Deut", "Sam", "Kings", "Lev", "i.e", "e.g"}
ROMAN = re.compile(r"^[ivxlc]+$")
BOUNDARY = re.compile(r"(?<=[.?!])[”’]?\s+(?=[“‘]?[A-Z])")

full_text = " ".join(s.get("t", "") for p in P for s in p["segs"])


def unique_marker(seg_text, start):
    words = seg_text[start:].split(" ")
    for n in range(5, min(16, len(words)) + 1):
        m = " ".join(words[:n]).rstrip()
        if full_text.count(m) == 1:
            return m
    return None


breaks = []
for idx, para in enumerate(P):
    segs = para["segs"]
    total = sum(len(s.get("t", "").split()) for s in segs)
    if total < 200:
        continue
    words_so_far = 0
    since_break = 0
    for seg in segs:
        if "t" not in seg:
            continue
        text = seg["t"]
        positions = []
        for m in BOUNDARY.finditer(text):
            before = text[:m.start()].rstrip("”’.?!").split(" ")[-1] if text[:m.start()] else ""
            if before in ABBREV or ROMAN.match(before or "x0"):
                continue
            positions.append(m.end())
        # a segment that follows a footnote may itself start a sentence
        if words_so_far and text[:1].isupper():
            positions.insert(0, 0)
        last = 0
        for pos in positions:
            chunk = len(text[last:pos].split())
            since_break += chunk
            done = words_so_far + len(text[:pos].split())
            remaining = total - done
            last = pos
            nxt = text[pos:]
            if remaining < 60 or since_break < 110:
                continue
            if nxt.startswith(STARTERS) or since_break >= 210:
                mk = unique_marker(text, pos)
                if mk:
                    breaks.append(mk)
                    since_break = 0
        since_break += len(text[last:].split())
        words_so_far += len(text.split())

json.dump({
    "_about": "Editorial paragraph breaks proposed by rule (see autobreak.py). The words are "
              "Stephens's 1889 text, untouched. Each entry is the opening of the sentence that "
              "begins a new paragraph; delete or move any you disagree with.",
    "breaks": breaks,
    "speech_starts": [],
    "speech_paragraphs": speech_paras,
    "speech_ends_before_paragraph": [],
}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(out, len(breaks), "breaks")
