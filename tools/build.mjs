// Builds every book in books/*/book.json into dist/<slug>/index.html, and the hub into dist/index.html.
// Usage: node tools/build.mjs            (all books)
//        node tools/build.mjs daniel     (one book)
import fs from "node:fs";
import path from "node:path";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIST = path.join(ROOT, "dist");
const read = p => fs.readFileSync(p, "utf8");
const json = p => JSON.parse(read(p));

function buildBook(dir) {
  const cfg = json(path.join(dir, "book.json"));
  const p = cfg.page, f = rel => path.join(dir, rel);
  let script = "";
  for (const [name, file] of Object.entries(p.globals || {})) script += `const ${name}=${JSON.stringify(json(f(file)))};\n`;
  for (const file of p.scripts || []) script += read(f(file));
  for (const [target, file] of Object.entries(p.assign || {})) script += `${target}=${JSON.stringify(json(f(file)))};\n`;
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

const only = process.argv[2];
const books = fs.readdirSync(path.join(ROOT, "books")).filter(d => fs.existsSync(path.join(ROOT, "books", d, "book.json")));
const cfgs = [];
for (const d of books) {
  const dir = path.join(ROOT, "books", d);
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
