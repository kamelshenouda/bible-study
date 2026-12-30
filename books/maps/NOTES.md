# Bible Maps: decisions

- **One page for every map (Kamel, 30 Dec 2026):** Paul and Jesus are on `/maps/` with a selector at the top, so more maps can be added. Abram (Genesis 11:27 to 25:11, with Wiersbe) is the first new one, after this page is live.
- **Selector (S2, 30 Dec):** Kamel chose the menu over tabs (S1) and a picture strip (S3): the map's name opens a list grouped by Old and New Testament.
- **Addresses:** `/maps/?map=jesus` opens a map directly. `/paul/` and `/jesus/` redirect to their map (`vercel.json`). With no map in the address, the page opens on the last one used, or the first in the list.
- **What is remembered:** language, theme and terrain are shared by all the maps (and taken over from the old pages); the part, and the Gospel being followed, are kept for each map.
- **Adding a map:** make `books/<slug>/` like `books/paul/` (`data/`, `src/config.js`, `src/strings.en.js`, `src/strings.ar.js`, `assets/`), put `"in": "maps"` and `"map": {group: "ot" or "nt", sub, subAr}` in its `book.json`, make its small picture with `tools/map-thumb.py`, then add its slug to `maps` in `books/maps/book.json`. The list is in Bible order.
- **Loading:** each map's data is its own file (`dist/maps/<slug>/data.js`), read only when that map is opened, so more maps do not make the page slower.
- **Phone:** the bar holds the map's name, the language and the theme, so the terrain switch is a button on the map there.
- **The arrows go on (Kamel, 30 Dec):** at the last stop, next opens the next trip instead of going dim; at the first stop, back opens the end of the trip before. They are dim only at the very start and end of the map. A trip the followed Gospel does not tell is skipped.
- **Trips at the top (Kamel, 30 Dec):** the trip tabs are one row in the bar above the map, on every screen, and stay in sight while reading. The row slides sideways when it does not fit, and keeps the chosen trip in view.
