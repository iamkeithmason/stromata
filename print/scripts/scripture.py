"""Find scripture references in Stephens's notes (his form: "2 Cor. xi. 9", "John xxi. 15–17",
"Ib. xvi. 3") and order them for an index. Used by build_full.py."""
import re

# (pattern, full name, testament order). Order follows the English Bible, Apocrypha between the Testaments.
BOOKS = [
    ("Gen", "Genesis"), ("Ex|Exod", "Exodus"), ("Lev", "Leviticus"), ("Numb|Num", "Numbers"),
    ("Deut", "Deuteronomy"), ("Josh", "Joshua"), ("Judg", "Judges"), ("Ruth", "Ruth"),
    ("1 Sam", "1 Samuel"), ("2 Sam", "2 Samuel"), ("1 Kings", "1 Kings"), ("2 Kings", "2 Kings"),
    ("1 Chron", "1 Chronicles"), ("2 Chron", "2 Chronicles"), ("Ezra", "Ezra"), ("Neh", "Nehemiah"),
    ("Esth", "Esther"), ("Job", "Job"), ("Ps|Psalm", "Psalms"), ("Prov|Proverbs", "Proverbs"),
    ("Eccles|Eccl", "Ecclesiastes"), ("Song", "Song of Songs"), ("Is|Isa", "Isaiah"), ("Jer", "Jeremiah"),
    ("Lam", "Lamentations"), ("Ezek|Ez", "Ezekiel"), ("Dan", "Daniel"), ("Hos", "Hosea"), ("Joel", "Joel"),
    ("Amos", "Amos"), ("Obad", "Obadiah"), ("Jonah", "Jonah"), ("Mic", "Micah"), ("Nah", "Nahum"),
    ("Hab", "Habakkuk"), ("Zeph", "Zephaniah"), ("Hag", "Haggai"), ("Zech", "Zechariah"), ("Mal", "Malachi"),
    ("Wisd", "Wisdom"), ("Ecclus", "Ecclesiasticus"),
    ("Matt", "Matthew"), ("Mark", "Mark"), ("Luke", "Luke"), ("John", "John"), ("Acts", "Acts"),
    ("Rom", "Romans"), ("1 Cor", "1 Corinthians"), ("2 Cor", "2 Corinthians"), ("Gal", "Galatians"),
    ("Ephes|Eph", "Ephesians"), ("Philipp|Phil", "Philippians"), ("Col", "Colossians"),
    ("1 Thess", "1 Thessalonians"), ("2 Thess", "2 Thessalonians"), ("1 Tim", "1 Timothy"),
    ("2 Tim", "2 Timothy"), ("Titus", "Titus"), ("Philem", "Philemon"), ("Hebrews|Heb", "Hebrews"),
    ("James", "James"), ("1 Peter|1 Pet", "1 Peter"), ("2 Peter|2 Pet", "2 Peter"), ("1 John", "1 John"),
    ("Jude", "Jude"), ("Rev", "Revelation"),
]
APOCRYPHA = {"Wisdom", "Ecclesiasticus"}
ORDER = {full: i for i, (_, full) in enumerate(BOOKS)}
_alts = sorted(((alt, full) for pat, full in BOOKS for alt in pat.split("|")), key=lambda a: -len(a[0]))
_ALT = {a: f for a, f in _alts}
REF = re.compile(r"(?<![A-Za-z])(" + "|".join(re.escape(a) for a, _ in _alts) + r"|Ib)\.?\s+([ivxlc]+)\.\s*(\d+(?:\s*[–-]\s*\d+)?(?:,\s*\d+(?:\s*[–-]\s*\d+)?)*)")


def roman(s):
    v = {"i": 1, "v": 5, "x": 10, "l": 50, "c": 100}
    n = 0
    for a, b in zip(s, s[1:] + " "):
        n += -v[a] if b in v and v[b] > v[a] else v[a]
    return n


class Finder:
    def __init__(self):
        self.last = None

    def __call__(self, text):
        out = []
        for m in REF.finditer(text):
            tok, ch, vs = m.group(1), m.group(2), m.group(3)
            book = self.last if tok == "Ib" else _ALT[tok]
            if not book:
                continue
            self.last = book
            vs = re.sub(r"\s+", "", vs).replace("-", "–").replace(",", ", ")
            first = int(re.match(r"\d+", vs).group())
            out.append((book, roman(ch), first, vs))
        return out


def sort_key(e):
    book, ch, first, vs = e
    return (ORDER[book], ch, first, vs)
