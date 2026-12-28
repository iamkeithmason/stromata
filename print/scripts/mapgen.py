"""Stromata print-edition maps: one projection and one engraved style for every book.

Each title supplies its `map` apparatus (frame, places, routes, regions, seas). This script draws the
coastline from Natural Earth (public domain) as a vector PDF, plus a small locator inset of the
whole Mediterranean with the book's frame marked, and writes a TikZ snippet that sets the labels
in the book's own fonts. So every map in the series shares its look and its larger context, while
each book frames only the places it needs.

Usage: python3 print/scripts/mapgen.py <slug>  ->  map.pdf, map-inset.pdf, map.tex in the title's build folder
(build_full.py calls main() on every build).
"""
import json
import math
import pathlib
import subprocess
import sys

DATA = pathlib.Path(__file__).resolve().parent.parent / "mapdata"
OUT = None   # the title's build folder, set by main()

INK = "#1E2D3D"
SEA_HATCH = "#1E2D3D"
INSET_FRAME = {"lon": [-10.0, 46.0], "lat": [29.5, 47.5]}   # the whole Roman Mediterranean, same for every book


def load(name):
    return json.loads((DATA / f"{name}.geojson").read_text())["features"]


def rings(geom):
    t, c = geom["type"], geom["coordinates"]
    if t == "Polygon":
        return c
    if t == "MultiPolygon":
        return [r for poly in c for r in poly]
    if t == "LineString":
        return [c]
    if t == "MultiLineString":
        return c
    return []


class Proj:
    """Equirectangular, scaled by the cosine of the frame's middle latitude: true enough at these scales."""

    def __init__(self, frame, width_pt):
        (self.lon0, self.lon1), (self.lat0, self.lat1) = frame["lon"], frame["lat"]
        self.k = math.cos(math.radians((self.lat0 + self.lat1) / 2))
        self.s = width_pt / ((self.lon1 - self.lon0) * self.k)
        self.w = width_pt
        self.h = (self.lat1 - self.lat0) * self.s

    def xy(self, lon, lat):  # SVG coordinates (y down)
        return (lon - self.lon0) * self.k * self.s, (self.lat1 - lat) * self.s

    def visible(self, ring, pad=2.0):
        xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
        return not (max(xs) < self.lon0 - pad or min(xs) > self.lon1 + pad or
                    max(ys) < self.lat0 - pad or min(ys) > self.lat1 + pad)

    def path(self, ring, close=True):
        pts = [self.xy(x, y) for x, y in ring]
        d = "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts)
        return d + (" Z" if close else "")


def svg_map(frame, width_pt, inset=False, mark=None):
    P = Proj(frame, width_pt)
    land = [P.path(r) for f in load("ne_50m_land") for r in rings(f["geometry"]) if P.visible(r)]
    lakes = [P.path(r) for f in load("ne_50m_lakes") for r in rings(f["geometry"]) if P.visible(r)]
    rivers = []
    if not inset:
        for f in load("ne_50m_rivers_lake_centerlines"):
            if f["properties"].get("scalerank", 9) <= 4:
                rivers += [P.path(r, close=False) for r in rings(f["geometry"]) if P.visible(r)]
    if inset:
        hatch, coast, landfill = 0.0, 0.3, "#FFFFFF"
    else:
        hatch, coast, landfill = 0.28, 0.55, "#FFFFFF"
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{P.w:.2f}pt" height="{P.h:.2f}pt" '
             f'viewBox="0 0 {P.w:.2f} {P.h:.2f}">',
             '<defs>',
             f'<clipPath id="c"><rect x="0" y="0" width="{P.w:.2f}" height="{P.h:.2f}"/></clipPath>',
             f'<pattern id="sea" width="8" height="1.9" patternUnits="userSpaceOnUse">'
             f'<line x1="0" y1="0.95" x2="8" y2="0.95" stroke="{SEA_HATCH}" stroke-width="{hatch}" stroke-opacity="0.45"/></pattern>',
             '</defs>', '<g clip-path="url(#c)">']
    if inset:
        parts.append(f'<rect width="{P.w:.2f}" height="{P.h:.2f}" fill="{INK}" fill-opacity="0.10"/>')
    else:
        parts.append(f'<rect width="{P.w:.2f}" height="{P.h:.2f}" fill="url(#sea)"/>')
    parts.append(f'<path d="{" ".join(land)}" fill="{landfill}" fill-rule="evenodd" stroke="{INK}" '
                 f'stroke-width="{coast}" stroke-linejoin="round"/>')
    if lakes:
        fill = f'{INK}" fill-opacity="0.10' if inset else "url(#sea)"
        parts.append(f'<path d="{" ".join(lakes)}" fill="{fill}" stroke="{INK}" stroke-width="{coast * 0.7}"/>')
    if rivers:
        parts.append(f'<path d="{" ".join(rivers)}" fill="none" stroke="{INK}" stroke-opacity="0.55" '
                     f'stroke-width="0.35" stroke-linecap="round"/>')
    if mark:  # the book's frame, drawn on the inset
        (a0, a1), (b0, b1) = mark["lon"], mark["lat"]
        x0, y0 = P.xy(a0, b1); x1, y1 = P.xy(a1, b0)
        parts.append(f'<rect x="{x0:.2f}" y="{y0:.2f}" width="{x1 - x0:.2f}" height="{y1 - y0:.2f}" '
                     f'fill="none" stroke="{INK}" stroke-width="0.9"/>')
    parts.append('</g>')
    parts.append(f'<rect x="0" y="0" width="{P.w:.2f}" height="{P.h:.2f}" fill="none" stroke="{INK}" '
                 f'stroke-width="{0.5 if inset else 0.8}"/>')
    parts.append('</svg>')
    return "\n".join(parts), P


def to_pdf(svg_text, name):
    p = OUT / f"{name}.svg"
    p.write_text(svg_text)
    subprocess.run(["rsvg-convert", "-f", "pdf", str(p), "-o", str(OUT / f"{name}.pdf")], check=True)
    return OUT / f"{name}.pdf"


def tex_snippet(spec, P, inset_w_in):
    """TikZ overlay in inches, origin bottom-left of the map. Labels use the book's fonts."""
    def pos(lon, lat):
        x, y = P.xy(lon, lat)
        return x / 72, (P.h - y) / 72
    W, H = P.w / 72, P.h / 72
    by_name = {p["name"]: p for p in spec["places"]}
    anchors = {"n": "south", "s": "north", "e": "west", "w": "east"}
    shift = {"n": (0, 0.035), "s": (0, -0.035), "e": (0.045, 0), "w": (-0.045, 0)}
    L = [r"\begin{tikzpicture}[x=1in,y=1in]",
         rf"\node[anchor=south west,inner sep=0] at (0,0) {{\includegraphics[width={W:.3f}in]{{@@BUILD@@/map.pdf}}}};"]
    for r in spec.get("routes", []):
        pts = [pos(by_name[s]["lon"], by_name[s]["lat"]) for s in r["stops"]]
        style = "dash pattern=on 2.2pt off 1.6pt" if r["style"] == "exile" else "dash pattern=on 0.6pt off 1.6pt"
        L.append(rf"\draw[mapink, line width=0.7pt, {style}] " + " -- ".join(f"({x:.3f},{y:.3f})" for x, y in pts) + ";")
        if r.get("label"):
            segs = list(zip(pts, pts[1:]))   # label the longest stage, where there is room
            (xa, ya), (xb, yb) = max(segs, key=lambda ab: (ab[0][0] - ab[1][0]) ** 2 + (ab[0][1] - ab[1][1]) ** 2)
            mx, my = (xa + xb) / 2, (ya + yb) / 2
            L.append(rf"\node[mapink, font=\scriptsize\itshape, fill=white, inner sep=0.6pt] at ({mx:.3f},{my:.3f}) {{{r['label']}}};")
    for reg in spec.get("regions", []):
        x, y = pos(reg["lon"], reg["lat"])
        L.append(rf"\node[mapmute, font=\fontsize{{6.5}}{{7}}\selectfont\addfontfeatures{{LetterSpace=18}}] at ({x:.3f},{y:.3f}) {{\textsc{{{reg['name'].lower()}}}}};")
    for sea in spec.get("seas", []):
        x, y = pos(sea["lon"], sea["lat"])
        L.append(rf"\node[mapink, font=\footnotesize\itshape, fill=white, inner sep=1pt] at ({x:.3f},{y:.3f}) {{{sea['name']}}};")
    for p in spec["places"]:
        x, y = pos(p["lon"], p["lat"])
        minor = p.get("minor", False)
        dot = rf"\draw[mapink, fill=white, line width=0.5pt] ({x:.3f},{y:.3f}) circle (0.9pt);" if minor \
            else rf"\fill[mapink] ({x:.3f},{y:.3f}) circle (1.35pt);"
        L.append(dot)
        d = p.get("label", "e"); dx, dy = shift[d]
        font = r"\scriptsize" if minor else r"\footnotesize"
        L.append(rf"\node[mapink, anchor={anchors[d]}, font={font}, fill=white, fill opacity=0.8, text opacity=1, inner sep=0.8pt] at ({x + dx:.3f},{y + dy:.3f}) {{{p['name']}}};")
    # inset, bottom left, over the sea
    if spec.get("inset", True):   # a map that already shows the whole Mediterranean needs no locator
        L.append(rf"\node[anchor=south west, inner sep=0] at (0.07,0.07) {{\includegraphics[width={inset_w_in:.3f}in]{{@@BUILD@@/map-inset.pdf}}}};")
    L.append(r"\end{tikzpicture}")
    return "\n".join(L)


def main(spec, out, width_in=3.66, inset_w_in=1.15):
    """Draw the map described by `spec` (the `map` apparatus) into the folder `out`."""
    global OUT
    OUT = pathlib.Path(out)
    OUT.mkdir(exist_ok=True)
    svg, P = svg_map(spec["frame"], width_in * 72)
    to_pdf(svg, "map")
    isvg, _ = svg_map(INSET_FRAME, inset_w_in * 72, inset=True, mark=spec["frame"])
    to_pdf(isvg, "map-inset")
    (OUT / "map.tex").write_text(tex_snippet(spec, P, inset_w_in).replace("@@BUILD@@", str(OUT)))
    print(f"map {P.w / 72:.2f} x {P.h / 72:.2f} in")


if __name__ == "__main__":
    sys.path.insert(0, str(pathlib.Path(__file__).parent))
    from edition import from_argv
    ED = from_argv()
    main(ED.apparatus("map"), ED.build)
