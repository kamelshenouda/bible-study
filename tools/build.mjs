// Builds every book in books/*/book.json into dist/<slug>/index.html, and the hub into dist/index.html.
// The map studies (book.json has "in":"maps") share one page, dist/maps/: each map's data goes to
// dist/maps/<slug>/data.js and the page loads only the map being read.
// Usage: node tools/build.mjs            (all books)
//        node tools/build.mjs daniel     (one book)
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");
const read = p => fs.readFileSync(p, "utf8");
const json = p => JSON.parse(read(p));

// a page's data and settings, as the script that defines them
function dataScript(p, f) {
  let script = "";
  for (const [name, file] of Object.entries(p.globals || {})) script += `const ${name}=${JSON.stringify(json(f(file)))};\n`;
  for (const file of p.scripts || []) script += read(f(file));
  for (const [target, file] of Object.entries(p.assign || {})) script += `${target}=${JSON.stringify(json(f(file)))};\n`;
  return script;
}

// one map of the maps page: dist/maps/<slug>/data.js and its images; returns what the selector shows
function buildMap(slug, out) {
  const dir = path.join(ROOT, "books", slug), f = rel => path.join(dir, rel);
  const { title, titleAr, map, page: p } = json(path.join(dir, "book.json"));
  const names = [...Object.keys(p.globals), "CFG", "EN", "AR"];
  const script = `MAPS[${JSON.stringify(slug)}]=(()=>{\n${dataScript(p, f)}return {${names.join(",")}};})();\n`;
  fs.mkdirSync(path.join(out, slug), { recursive: true });
  fs.writeFileSync(path.join(out, slug, "data.js"), script);
  for (const [name, file] of Object.entries(p.assets || {})) fs.copyFileSync(f(file), path.join(out, slug, name));
  const v = createHash("sha256").update(script).digest("hex").slice(0, 10); // a changed map is never read from an old cache
  console.log(`built map ${slug} → dist/maps/${slug}/data.js (${(script.length / 1024).toFixed(0)} KB)`);
  return { slug, title, titleAr, ...map, v };
}

function buildBook(dir) {
  const cfg = json(path.join(dir, "book.json"));
  const p = cfg.page, f = rel => path.join(dir, rel);
  let script = dataScript(p, f);
  if (cfg.maps) script += `const MAPS={},MAPLIST=${JSON.stringify(cfg.maps.map(s => buildMap(s, path.join(DIST, cfg.slug))))};\n`;
  let app = read(f(p.app));
  for (const [marker, file] of Object.entries(p.inline || {})) app = app.replace(marker, () => read(f(file)).replace(/\n$/, ""));
  script += app;
  const css = (p.css || []).map(c => read(f(c))).join("\n");
  const html = read(f(p.shell)).replace("\n/*@css*/\n", () => css).replace("\n/*@script*/\n", () => script)
    // "%ENV:PUBLIC_X%" in a page becomes the build's PUBLIC_X value as a JSON string ("" if unset).
    // Only PUBLIC_* names: never put a secret in a page.
    .replace(/"%ENV:(PUBLIC_[A-Z0-9_]+)%"/g, (_, k) => JSON.stringify(process.env[k] || ""));
  const out = path.join(DIST, cfg.slug);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "index.html"), html);
  for (const [name, file] of Object.entries(p.assets || {})) fs.copyFileSync(f(file), path.join(out, name));
  // Trial pages are only for previews, never the public site.
  if (process.env.VERCEL_ENV !== "production") for (const [name, file] of Object.entries(p.previewAssets || {})) fs.copyFileSync(f(file), path.join(out, name));
  console.log(`built ${cfg.slug} → dist/${cfg.slug}/index.html (${(html.length / 1024).toFixed(0)} KB)`);
  return cfg;
}

let only = process.argv[2];
const books = fs.readdirSync(path.join(ROOT, "books")).filter(d => fs.existsSync(path.join(ROOT, "books", d, "book.json")));
const cfgs = [];
if (only && books.includes(only)) only = json(path.join(ROOT, "books", only, "book.json")).in || only; // a map is built with its page
for (const d of books) {
  const dir = path.join(ROOT, "books", d);
  if (json(path.join(dir, "book.json")).in) continue;
  if (!only || only === d) cfgs.push(buildBook(dir));
  else cfgs.push(json(path.join(dir, "book.json")));
}
// hub: inject the list of books and the upcoming ideas
const list = cfgs.map(({ page, ...c }) => c).sort((a, b) => a.order - b.order);
const upcoming = json(path.join(ROOT, "hub", "upcoming.json"));
const hub = read(path.join(ROOT, "hub", "index.html")).replace("/*@books*/null", () => JSON.stringify({ books: list, upcoming }));
fs.writeFileSync(path.join(DIST, "index.html"), hub);
console.log("built hub → dist/index.html");
// plain pages: hub/pages/<name>.html → dist/<name>/index.html (privacy, terms)
for (const f of fs.readdirSync(path.join(ROOT, "hub", "pages")).filter(f => f.endsWith(".html"))) {
  const out = path.join(DIST, f.replace(/\.html$/, ""));
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(ROOT, "hub", "pages", f), path.join(out, "index.html"));
  console.log(`built page → dist/${path.basename(out)}/index.html`);
}
