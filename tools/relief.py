"""Builds the shaded-relief map images for a map study (e.g. books/paul/assets/).
Elevation: AWS Terrain Tiles (Terrarium format, open data; sources include SRTM and ETOPO1, see
https://registry.opendata.aws/terrain-tiles/). Web Mercator tiles at zoom 7, so the image lines up with
the Mercator coordinates in data/basemap.json (x = longitude, y = -mercator latitude, in degrees).
Usage: python3 tools/relief.py books/paul   (needs numpy and pillow; caches tiles in /tmp/terrarium)"""
import sys, os, json, urllib.request
import numpy as np
from PIL import Image
book = sys.argv[1]
Z, X0, X1, Y0, Y1 = 7, 67, 78, 46, 53          # lon 8.44..42.19, lat 27.06..45.08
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
gy, gx = np.gradient(E, 1200.0)
az, alt = np.radians(315), np.radians(40)
slope = np.arctan(np.hypot(gx, gy) * 2.2); aspect = np.arctan2(-gx, gy)
hs = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)[..., None]
land = E > 0
def save(lo, hi, name):
    rgb = np.clip(np.array(lo) + (np.array(hi) - np.array(lo)) * hs, 0, 255).astype(np.uint8)
    a = np.where(land, 255, 0).astype(np.uint8)
    Image.fromarray(np.dstack([rgb, a]), "RGBA").save(f"{book}/assets/{name}", quality=82, method=6)
save([10, 14, 24], [70, 86, 112], "relief-dark.webp")
save([186, 196, 212], [252, 252, 253], "relief-light.webp")
deg = lambda t: np.degrees(np.pi * (1 - 2 * t / n))
ext = {"x0": X0 / n * 360 - 180, "x1": (X1 + 1) / n * 360 - 180, "y0": -deg(Y0), "y1": -deg(Y1 + 1)}
print(json.dumps(ext))
