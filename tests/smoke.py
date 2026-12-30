"""Smoke test: the hub and every live study load with no errors in English and Arabic, dark and light, desktop and mobile.
Run after `node tools/build.mjs`.  Needs: pip install playwright && playwright install chromium
Screenshots go to tests/out/ (gitignored) so you can look at them."""
import asyncio, json, os, sys, threading, functools, http.server, socketserver
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST, OUT = ROOT / "dist", ROOT / "tests" / "out"
CHROME = os.environ.get("CHROME")  # optional path to a Chrome binary

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=str(DIST))
    s = socketserver.TCPServer(("127.0.0.1", 0), h); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f"http://127.0.0.1:{s.server_address[1]}"

def pages():
    yield "hub", "/"
    for d in sorted((ROOT / "books").iterdir()):
        cfg = d / "book.json"
        if cfg.exists():  # every built study, live or still in planning; a map opens on the maps page
            home = json.loads(cfg.read_text()).get("in")
            yield d.name, f"/{home}/?map={d.name}" if home else f"/{d.name}/"

async def main():
    if not (DIST / "index.html").exists(): sys.exit("Build first: node tools/build.mjs")
    OUT.mkdir(parents=True, exist_ok=True)
    srv, base = serve(); failed = 0
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": CHROME} if CHROME else {}), args=["--no-sandbox"])
        for name, path in pages():
            for vp, size in [("desktop", (1280, 900)), ("mobile", (390, 844))]:
                pg = await b.new_page(viewport={"width": size[0], "height": size[1]}); errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
                pg.on("response", lambda r: errs.append(f"{r.status} {r.url}") if r.status >= 400 and "favicon" not in r.url and r.url.startswith(base) else None)
                await pg.goto(base + path); await pg.wait_for_timeout(1500)
                await pg.screenshot(path=str(OUT / f"{name}-{vp}-en-dark.png"))
                await pg.locator("#lang").click(); await pg.wait_for_timeout(800)
                rtl = await pg.evaluate("document.documentElement.dir") == "rtl"
                await pg.screenshot(path=str(OUT / f"{name}-{vp}-ar-dark.png"))
                await pg.locator("#theme").click(); await pg.wait_for_timeout(600)
                await pg.screenshot(path=str(OUT / f"{name}-{vp}-ar-light.png"))
                ok = not errs and rtl
                failed += not ok
                print(f"{'ok  ' if ok else 'FAIL'} {name:8} {vp:7} rtl={rtl} errors={errs[:3]}")
                await pg.close()
        await b.close()
    srv.shutdown()
    print("all good" if not failed else f"{failed} failed"); sys.exit(1 if failed else 0)

asyncio.run(main())
