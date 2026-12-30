# Roadmap

## Live

- **The Life of Daniel** (`books/daniel`): storyline timeline from Hezekiah to Daniel 12, with the map of reigns, River and Descent timelines, story mode and reading journey, Daniel's estimated age, Van Dyke verse tooltips, and Warren Wiersbe's teaching (collapsed sections, his readings of the visions, his closing review).

## Live: Bible Maps (`books/maps`), https://bible.kamelnabil.com/maps/

- Abram's, Jesus' and Paul's journeys on one page with a selector at the top. Next: Wiersbe for Abram (`books/abram`). See `books/maps/NOTES.md`.

## Live: Paul's journeys (`books/paul`), on Bible Maps

- All seven parts are written in English and Arabic (Damascus road to Rome, plus the later travels, labelled reconstructed), with the letters pinned where he wrote them and Wiersbe for every part. Went live on 9 Dec 2026. See `books/paul/NOTES.md`.

## Live: Adam to Jesus (`books/adam-to-jesus`), https://bible.kamelnabil.com/adam-to-jesus/

- One family line with 72 key people and, under them, every name the Bible places in their families, for youth in a study or on their own. Next: try it with 3 to 5 of them. See `books/adam-to-jesus/NOTES.md`.

## Live: The Nations of Genesis 10 (`books/nations`), https://bible.kamelnabil.com/nations/

- An interactive family tree of the names in Genesis 4, 5 and 10, with the Tower of Babel (11:1-9) as its closing scene, in English and Arabic. Went live on 26 Dec 2026. See `books/nations/NOTES.md`.

## Live: The Miracles of Jesus (`books/miracles`), https://bible.kamelnabil.com/miracles/

- A numbered record of the 35 miracles the Gospels tell one by one, with the Gospels and verses for each, in English and Arabic. Went live on 26 Dec 2026. See `books/miracles/NOTES.md`.

## Next: Jesus in the Gospels (animated map)

Kamel's idea (9 Dec 2026), in his words:

> Paul's journeys on a map for Acts and all his books to be in an animated way shows on a map with the bible places names and countries on our today map, and when we do it for Paul, we also do it for Jesus moves on the 4 gospels also.

What that means for the build:

- **Paul** (`books/paul`): Acts plus Paul's letters on one animated map. Each journey is traced city by city with its Acts references. Every place shows its **Bible name over today's map** (modern countries and borders). Each letter is placed where and when he wrote it, and linked to the moment in Acts.
- **Jesus** (`books/jesus`): Jesus' movements through Matthew, Mark, Luke and John on the same map engine.
- These two share a **map engine**: base map, place markers with Bible and modern names, animated routes, a time scrubber, and verse links/tooltips (NLT links, AVD text). Build it once in `shared/` (or as the first map book) so both studies use it.
- Same content rules as Daniel: Scripture-only story points, labelled history, two languages.

Questions to settle with Kamel before building (ask in codes, max 3 at a time):

- Map look: realistic terrain, or a clean stylised map in the Premium design?
- Scope of the first release: Paul's journeys in Acts first, then the letters? All four journeys plus the voyage to Rome?
- Gospels: one harmonised route, or each Gospel's account separately?
- Where dates and locations are debated (e.g. where Galatians was written), show the main views, labelled.
- Map data source: modern borders and place coordinates need an open data source (e.g. Natural Earth for borders, OpenBible.info for Bible place geocoding). Check each licence before using it.

## Ideas parked

- Daniel: Jehoiakim kills the prophet Uriah (Jeremiah 26:20–23); Isaiah 13 and 47 on Babylon; study tools (reflection questions, "mark as studied"); turning the cross-book threads back on.
