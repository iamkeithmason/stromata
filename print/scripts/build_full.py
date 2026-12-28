"""Typeset a print edition's interior (5 x 8 in).

A title is either one work in books (settings "books": On the Priesthood, a dialogue) or several works, each with
its own opener, headnote and extras (settings "works": The Fathers on Education).

Usage: python3 print/scripts/build_full.py <slug> [--source=auto|db|files]
Reads print/<slug>/ (settings and base text) and the apparatus through edition.py.
Output: print/<slug>/build/<slug>.pdf
"""
import json
import math
import pathlib
import re
import subprocess
import unicodedata
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import PRINT, from_argv  # noqa: E402
from scripture import Finder, sort_key, APOCRYPHA  # noqa: E402

ED = from_argv()
SET = ED.settings
SPEAKERS = tuple(SET.get("speakers", []))
PAGE_REF = re.compile(r"\b(see page \d+|p\. \d+, note|see p\. \d+|page \d+\))")
FLAG = r" \placeholder{Editor: this points to a page in the 1889 volume. Reword before printing.}"
flag_count = 0
_CORR = ED.apparatus("corrections")
FIXES = _CORR["fixes"]
EDITOR_NOTES = _CORR.get("editor_notes", {})
XREFS = _CORR.get("xrefs", [])
XREF_OK = _CORR.get("xref_ok", [])
xrefs_applied = set()
ISBN = SET.get("isbn")
FIND = Finder()
SREFS = []   # (book, chapter, first verse, verses, label)
fixes_applied = set()


def note_italics(t):
    """Italics inside a note, a headnote or a timeline row are written *...*."""
    return re.sub(r"\*([^*]+)\*", r"\\textit{\1}", t)


def fix_greek(t):
    t = unicodedata.normalize("NFD", t)
    for a, b, *_ in FIXES:
        a_n = unicodedata.normalize("NFD", a)
        if a_n in t:
            t = t.replace(a_n, unicodedata.normalize("NFD", b))
            fixes_applied.add(a)
    t = unicodedata.normalize("NFC", t)
    for key, note in EDITOR_NOTES.items():
        if key in t:
            t = t + " " + note
    return t


def esc(s):
    for a, b in [("\\", r"\textbackslash{}"), ("&", r"\&"), ("%", r"\%"), ("$", r"\$"),
                 ("#", r"\#"), ("_", r"\_"), ("{", r"\{"), ("}", r"\}")]:
        s = s.replace(a, b)
    return s.replace("'", "’")


def split_segs(segs, breaks, speech_starts):
    markers = [(b, "break") for b in breaks] + [(s, "speech") for s in speech_starts]
    out = [("first", [])]
    for seg in segs:
        if "t" not in seg:
            out[-1][1].append(seg)
            continue
        text = seg["t"]
        while True:
            hits = []
            for m, k in markers:
                pos = text.find(m)
                if pos > 0 or (pos == 0 and (out[-1][1] or len(out) > 1)):
                    if pos == 0 and not out[-1][1]:
                        continue
                    hits.append((pos, m, k))
            if not hits:
                break
            pos, m, kind = min(hits)
            if text[:pos].strip():
                out[-1][1].append({"t": text[:pos]})
            out.append((kind, []))
            text = text[pos:]
            markers = [x for x in markers if x[0] != m]
        if text:
            out[-1][1].append({"t": text})
    return out


def render(segs, dropcap=False, secnum=None):
    global flag_count
    parts = []
    segs = [s for s in segs if not ("t" in s and not s["t"].strip() and not parts)]
    for i, seg in enumerate(segs):
        if dropcap and i == 0 and sum(len(x.get("t", x.get("sc", "")).split()) for x in segs) < 40:
            # A short opening line (Book IV): keep the drop cap, and pad the paragraph to the cap's three
            # lines with empty lines, so the speech that follows starts below the capital, not beside it.
            first = (seg.get("sc") or seg["t"]).strip()
            word, _, rest = first.partition(" ")
            tail = "".join(x.get("t", x.get("sc", "")) for x in segs[1:])
            chars = len(first) + len(tail)
            pad = max(0, 3 - math.ceil(chars / 62))   # about 62 characters fit beside a three-line cap
            ante = r",ante=\secnum{" + str(secnum) + "}" if secnum else ""
            parts.append(r"\lettrine[lines=3,lhang=0.05,findent=0.3em,nindent=0.2em" + ante + "]{" + esc(word[0]) +
                         "}{" + esc(word[1:].lower() if "sc" in seg else word[1:]) + "}" + (" " + esc(rest) if rest else ""))
            for s2 in segs[1:]:
                parts.append(esc(s2["t"]) if "t" in s2 else r"\textsc{" + esc(s2.get("sc", "").lower()) + "}")
            parts.append(r"\\\mbox{}" * pad)
            return re.sub(r" {2,}", " ", "".join(parts).strip())
        if dropcap and i == 0:
            ante = r",ante=\secnum{" + str(secnum) + "}" if secnum else ""
            if "sc" in seg:
                word, rest = seg["sc"].strip(), ""
            else:
                text = seg["t"].lstrip()
                word, _, rest = text.partition(" ")
                rest = " " + rest
            parts.append(r"\lettrine[lines=3,lhang=0.05,findent=0.3em,nindent=0.2em" + ante + "]{" + esc(word[0]) +
                         "}{" + esc(word[1:]) + "}" + esc(rest))
            continue
        if "t" in seg:
            txt = seg["t"]
            for a, b_, *_ in XREFS:   # page references in running text (Stephens's introduction)
                if a in txt:
                    txt = txt.replace(a, b_); xrefs_applied.add(a)
            parts.append(esc(txt))
        elif "sc" in seg:
            parts.append(r"\textsc{" + esc(seg["sc"].lower()) + "}")
        elif "i" in seg:
            parts.append(r"\textit{" + esc(seg["i"]) + "}")
        elif "sup" in seg:   # 1659 contractions kept as printed: Esq^rs, w^ch, S^t
            parts.append(r"\textsuperscript{" + esc(seg["sup"]) + "}")
        elif "fn" in seg:
            while parts and parts[-1].endswith(" "):
                parts[-1] = parts[-1].rstrip()
            fn = seg["fn"]
            for a, b_, *_ in XREFS:   # 1889 page cross-references, reworded in square brackets
                if a in fn:
                    fn = fn.replace(a, b_); xrefs_applied.add(a)
            flag = ""
            if PAGE_REF.search(fn) and not any(k in fn for k in XREF_OK):
                flag = FLAG
                flag_count += 1
            label = ""
            refs = FIND(seg["fn"].replace("*", ""))
            if refs:   # scripture index: one label per note, every reference in it points there
                label = rf"\label{{sref{len(SREFS)}}}"
                key = f"sref{len(SREFS)}"
                SREFS.extend((*r, key) for r in refs)
            parts.append(r"\footnote{" + label + note_italics(esc(fix_greek(fn))) + flag + "}")   # label first: a note that breaks across pages is indexed where it starts
    return re.sub(r" {2,}", " ", "".join(parts).strip())


def book_tex(P, E):
    """The running text of a book or work: its paragraphs `P`, laid out by the editor's layer `E`."""
    breaks, starts = E["breaks"], E.get("speech_starts", [])
    open_q, open_used = E.get("open_quote", []), set()
    ends = set(E.get("speech_ends_before_paragraph", []))
    speech_paras = set(E.get("speech_paragraphs", []))
    blocks, in_speech = [], False
    for idx, para in enumerate(P):
        if "heading" in para:   # a chapter heading inside a work (Augustine): number and title, set by \chapterhead
            blocks.append({"kind": "heading", "num": para.get("num", ""), "title": para["heading"]})
            continue
        if idx in ends:
            in_speech = False
        segs = [dict(s) for s in para["segs"]]
        while segs and "t" in segs[0] and not segs[0]["t"].strip():
            segs = segs[1:]
        speaker = None
        if (len(segs) > 1 and "sc" in segs[0] and segs[0]["sc"].strip() in SPEAKERS
                and "t" in segs[1] and segs[1]["t"].lstrip().startswith(":")):
            speaker = segs[0]["sc"].strip()
            segs = [{"t": segs[1]["t"].lstrip()[1:].lstrip()}] + segs[2:]
        for j, (kind, sub) in enumerate(split_segs(segs, breaks, starts)):
            if j > 0 and sub and "t" in sub[0]:   # a new paragraph inside a quoted address opens with a quotation mark
                hit = next((q for q in open_q if sub[0]["t"].startswith(q)), None)
                if hit:
                    sub[0] = {"t": "“" + sub[0]["t"]}
                    open_used.add(hit)
            if kind == "speech":
                in_speech = True
            sp = in_speech or idx in speech_paras
            blocks.append({"kind": "speech" if sp else "narr", "section": para["section"] if j == 0 else None,
                           "speaker": speaker if j == 0 else None,
                           "starts_speech": kind == "speech" or (idx in speech_paras and j == 0),
                           "segs": sub})
    if set(open_q) - open_used:
        sys.exit(f"open_quote markers not at a paragraph start: {sorted(set(open_q) - open_used)[:3]}")
    out, prev = [], None
    # Where a book opens with a short line of narration that introduces a speech (Book IV), the line is
    # set plain, like a speaker label, and the drop cap goes on the first words spoken.
    def words(bl):
        return sum(len(x.get("t", x.get("sc", "")).split()) for x in bl["segs"])
    h0 = next(k for k, b in enumerate(blocks) if b["kind"] != "heading")   # the first block of text
    dc = h0 + (1 if len(blocks) > h0 + 1 and words(blocks[h0]) < 40 and blocks[h0 + 1]["kind"] == "speech" else 0)
    for k, b in enumerate(blocks):
        if b["kind"] == "heading":
            out.append(r"\chapterhead{" + esc(b["num"]) + "}{" + esc(b["title"]) + "}")
            continue
        lines = []
        if b["kind"] == "speech" and prev != "speech":
            lines.append(r"\begin{speech}")
        if b["kind"] != "speech" and prev == "speech":
            lines.append(r"\end{speech}")
        if b["speaker"]:
            lines.append(r"\speaker{" + b["speaker"] + "}")
        first = k == dc
        flush = b["starts_speech"] or b["speaker"] or k <= dc or blocks[k - 1]["kind"] == "heading"
        tex = render(b["segs"], dropcap=first, secnum=b["section"] if first else None)
        if k < dc:   # the lead-in line before a speech-opening drop cap: small caps on its first word
            tex = re.sub(r"^\\textsc\{([^}]*)\}", r"\\textsc{\1}", tex)
            tex += r"\par\vspace{0.25\baselineskip}"
        if b["section"] and not first:
            lead = r"\noindent\secnum{" + str(b["section"]) + "}" + ("" if flush else r"\hspace*{\parindent}")
        else:
            lead = r"\noindent " if flush else ""
        lines.append(lead + tex)
        out.append("\n".join(lines))
        prev = b["kind"]
    if prev == "speech":
        out.append(r"\end{speech}")
    used = sum(1 for _ in breaks)
    return "\n\n".join(out), len(blocks), used


def inline(t):
    t = re.sub(r"\*([^*]+)\*", r"\\textit{\1}", t)
    return t.replace("W. R. W.", "W.\\,R.\\,W.")


def marked(p):
    """A paragraph of the editor's own prose: *italic*, and {fn:...} footnotes."""
    return inline(re.sub(r"\\\{fn:(.+?)\\\}", lambda m: r"\footnote{" + inline(m.group(1)) + "}", esc(p)))


def preface_tex():
    """The editor's preface: paragraphs split on blank lines,
    *italic*, and {fn:...} footnotes. Signed as Keith wrote it."""
    raw = ED.apparatus("preface")["text"].strip()
    paras = []
    for i, p in enumerate(raw.split("\n\n")):
        paras.append((r"\noindent " if i == 0 else "") + marked(p.strip()))
    sig = (r"\par\vspace{1.2\baselineskip}\begin{flushright}"
           r"{\addfontfeatures{LetterSpace=6}\textsc{" + SET["signature"]["name"].lower() + r"}}\\[2pt]"
           r"{\itshape\small " + SET["signature"]["place_date"] + r"}\end{flushright}")
    return "\n\n".join(paras) + "\n" + sig


def intro_tex():
    """The introduction: the editor's ({"text": ...}, written like the preface, ## for a heading, unsigned),
    or the translator's own (paragraphs of segments, like the text)."""
    global flag_count
    P = ED.apparatus("introduction")
    if isinstance(P, dict):
        paras = []
        for i, p in enumerate(P["text"].strip().split("\n\n")):
            p = p.strip()
            if p.startswith("## "):
                paras.append(r"\introhead{" + esc(p[3:].strip()).lower() + "}")
                continue
            after_head = bool(paras) and paras[-1].startswith(r"\introhead")
            paras.append((r"\noindent " if i == 0 or after_head else "") + marked(p))
        return "\n\n".join(paras)
    paras = []
    for i, p in enumerate(P):
        t = render(p["segs"])
        if PAGE_REF.search(t):
            t = PAGE_REF.sub(lambda m: m.group(0) + r"\placeholder{Editor: 1889 page reference, reword.}", t)
            flag_count += 1
        paras.append((r"\noindent " if i == 0 else "") + t)
    return "\n\n".join(paras)


def timeline_tex():
    T = ED.apparatus("timeline")
    rows = []
    for row in T["rows"]:
        year, text = row[0], note_italics(esc(row[1]))
        for work in SET.get("timeline_italics", []):
            text = text.replace(work, r"\textit{" + work + "}")
        if len(row) > 2:
            tag = r"{\addfontfeatures{LetterSpace=6}\textsc{" + row[3].lower() + r"}}\newline "
            rows.append(r"\rowcolor{black!7}" + rf"\textit{{{year}}} & {tag}{text} \\[1.6pt]")
        else:
            rows.append(rf"\textit{{{year}}} & {text} \\[1.6pt]")
    title = T.get("toc", "a timeline")
    return (r"\addcontentsline{toc}{chapter}{" + title + r"}\thispagestyle{opener}\begin{center}{\addfontfeatures{LetterSpace=10}\textsc{" + title + r"}}\\[0.06in]\rule{0.55in}{0.4pt}\end{center}\vspace{0.04in}"
            "\n" + r"{\footnotesize\setlength{\tabcolsep}{4pt}\renewcommand{\arraystretch}{1.0}"
            r"\noindent\begin{tabular}{@{}>{\raggedleft\arraybackslash}p{0.56in}>{\raggedright\arraybackslash}p{2.96in}@{}}"
            "\n" + "\n".join(rows) + "\n" + r"\end{tabular}\par}")


def map_tex():
    M = ED.apparatus("map")
    return (r"\addcontentsline{toc}{chapter}{" + M["title"].lower() + r"}\thispagestyle{opener}\begin{center}{\addfontfeatures{LetterSpace=10}\textsc{"
            + M["title"].lower() + r"}}\\[0.08in]\rule{0.55in}{0.4pt}\end{center}\vspace{0.25in}"
            "\n" + r"\noindent\input{map.tex}\par\vspace{0.12in}"
            "\n" + r"{\footnotesize\itshape\noindent " + esc(SET.get("map_caption") or M["caption"]) + r"\par}")


def study_tex():
    raw = ED.apparatus("questions")["text"].strip()
    out, items = [], []

    def flush():
        if items:
            out.append(r"\begin{enumerate}[leftmargin=1.4em,itemsep=0.45\baselineskip,topsep=0.3\baselineskip,label=\footnotesize\arabic*.]"
                       + "".join(r"\item " + i for i in items) + r"\end{enumerate}")
            items.clear()
    for block in raw.split("\n\n"):
        block = block.strip()
        if block.startswith("# "):
            flush()
            out.append(r"\par\needspace{7\baselineskip}\vspace{0.7\baselineskip}\noindent{\addfontfeatures{LetterSpace=8}\textsc{"
                       + block[2:].lower() + r"}}\par\nopagebreak")
        elif not out:
            out.append(r"\noindent\textit{" + esc(block) + r"}\par")
        else:
            items.append(esc(block))
    flush()
    return r"{\interlinepenalty=10000" + "\n".join(out) + "}"   # keep each question whole on one page


def frontispiece_tex():
    F = ED.apparatus("frontispiece")
    lines, gap = [], ""
    for line in F["lines"]:   # an empty line is a small gap
        if not line:
            gap = r"[0.08in]"
            continue
        lines.append((r"\\" + gap + " " if lines else "") + esc(line))
        gap = ""
    return (r"\includegraphics[width=1.25in]{@@ASSETS@@/" + F["image"] + r"}\\[0.35in]" "\n"
            r"{\itshape\small " + "\n".join(lines) + "}")


def copyright_tex():
    return "\n".join(p + r"\par" + "\n" + r"\smallskip" for p in SET["copyright_tex"])


def title_page_tex():
    G = {"top": 0.75, "below_subtitle": 0.5, "below_translators": 0.06, **SET.get("title_page", {})}   # gaps, inches
    authors = SET["author"] if isinstance(SET["author"], list) else [SET["author"]]
    names = r"\\[0.05in]""\n".join(r"{\small\addfontfeatures{LetterSpace=6}\textsc{" + a.lower() + "}}" for a in authors)
    translators, preface_by, editor = SET["credits_tex"]
    return (rf"\vspace*{{{G['top']}in}}" "\n" r"\begin{center}" "\n" + names + r"\\[0.4in]" "\n"
            r"{\huge " + SET["title"] + r"}\\[0.15in]" "\n"
            r"{\itshape " + SET.get("subtitle_tex", SET.get("subtitle", "")) + rf"}}\\[{G['below_subtitle']}in]" "\n"
            r"{\small " + translators + rf"}}\\[{G['below_translators']}in]" "\n"
            r"{\small " + preface_by + r"}\\[0.03in]" "\n"
            r"{\small " + editor + r"}\\")


VL = "\uE000"   # marks a verse line break inside a segment, until after escaping
VE = "\uE001"   # marks the end of a verse quotation inside a paragraph ({"verse_end": true})


def endnotes_tex(X):
    """A translator's own endnotes (Evelyn's Notes upon some Passages): small type, verse quotations line by line."""
    out = []
    for q in X:
        segs = [{"t": VE} if g.get("verse_end") else dict(g) for g in q["segs"]]
        for g in segs:
            for k in ("t", "i"):
                if k in g:
                    g[k] = re.sub(r"[ \t]*\n[ \t]*", VL, g[k])
        tex = render(segs).strip()
        tex = re.sub(r"\s*" + VL + r"\s*", r"\\par\\noindent\\hspace*{2em}", tex)
        tex = re.sub(r"\s*" + VE + r"\s*", r"\\par\\noindent ", tex)   # verse_end: the prose resumes, flush left
        if tex.startswith(r"\par"):
            tex = tex[len(r"\par"):]
        out.append(r"\noindent " + tex + r"\par\vspace{0.5\baselineskip}")
    return r"{\small\setlength{\parindent}{0pt}" + "\n".join(out) + "}"


def letter_tex(L):
    """A prefatory letter kept in the appendix (Evelyn's epistle dedicatory): heading, salutation, paragraphs, subscription."""
    out, first = [], True
    for q in L:
        k = q.get("kind", "p")
        tex = render(q["segs"], dropcap=(k == "p" and first)).strip()   # the letter's first paragraph takes the drop cap, as a work's does
        if k == "head":
            out.append(r"\begin{center}\small " + tex + r"\end{center}\vspace{0.3\baselineskip}")
        elif k == "opener":
            out.append(r"\noindent " + tex + r"\par")
        elif k == "closer":
            out.append(r"\vspace{0.4\baselineskip}\begin{flushright}" + tex + r"\end{flushright}")
        elif k == "epigraph":
            out.append(r"\vspace{0.6\baselineskip}\begin{center}\small " + tex + r"\end{center}")
        else:
            out.append((r"\noindent " if first else "") + tex + r"\par")
            first = False
    return "\n".join(out)


def verse_tex(V):
    """A short poem (Evelyn's epitaph on his son): heading, then the lines centred as a block."""
    head = [render(q["segs"]).strip() for q in V if q.get("kind") == "head"]
    lines = [render(q["segs"]).strip() for q in V if q.get("kind") != "head"]
    out = r"\vspace*{0.3in}\begin{center}\small " + " ".join(head) + r"\end{center}\vspace{0.4\baselineskip}" if head else ""
    return out + r"\begin{center}\itshape " + "\\\\\n".join(lines) + r"\end{center}"


def work_tex(w):
    """One work of several: opener, headnote, the translator's front matter, the text, and what follows it."""
    slug, intro = w["text_slug"], ED.apparatus("introduction")
    headnote = re.sub(r"\b([A-Z]\.) (?=[A-Z])", r"\1~", intro["headnotes"][slug])   # keep W.~H. Fremantle together
    out = [r"\work{" + w["toc"] + "}{" + w["author"] + "}{" + w["opener"] + "}{" + w["running_head"] + "}\n"
           r"\headnote{" + note_italics(headnote) + "}\n"]
    P = [q for q in ED.work(slug) if q.get("kind", "p") == "p"]   # Evelyn's 1659 head and FINIS give way to the opener
    last = None
    for q in P:   # a section number goes in the margin once, at the section's first paragraph (Basil's run to several)
        if q.get("section") is not None:
            if q["section"] == last:
                q["section"] = None
            else:
                last = q["section"]
    if w.get("summary_first"):   # the translator's argument, set small before the text (Jerome)
        out.append(r"\summary{" + render(P[0]["segs"]) + "}\n")
        P = P[1:]
    if w.get("notice"):   # a translator's introductory notice (Augustine)
        out.append(r"\notice{introductory notice}{" + r"\par ".join(render(q["segs"]) for q in ED.work(slug, "notice")) + "}\n")
    if w.get("outline"):   # a translator's outline, one hanging item per section (Basil)
        out.append(r"\notice{outline}{" + r"\par".join(r"\noindent\hangindent=1em\hangafter=1 " + note_italics(esc(x))
                                                       for x in ED.text(w["outline"])) + "}\n")
    tex, nblocks, nbreaks = book_tex(P, ED.text(w["edits"]) if w.get("edits") else {"breaks": []})
    stats.append((w["toc"], nblocks, nbreaks))
    chapters = ["".join(out) + tex]
    for extra in w.get("after", []):
        if extra.get("names"):   # a short glossary of names (Basil's classical authors)
            body = r"{\small\setlength{\parskip}{0.15\baselineskip}" + "\n".join(
                r"\noindent\hangindent=1em\hangafter=1 {\addfontfeatures{LetterSpace=4}\textsc{" + esc(e[0]).lower()
                + r"}}\enspace " + note_italics(esc(e[1])) + r"\par" for e in intro["names"]) + "}"
        else:
            body = endnotes_tex([q for q in ED.work(slug, extra["part"]) if q.get("kind") in ("p", "q")])
        chapters.append(r"\book{" + extra["toc"] + "}\n" + body)
    return chapters


def appendix_tex():
    """Front matter of a work's first edition, reprinted at the back (Evelyn's dedication, epitaph, To the Reader)."""
    A = SET.get("appendix")
    if not A:
        return ""
    setters = {"letter": letter_tex, "verse": verse_tex}
    return ("\n\n\\cleardoublepage\n" + r"\book{" + A["heading"] + "}\n"
            + "\n\\clearpage\n".join(setters[how](ED.work(A["text_slug"], part)) for part, how in A["parts"]))


def index_tex(pages=None):
    r"""Scripture index. First passes use \pageref; the final pass uses page numbers read from the .aux,
    so a verse cited twice on one page is listed once."""
    groups = {}
    for book, ch, first, vs, key in SREFS:
        groups.setdefault((book, ch, first, vs), []).append(key)
    lines, current, apocrypha_done = [], None, False
    for (book, ch, first, vs) in sorted(groups, key=sort_key):
        if book in APOCRYPHA and not apocrypha_done:
            lines.append(r"\par\vspace{0.4\baselineskip}{\scriptsize\itshape Apocrypha}\par")
            apocrypha_done = True
        if book != current:
            lines.append(r"\par\vspace{0.35\baselineskip}\noindent{\addfontfeatures{LetterSpace=6}\textsc{"
                         + book.lower() + r"}}\par\nopagebreak")
            current = book
        keys = groups[(book, ch, first, vs)]
        if pages:
            seen = []
            for k in keys:
                pg = pages.get(k, "?")
                if pg not in seen:
                    seen.append(pg)
            refs = ", ".join(seen)
        else:
            refs = ", ".join(rf"\pageref{{{k}}}" for k in keys)
        lines.append(rf"\noindent {ch}:{vs}\dotfill {refs}\par")
    return (r"{\footnotesize\setlength{\parindent}{0pt}\setlength{\columnsep}{0.3in}\begin{multicols}{2}"
            + "\n".join(lines) + r"\end{multicols}}")


books = []
stats = []
for w in SET.get("works", []):
    books += work_tex(w)
for n in range(1, len(SET.get("books", [])) + 1):
    tex, nblocks, nbreaks = book_tex(ED.book(n), ED.text(f"book{n}-edits.json"))
    stats.append((n, nblocks, nbreaks))
    books.append(r"\book{" + SET["books"][n - 1]["heading"] + "}\n" + tex)
BODY = "\n\n\\cleardoublepage\n".join(books) + appendix_tex()

TEX = r"""\documentclass[11pt,twoside,openright]{book}
\usepackage[paperwidth=5in,paperheight=8in,inner=0.72in,outer=0.62in,top=0.68in,bottom=0.8in,
  headsep=0.2in,footskip=0.38in]{geometry}
\usepackage{fontspec}
\setmainfont{EBGaramond}[
  Path=@@FONTS@@/, Extension=.otf,
  UprightFont=*-Regular, ItalicFont=*-Italic,
  BoldFont=*-SemiBold, BoldItalicFont=*-SemiBoldItalic,
  Numbers=OldStyle, Ligatures={Common,TeX}]
\usepackage[protrusion=true,expansion=false]{microtype}
\hyphenpenalty=300 \exhyphenpenalty=300 \doublehyphendemerits=100000 \finalhyphendemerits=50000 \brokenpenalty=10000 \emergencystretch=0.6em
\newcommand{\cleartoevenpage}{\clearpage\ifodd\value{page}\hbox{}\thispagestyle{empty}\newpage\fi}
\usepackage{lettrine}
\usepackage{fancyhdr}
\usepackage{emptypage}
\usepackage[hang]{footmisc}\setlength{\footnotemargin}{1em}
\usepackage[table]{xcolor}
\usepackage{graphicx}
\usepackage{tikz}
\usepackage{array}
\usepackage{multicol}
\usepackage{enumitem}
\usepackage{needspace}
\linespread{1.08}
\setlength{\parindent}{1.1em}
\setlength{\parskip}{0pt}
\raggedbottom@@HYPHENMIN@@
\setlength{\footnotesep}{0.85\baselineskip}
\renewcommand{\footnotelayout}{\footnotesize}
\widowpenalty=1000 \clubpenalty=1000 \emergencystretch=1.5em \tolerance=1500
\frenchspacing
\newcommand{\secnum}[1]{\llap{\footnotesize\color{black!70}#1\hspace{0.85em}}}
\newcommand{\speaker}[1]{\par\vspace{0.5\baselineskip}\noindent{\addfontfeatures{LetterSpace=8}\textsc{\MakeLowercase{#1}}}\par\nopagebreak}
\newenvironment{speech}{\par\vspace{0.35\baselineskip}\begingroup\leftskip=1.6em}{\par\endgroup\vspace{0.35\baselineskip}}
\definecolor{mapink}{HTML}{1E2D3D}\definecolor{mapmute}{HTML}{61697A}
\newcommand{\placeholder}[1]{{\color{black!55}\itshape[#1]}}
\setlength{\DefaultFindent}{0.1em}

\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\newcommand{\runninghead}{}
\fancyhead[LE]{\footnotesize\thepage\hspace{1.1em}\addfontfeatures{LetterSpace=6}\textsc{@@TITLELC@@}}
\fancyhead[RO]{\footnotesize\addfontfeatures{LetterSpace=6}\textsc{\runninghead}\hspace{1.1em}\thepage}
\fancypagestyle{opener}{\fancyhf{}\fancyfoot[C]{\footnotesize\thepage}}
\newcommand{\opener}[1]{\thispagestyle{opener}\vspace*{0.55in}\begin{center}{\addfontfeatures{LetterSpace=10}\textsc{#1}}\\[0.1in]\rule{0.55in}{0.4pt}\end{center}\vspace{0.35in}}
\newcommand{\work}[4]{\renewcommand{\runninghead}{#4}\setcounter{footnote}{0}\addcontentsline{toc}{chapter}{#1}\thispagestyle{opener}\vspace*{0.55in}\begin{center}{\footnotesize\addfontfeatures{LetterSpace=6}\textsc{#2}}\\[0.08in]{\addfontfeatures{LetterSpace=10}\textsc{#3}}\\[0.1in]\rule{0.55in}{0.4pt}\end{center}\vspace{0.35in}}
\newcommand{\chapterhead}[2]{\setcounter{footnote}{0}\par\needspace{6\baselineskip}\vspace{1.1\baselineskip}\begin{center}{\footnotesize\addfontfeatures{LetterSpace=6}\textsc{chapter #1}}\\[0.04in]{\small\itshape #2\par}\end{center}\vspace{0.4\baselineskip}\nopagebreak}
\newcommand{\introhead}[1]{\par\vspace{0.9\baselineskip}\noindent{\addfontfeatures{LetterSpace=8}\textsc{#1}}\par\nopagebreak\vspace{0.3\baselineskip}\nopagebreak}
\newcommand{\headnote}[1]{{\small\itshape\noindent #1\par}\vspace{0.6\baselineskip}}
\newcommand{\notice}[2]{\begin{center}{\footnotesize\addfontfeatures{LetterSpace=6}\textsc{#1}}\end{center}\vspace{0.1\baselineskip}{\small\setlength{\parindent}{1em}\noindent #2\par}\vspace{0.6\baselineskip}\begin{center}\rule{0.3in}{0.4pt}\end{center}\vspace{0.2\baselineskip}}
\newcommand{\summary}[1]{{\small\noindent #1\par}\vspace{0.8\baselineskip}}
\newcommand{\book}[1]{\renewcommand{\runninghead}{#1}\setcounter{footnote}{0}\addcontentsline{toc}{chapter}{#1}\opener{#1}}
\makeatletter
\renewcommand*\l@chapter[2]{\par\noindent{\addfontfeatures{LetterSpace=6}\textsc{#1}}\nobreak\leaders\hbox to 0.9em{\hss.\hss}\hfill\nobreak\hbox to 2em{\hfil#2}\par\vspace{3pt}}
\newcommand{\tocgap}{\addtocontents{toc}{\protect\vspace{9pt}}}
\newcommand{\contentspage}{\opener{contents}{\small\@starttoc{toc}}}
\makeatother

\begin{document}
\frontmatter
\pagestyle{empty}
\vspace*{1.4in}
\begin{center}{\addfontfeatures{LetterSpace=8}\textsc{@@TITLELC@@}}\end{center}
\clearpage

\vspace*{\fill}
\begin{center}
@@FRONTISPIECE@@
\end{center}
\vspace*{\fill}\vspace*{0.3in}
\cleardoublepage

@@TITLEPAGE@@
\vfill
\includegraphics[width=0.55in]{@@ASSETS@@/mark-print-black.pdf}\\[0.12in]
{\footnotesize\addfontfeatures{LetterSpace=6}\textsc{the stromata}}
\end{center}
\clearpage

\vspace*{\fill}
{\scriptsize\raggedright
@@COPYRIGHT@@
@@ISBNLINE@@
\smallskip
Set in EB Garamond.\par@@PROOFLINE@@}
\cleardoublepage

\contentspage
\cleardoublepage

\pagestyle{fancy}
\book{preface}
""" + preface_tex() + r"""
\cleardoublepage

\book{introduction}
""" + intro_tex() + r"""
\cleartoevenpage
""" + timeline_tex() + r"""
\clearpage
""" + map_tex() + r"""

\tocgap
\mainmatter
""" + BODY + r"""

\cleardoublepage
\tocgap
\book{questions for reading}
""" + study_tex() + r"""

\cleardoublepage
\book{index of scripture}
@@INDEX@@

\cleardoublepage   % end on an even page, as printers count in leaves
\end{document}
"""

out = ED.build
out.mkdir(exist_ok=True)
# Refuse to build if a quotation in the editor's apparatus is not word for word in the book it is attributed to.
import check_apparatus  # noqa: E402
if check_apparatus.check(ED):
    sys.exit("build stopped: fix the apparatus check above first")
import mapgen  # noqa: E402  the map is drawn fresh from the apparatus each build
mapgen.main(ED.apparatus("map"), out)
# Keith, 1 Dec 2026: no word broken with fewer than four letters either side. On the Priesthood was printed before that.
hyphen_min = "\n" + rf"\lefthyphenmin={SET['hyphen_min']} \righthyphenmin={SET['hyphen_min']}" if SET.get("hyphen_min") else ""
for name, value in {"FRONTISPIECE": frontispiece_tex(), "COPYRIGHT": copyright_tex(), "TITLEPAGE": title_page_tex(),
                    "TITLELC": SET["title"].lower(), "HYPHENMIN": hyphen_min}.items():
    TEX = TEX.replace(f"@@{name}@@", value)
TEX = TEX.replace("@@ASSETS@@", str(PRINT / "assets"))
TEX = TEX.replace("@@FONTS@@", str(PRINT / "fonts"))
TEX = TEX.replace("@@ISBNLINE@@", (r"ISBN " + ISBN + r"\par") if ISBN else r"\placeholder{ISBN}\par")
TEX = TEX.replace("@@PROOFLINE@@", "" if ISBN else "\n" + r"\smallskip" + "\n" + r"\placeholder{Proof interior. Not for sale.}\par")


def run(tex):
    (out / f"{ED.slug}.tex").write_text(tex, encoding="utf-8")
    return subprocess.run(["xelatex", "-interaction=nonstopmode", "-halt-on-error", f"{ED.slug}.tex"],
                          cwd=out, capture_output=True, text=True)


for _ in range(2):   # first passes: index by \pageref, so labels settle
    r = run(TEX.replace("@@INDEX@@", index_tex()))
aux = (out / f"{ED.slug}.aux").read_text(encoding="utf-8", errors="ignore")
PAGES = dict(re.findall(r"\\newlabel\{(sref\d+)\}\{\{[^}]*\}\{([^}]*)\}", aux))
r = run(TEX.replace("@@INDEX@@", index_tex(PAGES)))   # final pass: real numbers, duplicates on one page merged
if r.returncode:
    sys.exit("xelatex failed:\n" + r.stdout[-3000:])
made = int(re.search(r"Output written on .*?\((\d+) pages", r.stdout.replace("\n", "")).group(1))
print(ED.report())
print(f"{made} pages" + ("" if made == SET["pages"] else f", but edition.json says {SET['pages']}: the cover's spine follows that number"))
print("scripture references indexed:", len(SREFS), "in", len(PAGES), "notes")
print("greek fixes applied:", len(fixes_applied), "of", len(FIXES), "| cross-references reworded:", len(xrefs_applied), "of", len(XREFS))
print("books (n, blocks, breaks):", stats, "| page-reference flags:", flag_count)
