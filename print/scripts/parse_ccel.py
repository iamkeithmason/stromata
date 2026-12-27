"""Extract a CCEL NPNF book page into a JSON list of paragraphs with inline footnotes.

Usage: python3 -I parse_ccel.py <page.html> <out.json>
Footnotes are kept inline as {"fn": "..."} segments; small caps as {"sc": "..."}.
"""
import json, re, sys
from bs4 import BeautifulSoup, NavigableString, Tag

src, out = sys.argv[1], sys.argv[2]
soup = BeautifulSoup(open(src, encoding="utf-8", errors="replace").read(), "html.parser")
content = soup.find("div", class_="book-content")


def walk(node, segs):
    for ch in node.children:
        if isinstance(ch, NavigableString):
            segs.append({"t": str(ch)})
        elif isinstance(ch, Tag):
            cls = ch.get("class", [])
            if ch.name == "br":
                segs.append({"t": " "})
                continue
            if ch.name == "span" and "pb" in cls:
                continue  # 1889 page-break marker
            if ch.name == "sup" and "Note" in cls:
                continue  # marker; the note text comes from the mnote span that follows
            if ch.name == "span" and "mnote" in cls:
                fn = ch.find("span", class_="Footnote")
                segs.append({"fn": re.sub(r"\s+", " ", fn.get_text()).strip()})
                continue
            if ch.name == "span" and "c12" in cls:
                segs.append({"sc": ch.get_text()})
                continue
            if ch.name in ("i", "em"):
                segs.append({"i": ch.get_text()})
                continue
            walk(ch, segs)


paras = []
for p in content.find_all("p"):
    cls = p.get("class", [])
    if not ({"c9", "c10"} & set(cls)):
        continue
    segs = []
    walk(p, segs)
    # merge adjacent plain text and normalise whitespace
    merged = []
    for s in segs:
        if "t" in s and merged and "t" in merged[-1]:
            merged[-1]["t"] += s["t"]
        else:
            merged.append(s)
    for s in merged:
        if "t" in s:
            s["t"] = re.sub(r"\s+", " ", s["t"])
    first = merged[0].get("t", "")
    m = re.match(r"^\s*(\d+)\.\s*", first)
    num = None
    if m:
        num = int(m.group(1))
        merged[0]["t"] = first[m.end():]
    paras.append({"section": num, "segs": merged})

json.dump(paras, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(paras), "paragraphs;", sum(1 for p in paras for s in p["segs"] if "fn" in s), "footnotes")
