// Draws the Five-Day app's icons and iPhone launch pictures into books/five-day-plan/app/, and the opening moment into its src/page.html.
// Run after changing the mark: NODE_PATH=$(npm root -g) node tools/app-icons.mjs   (needs playwright)
import { createRequire } from "node:module"; import path from "node:path"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../books/five-day-plan/app");
// The 3D book, five pages, one for each reading day (tools/app-book.py makes it).
const BOOK = "data:image/png;base64," + fs.readFileSync(path.resolve(OUT, "../art/book.png"), "base64");
const book = (size, css) => `<img src="${BOOK}" width="${size}" height="${size}" style="display:block;${css}">`;
const icon = (size, scale = 1) => book(size, `transform:scale(${scale});filter:drop-shadow(0 ${size * .035}px ${size * .035}px rgba(4,14,60,.42))`);
// iPhones by width and pixel ratio only: iOS 27 misreads device-height (WebKit bug 326500).
export const PHONES = [[375, 812, 3], [375, 667, 2], [390, 844, 3], [393, 852, 3], [402, 874, 3], [414, 896, 2], [414, 896, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3]];
const b = await chromium.launch();
async function shot(w, h, dpr, body, bg, name) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); await p.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden;background:${bg}}</style>${body}`); await p.screenshot({ path: path.join(OUT, name) }); await p.close(); }
const deep = "linear-gradient(180deg,#0a1026,#112a68 50%,#2454cd)", fade = "linear-gradient(180deg,#0a0a0b,#0b1222 50%,#10234a)";
for (const s of [180, 192, 512]) await shot(s, s, 1, icon(s), deep, `icon-${s}.png`);
await shot(512, 512, 1, icon(512, .8), deep, "icon-maskable.png"); // Android cuts its own shape out of this one
for (const [w, h, d] of PHONES) await shot(w, h, d, book(250, "opacity:.16"), fade, `launch-${w}-${d}x.png`);
// The opening moment, written into src/page.html: the faint book of the launch picture, then the same book opening from its spine.
const p = await b.newPage(), small = await p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 640; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, 640, 640); return c.toDataURL("image/webp", .86); }, BOOK);
await b.close();
const PAGE = path.resolve(OUT, "../src/page.html"), html = fs.readFileSync(PAGE, "utf8");
fs.writeFileSync(PAGE, html.replace(/<div class="openm".*?(?=\n<script>document.documentElement.style.setProperty\("--omy")/s, () => `<div class="openm" aria-hidden="true"><style>.omb i{background-image:url(${small})}</style><div class="omb"><i></i><i></i></div></div>`));
console.log("opening picture", small.length, "bytes");
