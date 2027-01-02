"""Full-wrap KDP paperback cover, styled after the Stromata site's BookCover.

Geometry follows KDP's formula: width = bleed + back + spine + front + bleed, height = bleed +
trim + bleed, with a cream-paper spine of pages x 0.0025 in.
Colours and type come from the site (lib/tradition-colors.ts, app/globals.css, public/fonts).
Usage: python3 print/scripts/build_cover.py <slug>
All copy comes from print/<slug>/edition.json; set "pages" there to the interior's final count first.
Writes cover.pdf (print) and cover-guides.pdf (with trim/spine/safe/barcode guides) to print/<slug>/build/.
"""
import pathlib
import subprocess
import sys

import qrcode

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import PRINT, Edition  # noqa: E402

if len(sys.argv) != 2:
    sys.exit("usage: python3 print/scripts/build_cover.py <slug>")
ED = Edition(sys.argv[1], source="files")   # the cover uses settings only, no apparatus
SET, COVER = ED.settings, ED.settings["cover"]
OUT = ED.build
FONTS = EBG = str(PRINT / "fonts") + "/"
ORNAMENT = PRINT / "assets" / COVER["ornament"]   # the site's genre ornament, --cover-ornament gold
MARK = PRINT / "assets" / "mark-small-cream.pdf"   # publisher's mark, small cut (lib/brand/mark.ts), --on-dark-soft
MARK_INK = PRINT / "assets" / "mark-print-ink.pdf"   # print cut in --ink, for the back-cover imprint

AUTHORS = COVER["author"] if isinstance(COVER["author"], list) else [COVER["author"]]   # one line or two

PAGES = SET["pages"]
TRIM_W, TRIM_H, BLEED = 5.0, 8.0, 0.125
SPINE = round(PAGES * 0.0025, 4)                  # cream paper
W = BLEED + TRIM_W + SPINE + TRIM_W + BLEED
H = BLEED + TRIM_H + BLEED
BACK_X0, SPINE_X0 = BLEED, BLEED + TRIM_W
FRONT_X0 = SPINE_X0 + SPINE
TOP, BOTTOM = BLEED + TRIM_H, BLEED

ISBN = SET.get("isbn")   # None leaves the barcode box blank
BAR_W, BAR_H = 2.0, 1.2   # inches; KDP recommends 2 x 1.2 and accepts down to 1.4 x 0.8
BAR_X1, BAR_Y0 = SPINE_X0 - 0.57, BOTTOM + 0.60   # right edge and foot, on the panel's margins (KDP: >= 0.25 in from spine and trim)

# QR code: ink on the cream panel, as the site's ink-on-vellum.
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=20, border=0)
qr.add_data(COVER["url"])
qr.make(fit=True)
OUT.mkdir(exist_ok=True)
qr.make_image(fill_color=(30, 45, 61), back_color=(245, 240, 230)).save(OUT / "qr.png")


def make_barcode(isbn):
    """EAN-13 for the ISBN, black on white as KDP requires, as a vector PDF. Tick "my cover
    includes a barcode" in KDP when uploading, or KDP will print its own over the corner."""
    import barcode
    from barcode.writer import SVGWriter
    digits = isbn.replace("-", "").replace(" ", "")
    code = barcode.get("isbn13", digits, writer=SVGWriter())
    svg = code.save(str(OUT / "barcode"), options={"module_width": 0.33, "module_height": 14.0,
                    "font_size": 9, "text_distance": 4.5, "quiet_zone": 2.5, "background": "white"})
    subprocess.run(["rsvg-convert", "-f", "pdf", svg, "-o", str(OUT / "barcode.pdf")], check=True)
    return str(OUT / "barcode.pdf")


# "barcode": false leaves the box clear, for KDP to print its own (a free KDP ISBN)
BARCODE = make_barcode(ISBN) if ISBN and COVER.get("barcode", True) else None


def tex(guides: bool) -> str:
    g = ""
    if guides:
        g = rf"""
  % guides (preview only)
  \draw[cyan, line width=0.4pt] ({BACK_X0},{BOTTOM}) rectangle ({FRONT_X0 + TRIM_W},{TOP});
  \draw[cyan, line width=0.4pt] ({SPINE_X0},0) -- ({SPINE_X0},{H}) ({FRONT_X0},0) -- ({FRONT_X0},{H});
  \draw[magenta, dashed, line width=0.3pt] ({BACK_X0 + 0.125},{BOTTOM + 0.125}) rectangle ({SPINE_X0 - 0.125},{TOP - 0.125});
  \draw[magenta, dashed, line width=0.3pt] ({FRONT_X0 + 0.125},{BOTTOM + 0.125}) rectangle ({FRONT_X0 + TRIM_W - 0.125},{TOP - 0.125});
  \draw[yellow!80!black, line width=0.6pt] ({BAR_X1 - BAR_W},{BAR_Y0}) rectangle ({BAR_X1},{BAR_Y0 + BAR_H});
  \node[yellow!60!black, font=\tiny, align=center] at ({BAR_X1 - BAR_W/2},{BAR_Y0 + BAR_H/2}) {{our barcode\\(KDP: tick ``cover includes a barcode'')}};
"""
    blurb = "\n\n".join(COVER["blurb_tex"])
    if len(AUTHORS) > 1:   # a second line of authors, where a single author has the dates
        second_line = (r"\node[inksoft, font=\fontsize{14}{16}\selectfont\addfontfeatures{Letters=SmallCaps, LetterSpace=8}]" "\n"
                       rf"    at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 2.90}) {{{AUTHORS[1]}}};")
    else:
        second_line = (r"\node[inkmute, font=\itshape\fontsize{12}{14}\selectfont]" "\n"
                       rf"    at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 2.88}) {{{COVER['dates']}}};")
    hyphen_min = rf"\lefthyphenmin={SET['hyphen_min']} \righthyphenmin={SET['hyphen_min']}" "\n" if SET.get("hyphen_min") else ""
    barcode_tex = ""
    if BARCODE:
        barcode_tex = (
            rf"  \fill[white] ({BAR_X1 - BAR_W},{BAR_Y0}) rectangle ({BAR_X1},{BAR_Y0 + BAR_H});" "\n"
            rf"  \node[inner sep=0, anchor=south] at ({BAR_X1 - BAR_W/2},{BAR_Y0 + 0.07}) {{\includegraphics[width={BAR_W - 0.3:.2f}in, height={BAR_H - 0.32:.2f}in, keepaspectratio]{{{BARCODE}}}}};" "\n"
            rf"  \node[black, font=\courier\fontsize{{7.5}}{{8}}\selectfont] at ({BAR_X1 - BAR_W/2},{BAR_Y0 + BAR_H - 0.12}) {{ISBN {ISBN}}};")
    return rf"""\documentclass{{article}}
\usepackage[paperwidth={W:.4f}in,paperheight={H:.4f}in,margin=0in]{{geometry}}
\usepackage{{fontspec}}
\usepackage{{tikz}}
\usepackage{{graphicx}}
\usetikzlibrary{{calc}}
\setmainfont{{Junicode-Roman.ttf}}[Path={FONTS}, ItalicFont=Junicode-Italic.ttf, Numbers=OldStyle]
\newfontfamily\fell{{IMFellEnglish-Regular.ttf}}[Path={FONTS}]
\newfontfamily\courier{{CourierPrime-Regular.ttf}}[Path={FONTS}]
\newfontfamily\ebg{{EBGaramond-Regular.otf}}[Path={EBG}]
\definecolor{{ground}}{{HTML}}{{{COVER["ground"]}}}   % lib/tradition-colors.ts
\definecolor{{cream}}{{HTML}}{{F5F0E6}}    % --cover-mid
\definecolor{{ondark}}{{RGB}}{{237,230,221}}     % --on-dark (95%) flattened on the ground
\definecolor{{ondarksoft}}{{RGB}}{{199,181,174}} % --on-dark-soft (70%)
\definecolor{{ondarkrule}}{{RGB}}{{144,111,108}} % cream at 35%, not the site's 18%: fainter rules vanish in print
\definecolor{{ink}}{{HTML}}{{1E2D3D}}
\definecolor{{inksoft}}{{HTML}}{{3D4B5C}}
\definecolor{{inkmute}}{{HTML}}{{61697A}}
\pagestyle{{empty}}
\setlength{{\parindent}}{{0pt}}\frenchspacing
{hyphen_min}\begin{{document}}
\noindent\begin{{tikzpicture}}[x=1in, y=1in, remember picture, overlay, shift={{(current page.south west)}}]
  \fill[ground] (0,0) rectangle ({W},{H});

  % ---------- FRONT ----------
  % top band: Stromata mark left, accession right, cream hairline below
  \node[anchor=west, ondarksoft, font=\fell\fontsize{{9}}{{9}}\selectfont\addfontfeatures{{LetterSpace=24}}]
    at ({FRONT_X0 + 0.42},{TOP - 0.45}) {{STROMATA}};
  \node[anchor=east, ondarksoft, font=\fontsize{{9}}{{9}}\selectfont]
    at ({FRONT_X0 + TRIM_W - 0.42},{TOP - 0.45}) {{{{\ebg №}}\,{{\courier {COVER["accession"]}}}}};
  \draw[ondarkrule, line width=1pt] ({FRONT_X0},{TOP - 0.9}) -- ({FRONT_X0 + TRIM_W + BLEED},{TOP - 0.9});
  % cream panel
  \fill[cream] ({FRONT_X0 + 0.26},{BOTTOM + 1.05}) rectangle ({FRONT_X0 + TRIM_W - 0.26},{TOP - 1.05});
  \node[ink, align=center, text width=3.6in, font=\itshape\fontsize{{34}}{{38}}\selectfont]
    at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 4.75}) {{{COVER["title_tex"]}}};
  % genre ornament in place of the rule, as on the site's covers since 9 Nov 2026 (lib/genres/ornaments.ts)
  \node[inner sep=0] at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 3.80}) {{\includegraphics[width=0.62in]{{{ORNAMENT}}}}};
  \node[inksoft, font=\fontsize{{14}}{{16}}\selectfont\addfontfeatures{{Letters=SmallCaps, LetterSpace=8}}]
    at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 3.20}) {{{AUTHORS[0]}}};
  {second_line}
  \node[inkmute, align=center, font=\fontsize{{10}}{{13}}\selectfont]
    at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 1.55}) {{{COVER["credit_tex"]}}};
  % bottom band: S mark
  \draw[ondarkrule, line width=1pt] ({FRONT_X0},{BOTTOM + 0.9}) -- ({FRONT_X0 + TRIM_W + BLEED},{BOTTOM + 0.9});
  % publisher's mark (small cut), in place of the old S, as on the site since 9 Nov 2026
  \node[inner sep=0] at ({FRONT_X0 + TRIM_W/2},{BOTTOM + 0.45}) {{\includegraphics[width=0.36in]{{{MARK}}}}};

  % ---------- SPINE ----------
  \node[rotate=-90, ondark, font=\itshape\fontsize{{11}}{{11}}\selectfont, anchor=west]
    at ({SPINE_X0 + SPINE/2},{TOP - 0.55}) {{{SET["title"]}\hspace{{0.9em}}{{\upshape\color{{ondarksoft}}\addfontfeatures{{Letters=SmallCaps, LetterSpace=8}}{COVER.get("spine_author", AUTHORS[0])}}}}};
  \node[inner sep=0] at ({SPINE_X0 + SPINE/2},{BOTTOM + 0.45}) {{\includegraphics[width=0.22in]{{{MARK}}}}};

  % ---------- BACK ----------
  \node[anchor=west, ondarksoft, font=\fell\fontsize{{9}}{{9}}\selectfont\addfontfeatures{{LetterSpace=24}}]
    at ({BACK_X0 + 0.42},{TOP - 0.45}) {{STROMATA}};
  \node[anchor=east, ondarksoft, font=\courier\fontsize{{8.5}}{{9}}\selectfont]
    at ({SPINE_X0 - 0.42},{TOP - 0.45}) {{thestromata.com}};
  \draw[ondarkrule, line width=1pt] ({0},{TOP - 0.9}) -- ({SPINE_X0},{TOP - 0.9});
  % cream panel runs off the foot of the back, Penguin-style, so it holds KDP's barcode box
  \fill[cream] ({BACK_X0 + 0.26},0) rectangle ({SPINE_X0 - 0.26},{TOP - 1.05});
  \node[ink, anchor=north west, text width=3.85in, font=\fontsize{{11.5}}{{15.6}}\selectfont, align=justify]
    at ({BACK_X0 + 0.57},{TOP - 1.45}) {{\parskip=0.6em {blurb}}};
  \draw[ink, opacity=0.35, line width=0.5pt] ({BACK_X0 + 0.57},{BOTTOM + 3.45}) -- ({SPINE_X0 - 0.57},{BOTTOM + 3.45});
  \node[anchor=south west, inner sep=0] at ({BACK_X0 + 0.57},{BOTTOM + 2.38})
    {{\includegraphics[width=0.78in]{{qr.png}}}};
  \node[anchor=south west, inksoft, text width=2.75in, font=\fontsize{{9.5}}{{12.5}}\selectfont, inner sep=0]
    at ({BACK_X0 + 1.55},{BOTTOM + 2.41}) {{{COVER.get("online", "Read this text free online")}, beside hundreds of other Christian classics, at\\[3pt]{{\courier\fontsize{{9}}{{11}}\selectfont thestromata.com}}}};
  \draw[ink, opacity=0.35, line width=0.5pt] ({BACK_X0 + 0.57},{BOTTOM + 2.10}) -- ({SPINE_X0 - 0.57},{BOTTOM + 2.10});
  % barcode, bottom right, on the panel's margins (white box, as KDP requires)
{barcode_tex}
  % imprint, bottom left, opposite the barcode: the publisher's mark (print cut) with the name beneath
  \node[anchor=south, inner sep=0] at ({BACK_X0 + 1.20},{BOTTOM + 0.98})
    {{\includegraphics[width=0.72in]{{{MARK_INK}}}}};
  \node[anchor=north, inksoft, font=\fell\fontsize{{8}}{{8}}\selectfont\addfontfeatures{{LetterSpace=20}}]
    at ({BACK_X0 + 1.20},{BOTTOM + 0.90}) {{THE STROMATA}};
{g}
\end{{tikzpicture}}
\end{{document}}
"""


for name, guides in [("cover", False), ("cover-guides", True)]:
    (OUT / f"{name}.tex").write_text(tex(guides), encoding="utf-8")
    for _ in range(2):  # remember picture needs a second pass to place the page anchor
        r = subprocess.run(["xelatex", "-interaction=nonstopmode", "-halt-on-error", f"{name}.tex"],
                           cwd=OUT, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{name}: xelatex failed\n{r.stdout[-3000:]}")
    print(name, "ok")
print(f"spine {SPINE} in; cover {W:.3f} x {H:.3f} in")
