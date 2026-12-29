// Draws the Five-Day app's icons and iPhone launch pictures into books/five-day-plan/app/, and the opening moment into its src/page.html.
// Run after changing the mark: NODE_PATH=$(npm root -g) node tools/app-icons.mjs   (needs playwright)
import { createRequire } from "node:module"; import path from "node:path"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../books/five-day-plan/app");
// Five pages, one for each reading day, standing up from one spine; the fifth, today's, is turning.
// Each: outer edge across and up from the foot of the spine, how much it curves, and its gradient (outer edge to spine).
const LEAVES = [[-362, 40, 64, "o"], [-268, 150, 40, "i"], [362, 40, 64, "o"], [268, 150, 40, "i"], [128, 214, -46, "t"]], X = 512, Y = 800, H = 330;
const leaf = (dx, dy, bend) => { const c = up => `${+(X + dx * .42).toFixed(1)} ${Y - dy * .5 - bend - up}`, x = X + dx, y = Y - dy; return `M${X} ${Y}Q${c(0)} ${x} ${y}V${y - H}Q${c(H)} ${X} ${Y - H}Z`; };
const COLORS = { o: ["#3D6CF2", "#1c3fae"], i: ["#62dcf3", "#2EA8F5", "#2a62dd"], t: ["#ffffff", "#c9fff7", "#7AF5E6"] };
const grad = (id, x1, y1, x2, y2, cs) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${cs.map((c, i) => `<stop offset="${i / (cs.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const defs = `<defs>${LEAVES.map(([dx, , , c], i) => c === "t" ? grad("m" + i, 590, 240, X, Y, COLORS.t) : grad("m" + i, X + dx, 0, X, 0, COLORS[c])).join("")}<filter id="ms" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="22" flood-color="#050b1c" flood-opacity=".45"/></filter></defs>`;
const pages = extra => LEAVES.map((l, i) => `<path d="${leaf(...l)}" fill="url(#m${i})" stroke="url(#m${i})"${extra}/>`).join("");
const PLACE = `transform="translate(-51 -40)scale(1.1)" stroke-width="14" stroke-linejoin="round"`;
const svg = (faint, size, scale = 1) => `<svg viewBox="0 0 1024 1024" width="${size}" height="${size}">${defs}<g transform="translate(512 512)scale(${scale})translate(-512 -512)"><g ${PLACE}${faint ? ' opacity=".16"' : ""}>${pages(faint ? "" : ' filter="url(#ms)"')}</g></g></svg>`;
// The opening moment: the faint pages of the launch picture, and the same pages unfolding over them. Written into src/page.html.
const opening = `<div class="openm" aria-hidden="true"><svg viewBox="0 0 1024 1024" width="250" height="250">${defs.replace(/<filter.*<\/filter>/, "")}<g ${PLACE} opacity=".16">${pages("")}</g><g ${PLACE} class="omd">${pages("")}</g></svg></div>`.replaceAll('"m', '"om').replaceAll("#m", "#om");
// iPhones by width and pixel ratio only: iOS 27 misreads device-height (WebKit bug 326500).
export const PHONES = [[375, 812, 3], [375, 667, 2], [390, 844, 3], [393, 852, 3], [402, 874, 3], [414, 896, 2], [414, 896, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3]];
const b = await chromium.launch();
async function shot(w, h, dpr, body, bg, name) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); await p.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;overflow:hidden;background:${bg}}svg{display:block}</style>${body}`); await p.screenshot({ path: path.join(OUT, name) }); await p.close(); }
const deep = "linear-gradient(180deg,#0b1222,#0f2350 55%,#1b3f9c)", fade = "linear-gradient(180deg,#0a0a0b,#0b1222 50%,#10234a)";
for (const s of [180, 192, 512]) await shot(s, s, 1, svg(false, s), deep, `icon-${s}.png`);
await shot(512, 512, 1, svg(false, 512, .8), deep, "icon-maskable.png"); // Android cuts its own shape out of this one
for (const [w, h, d] of PHONES) await shot(w, h, d, svg(true, 250), fade, `launch-${w}-${d}x.png`);
await b.close();
const PAGE = path.resolve(OUT, "../src/page.html"), html = fs.readFileSync(PAGE, "utf8");
fs.writeFileSync(PAGE, html.replace(/<div class="openm".*?<\/svg><\/div>/s, () => opening));
