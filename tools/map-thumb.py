"""Builds a map's small picture for the selector on /maps/: its relief with one part's real route drawn on it.
Usage: python3 tools/map-thumb.py paul j2     (book, part id)  → books/paul/assets/thumb-dark.webp and thumb-light.webp
Needs: pip install pillow"""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw

book, part = sys.argv[1:3]
D = Path(__file__).resolve().parent.parent / "books" / book
load = lambda f: json.loads((D / "data" / f).read_text())
places, base = load("places.json"), load("basemap.json")
R = next((l for l in base.get("layers", []) if l["name"] == "relief"), None) or {"name": "relief", **base["relief"]}
my = lambda lat: -math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))
pts = [(places[s["p"]]["lon"], my(places[s["p"]]["lat"])) for s in next(p for p in load("parts.json") if p["id"] == part)["stops"]]
xs, ys = zip(*pts)
side = max(max(xs) - min(xs), max(ys) - min(ys)) * 1.35
x0, y0 = (min(xs) + max(xs) - side) / 2, (min(ys) + max(ys) - side) / 2
N, S = 132, 4  # 44 px shown, 3x; drawn 4x larger, then smoothed
for theme, bg, line in (("dark", "#0b1222", "#7AF5E6"), ("light", "#eef3fb", "#0978be")):
    im = Image.open(D / "assets" / f"{R['name']}-{theme}.webp").convert("RGBA")
    k = im.width / (R["x1"] - R["x0"])
    box = [(x0 - R["x0"]) * k, (y0 - R["y0"]) * k, (x0 + side - R["x0"]) * k, (y0 + side - R["y0"]) * k]
    out = Image.new("RGBA", (N * S, N * S), bg)
    out.alpha_composite(im.crop([round(v) for v in box]).resize((N * S, N * S), Image.LANCZOS))
    q = [((x - x0) / side * N * S, (y - y0) / side * N * S) for x, y in pts]
    d = ImageDraw.Draw(out)
    d.line(q, fill=line, width=5 * S, joint="curve")
    for x, y in q: d.ellipse([x - 2.5 * S, y - 2.5 * S, x + 2.5 * S, y + 2.5 * S], fill=line)
    out.resize((N, N), Image.LANCZOS).convert("RGB").save(D / "assets" / f"thumb-{theme}.webp", quality=88)
