# Abram's Journeys: decisions

- **Scope (A1, 30 Dec 2026):** Abram's whole life, Genesis 11:27 to 25:11, in seven parts and 34 stops, on Bible Maps (`/maps/?map=abram`). English and Egyptian Arabic.
- **Name:** Abram until Genesis 17:5, Abraham after it. The map's title uses Abram, the name Kamel uses.
- **Age instead of years:** Genesis gives no calendar years, so none are shown. Each stop shows his age: with its verse where Genesis states it (75, 86, 99, 100, 175), or marked "worked out" when it follows from those (12:4, 16:3, 16:16, 17:1, 17:17, 21:5, 23:1, 25:7, 25:20). In `data/parts.json`: `when.age`, `ar` (the verse) or `calc`.
- **Place not named (`note` on a stop):** Genesis does not say where chapters 15 to 17, Isaac's birth, the start of the journey to Moriah, or chapters 24 and 25:1-6 happen. Each is shown at the last place named, and the stop says so.
- **Debated places (`out`):** Ur (south or north), Salem, Moriah (2 Chronicles 3:1; Samaritan tradition), Sodom, the place overlooking the plain, Machpelah.
- **Genesis and Acts (`diff`):** the call before Haran in Acts 7:2-4, beside Genesis 12:1.
- **Lot in the cave (19:30-38):** Kamel asked for it (30 Dec). It is a scene on the last stop of the covenant part, with a note that Abraham is not there.
- **Travel:** 15 to 25 km a day with flocks (`pace` in `src/config.js`), hours under 25 km. The servant's journey in Genesis 24 is told but not drawn, because Abraham did not travel.
- **Map data:** Natural Earth 1:50m, with four relief layers from `tools/relief.py books/abram`: `6 35 42 22 27 wide`, `7 74 81 49 53 relief`, `9 304 306 204 208 canaan 2.0`, `11 1220 1227 834 841 hills 1.8`. `near` on a place or country name hides it until the view is that many degrees wide.
- **Wiersbe (W1):** to add from his Genesis books (`WW/OT Books` on Kamel's Mac). `data/wiersbe.json` is empty until then, and `book.json` has no `commentary` yet.
