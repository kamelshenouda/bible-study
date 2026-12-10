"""Builds the shaded-relief map images for a map study (e.g. books/paul/assets/).
Elevation: AWS Terrain Tiles (Terrarium format, open data; sources include SRTM and ETOPO1, see
https://registry.opendata.aws/terrain-tiles/). Web Mercator tiles, so the image lines up with
the Mercator coordinates in data/basemap.json (x = longitude, y = -mercator latitude, in degrees).
Usage: python3 tools/relief.py books/paul
       python3 tools/relief.py books/jesus Z X0 X1 Y0 Y1 NAME [EXAG]
         (tile columns X0..X1 and rows Y0..Y1 at zoom Z; writes NAME-dark.webp and NAME-light.webp)
Needs numpy and pillow; caches tiles in /tmp/terrarium. Prints the image extent for basemap.json.
Water is what is at or below sea level and joined to the edge of the image (the open sea), so
inland basins below sea level, like the Jordan valley, stay land; lakes are drawn on top as SVG."""
import sys, os, json, math, urllib.request
import numpy as np
from PIL import Image
book = sys.argv[1]
if len(sys.argv) > 2:
    Z, X0, X1, Y0, Y1 = map(int, sys.argv[2:7]); NAME = sys.argv[7]; EXAG = float(sys.argv[8]) if len(sys.argv) > 8 else 2.2
else:
    Z, X0, X1, Y0, Y1, NAME, EXAG = 7, 67, 78, 45, 53, "relief", 2.2   # Paul: lon 8.44..42.19, lat 27.06..47.99
cache = "/tmp/terrarium"; os.makedirs(cache, exist_ok=True)
n = 2 ** Z
M = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256, 3))
for i, x in enumerate(range(X0, X1 + 1)):
    for j, y in enumerate(range(Y0, Y1 + 1)):
        f = f"{cache}/{Z}-{x}-{y}.png"
        if not os.path.exists(f):
            urllib.request.urlretrieve(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png", f)
        M[j*256:(j+1)*256, i*256:(i+1)*256] = np.asarray(Image.open(f).convert("RGB"), float)
E = M[..., 0] * 256 + M[..., 1] + M[..., 2] / 256 - 32768
deg = lambda t: np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * t / n))))
lat_mid = deg((Y0 + Y1 + 1) / 2)
px = 40075016.7 * math.cos(math.radians(lat_mid)) / (n * 256)   # metres per pixel
gy, gx = np.gradient(E, px)
az, alt = np.radians(315), np.radians(40)
slope = np.arctan(np.hypot(gx, gy) * EXAG); aspect = np.arctan2(-gx, gy)
hs = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)[..., None]
# open sea: low ground joined to the image edge
low = E <= 0
sea = np.zeros_like(low)
try:
    from scipy import ndimage
    lab, _ = ndimage.label(low)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sea = np.isin(lab, list(edge))
except ImportError:
    sea = low
land = ~sea
os.makedirs(f"{book}/assets", exist_ok=True)
def save(lo, hi, name):
    rgb = np.clip(np.array(lo) + (np.array(hi) - np.array(lo)) * hs, 0, 255).astype(np.uint8)
    a = np.where(land, 255, 0).astype(np.uint8)
    Image.fromarray(np.dstack([rgb, a]), "RGBA").save(f"{book}/assets/{name}", quality=82, method=6)
save([10, 14, 24], [70, 86, 112], f"{NAME}-dark.webp")
save([186, 196, 212], [252, 252, 253], f"{NAME}-light.webp")
mdeg = lambda t: np.degrees(np.pi * (1 - 2 * t / n))
ext = {"x0": X0 / n * 360 - 180, "x1": (X1 + 1) / n * 360 - 180, "y0": -float(mdeg(Y0)), "y1": -float(mdeg(Y1 + 1))}
print(json.dumps(ext))
