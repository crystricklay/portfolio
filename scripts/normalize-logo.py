"""Normalise a third-party SVG logo into a safe, monochrome `currentColor` SVG.

Usage: python3 -I scripts/normalize-logo.py <in.svg> <out.svg> [--drop-fill COLOR ...]

- Keeps only geometry elements (svg, g, path, polygon, rect, circle, ellipse) and geometry attributes,
  so scripts, links, styles, images and metadata never reach the site.
- Removes per-element colours; the root gets fill="currentColor" so CSS (2D) and the 3D material decide.
- Drops elements with fill="none" (outline-only strokes) and any fill listed via --drop-fill
  (e.g. a solid background shield that would swallow the emblem in a single colour).
"""
import re
import sys
import xml.etree.ElementTree as ET

SVG_NS = "http://www.w3.org/2000/svg"
KEEP_TAGS = {"svg", "g", "path", "polygon", "rect", "circle", "ellipse"}
KEEP_ATTRS = {"d", "points", "x", "y", "width", "height", "cx", "cy", "r", "rx", "ry", "transform", "viewBox", "fill-rule", "clip-rule"}


def local(tag: str) -> str:
    return tag.split("}")[-1]


def fill_of(el: ET.Element) -> str | None:
    if el.get("fill"):
        return el.get("fill").strip().lower()
    m = re.search(r"fill\s*:\s*([^;]+)", el.get("style", ""))
    return m.group(1).strip().lower() if m else None


def clean(el: ET.Element, drop: set[str]) -> ET.Element | None:
    tag = local(el.tag)
    if tag not in KEEP_TAGS:
        return None
    fill = fill_of(el)
    if tag != "svg" and fill is not None and (fill == "none" or fill in drop):
        return None
    out = ET.Element(f"{{{SVG_NS}}}{tag}", {k: v for k, v in el.attrib.items() if k in KEEP_ATTRS})
    for child in el:
        c = clean(child, drop)
        if c is not None:
            out.append(c)
    if tag == "g" and len(out) == 0:
        return None
    return out


def main() -> None:
    src, dst, *rest = sys.argv[1:]
    drop = {c.lower() for c in rest[rest.index("--drop-fill") + 1 :]} if "--drop-fill" in rest else set()
    raw = open(src, "rb").read()
    # Untrusted input: refuse DTDs outright (no entity expansion of any kind), then parse.
    if re.search(rb"<!(DOCTYPE|ENTITY)", raw, re.IGNORECASE):
        sys.exit(f"refusing {src}: contains a DOCTYPE/ENTITY declaration")
    root = ET.fromstring(raw)
    out = clean(root, drop)
    if out is None:
        sys.exit("not an svg")
    if not out.get("viewBox"):
        w = re.fullmatch(r"\s*([0-9.]+)\s*(px)?\s*", root.get("width") or "")
        h = re.fullmatch(r"\s*([0-9.]+)\s*(px)?\s*", root.get("height") or "")
        if not (w and h):
            sys.exit(f"refusing {src}: no viewBox and no absolute width/height")
        out.set("viewBox", f"0 0 {w.group(1)} {h.group(1)}")
    out.set("fill", "currentColor")
    ET.register_namespace("", SVG_NS)
    ET.ElementTree(out).write(dst, encoding="unicode", xml_declaration=False)
    n = sum(1 for e in out.iter() if local(e.tag) in {"path", "polygon", "rect", "circle", "ellipse"})
    print(f"{dst}: {n} shapes")


if __name__ == "__main__":
    main()
