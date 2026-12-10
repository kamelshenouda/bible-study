// Builds data/basemap.json for a map study: today's countries as SVG paths in Mercator degrees
// (x = longitude, y = -mercator latitude in degrees), plus the extent of the relief images from tools/relief.py.
// Source: Natural Earth admin-0 countries, lakes and rivers (public domain), e.g.
//   curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
// Usage (Paul): node tools/basemap.mjs ne_50m_admin_0_countries.geojson books/paul
// Usage (Jesus, 1:10m, clipped, with lakes, rivers and several relief layers):
//   node tools/basemap.mjs ne_10m_admin_0_countries.geojson books/jesus --box 28,28.5,38.5,35.5 --prec 400 \
//     --lakes ne_10m_lakes.geojson --rivers ne_10m_rivers_lake_centerlines.geojson --layers books/jesus/data/layers.json
import fs from "node:fs";
const [src, book, ...rest] = process.argv.slice(2);
const opt = {}; for (let i = 0; i < rest.length; i += 2) opt[rest[i].slice(2)] = rest[i + 1];
const KEEP = (opt.keep ? opt.keep.replace(/,/g, " ") : "TUR GRC CYP SYR LBN ISR PSE PSX JOR EGY ITA ALB MKD BGR MLT LBY TUN HRV MNE BIH SRB KOS SAU IRQ SVN ROU DZA SMR VAT GEO ARM AZE IRN UKR MDA HUN AUT CHE FRA MCO SVK").split(" ");
const my = lat => -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const P = +(opt.prec || 50), R = v => Math.round(v * P) / P;
const box = opt.box ? opt.box.split(",").map(Number) : null;
const clamp = ([lon, lat]) => box ? [Math.min(Math.max(lon, box[0]), box[2]), Math.min(Math.max(lat, box[1]), box[3])] : [lon, lat];
const inBox = r => !box || r.some(([lon, lat]) => lon > box[0] && lon < box[2] && lat > box[1] && lat < box[3]);
const pts = (r, close) => { let out = [], last = ""; for (const c of r) { const [lon, lat] = close ? clamp(c) : c; const k = R(lon) + "," + R(my(lat)); if (k !== last) out.push(k); last = k; } return out; };
// points clamped onto the same edge of the box: keep only the ends of each run
const edge = ([lon, lat]) => !box ? 0 : lon <= box[0] ? 1 : lon >= box[2] ? 2 : lat <= box[1] ? 3 : lat >= box[3] ? 4 : 0;
const trim = r => { const c = r.map(clamp); return c.filter((p, i) => { const e = edge(p); return !e || i === 0 || i === c.length - 1 || edge(c[i - 1]) !== e || edge(c[i + 1]) !== e; }); };
const ring = r => { if (!inBox(r)) return ""; const o = pts(trim(r), true); return o.length > 3 ? "M" + o.join("L") + "Z" : ""; };
const line = r => { if (!inBox(r)) return ""; const o = pts(box ? r.filter(([lon, lat]) => lon > box[0] && lon < box[2] && lat > box[1] && lat < box[3]) : r, false); return o.length > 1 ? "M" + o.join("L") : ""; };
const polys = g => g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
const gj = JSON.parse(fs.readFileSync(src, "utf8"));
const countries = gj.features.filter(f => KEEP.includes(f.properties.ADM0_A3)).map(f => ({ id: f.properties.ADM0_A3, d: polys(f.geometry).flatMap(p => p.map(ring)).join("") })).filter(c => c.d);
const out = { src: "Natural Earth (public domain); relief from AWS Terrain Tiles", relief: { x0: 8.4375, x1: 42.1875, y0: -53.4375, y1: -28.125 }, countries };
if (opt.layers) { out.layers = JSON.parse(fs.readFileSync(opt.layers, "utf8")); delete out.relief; }
if (opt.lakes) out.lakes = JSON.parse(fs.readFileSync(opt.lakes, "utf8")).features.flatMap(f => polys(f.geometry).flatMap(p => p.map(ring))).join("");
if (opt.rivers) out.rivers = JSON.parse(fs.readFileSync(opt.rivers, "utf8")).features.flatMap(f => {
  const g = f.geometry; return (g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : []).map(line);
}).join("");
fs.writeFileSync(`${book}/data/basemap.json`, JSON.stringify(out));
console.log(countries.length, "countries,", (fs.statSync(`${book}/data/basemap.json`).size / 1024).toFixed(0), "KB");
