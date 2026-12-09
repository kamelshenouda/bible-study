// Builds data/basemap.json for a map study: today's countries as SVG paths in Mercator degrees
// (x = longitude, y = -mercator latitude in degrees), plus the extent of the relief images from tools/relief.py.
// Source: Natural Earth 1:50m admin-0 countries (public domain), e.g.
//   curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
// Usage: node tools/basemap.mjs ne_50m_admin_0_countries.geojson books/paul
import fs from "node:fs";
const [src, book] = process.argv.slice(2);
const KEEP = "TUR GRC CYP SYR LBN ISR PSE JOR EGY ITA ALB MKD BGR MLT LBY TUN HRV MNE BIH SRB KOS SAU IRQ SVN ROU DZA SMR VAT GEO ARM AZE IRN UKR MDA HUN AUT CHE FRA MCO SVK".split(" ");
const my = lat => -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const R = v => Math.round(v * 50) / 50;
const ring = r => { let out = [], last = ""; for (const [lon, lat] of r) { const k = R(lon) + "," + R(my(lat)); if (k !== last) out.push(k); last = k; } return out.length > 3 ? "M" + out.join("L") + "Z" : ""; };
const gj = JSON.parse(fs.readFileSync(src, "utf8"));
const countries = gj.features.filter(f => KEEP.includes(f.properties.ADM0_A3)).map(f => {
  const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  return { id: f.properties.ADM0_A3, d: polys.flatMap(p => p.map(ring)).join("") };
});
const relief = { x0: 8.4375, x1: 42.1875, y0: -53.4375, y1: -28.125 };
fs.writeFileSync(`${book}/data/basemap.json`, JSON.stringify({ src: "Natural Earth (public domain); relief from AWS Terrain Tiles", relief, countries }));
console.log(countries.length, "countries,", (fs.statSync(`${book}/data/basemap.json`).size / 1024).toFixed(0), "KB");
