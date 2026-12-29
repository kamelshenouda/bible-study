// Draws the Five-Day app's icons and iPhone launch pictures into books/five-day-plan/app/.
// Run after changing the mark: NODE_PATH=$(npm root -g) node tools/app-icons.mjs   (needs playwright)
import { createRequire } from "node:module"; import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../books/five-day-plan/app");
// The open Bible. The same drawing, with the same numbers, opens the app in src/page.html (.openm).
const mark = pages => `<g transform="translate(-51.200 -192)scale(1.100)" fill="none" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"><g stroke="url(#m)" opacity="${pages}"><path d="M512,800 C430,726 310,706 190,728 V500 C290,482 420,496 512,570"/><path d="M512,800 C594,726 714,706 834,728 V500 C734,482 604,496 512,570"/></g><path d="M512,800 V570" stroke="#fff"/></g>`;
const defs = `<defs><linearGradient id="m" gradientUnits="userSpaceOnUse" x1="200" y1="430" x2="830" y2="800"><stop offset="0" stop-color="#7AF5E6"/><stop offset=".5" stop-color="#2EA8F5"/><stop offset="1" stop-color="#3D6CF2"/></linearGradient></defs>`;
const svg = (pages, size, scale = 1) => `<svg viewBox="0 0 1024 1024" width="${size}" height="${size}">${defs}<g transform="translate(512 512)scale(${scale})translate(-512 -512)">${mark(pages)}</g></svg>`;
// iPhones by width and pixel ratio only: iOS 27 misreads device-height (WebKit bug 326500).
export const PHONES = [[375, 812, 3], [375, 667, 2], [390, 844, 3], [393, 852, 3], [402, 874, 3], [414, 896, 2], [414, 896, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3]];
const b = await chromium.launch();
async function shot(w, h, dpr, body, bg, name) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); await p.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden;background:${bg}}svg{display:block}</style>${body}`); await p.screenshot({ path: path.join(OUT, name) }); await p.close(); }
const deep = "linear-gradient(180deg,#0a0a0b,#0b1222 50%,#143063)", fade = "linear-gradient(180deg,#0a0a0b,#0b1222 50%,#10234a)";
for (const s of [180, 192, 512]) await shot(s, s, 1, svg(1, s), deep, `icon-${s}.png`);
await shot(512, 512, 1, svg(1, 512, .8), deep, "icon-maskable.png"); // Android cuts its own shape out of this one
for (const [w, h, d] of PHONES) await shot(w, h, d, svg(.16, 250), fade, `launch-${w}-${d}x.png`);
await b.close();
