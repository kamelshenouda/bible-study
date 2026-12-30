# Bible Studies

Visual Bible studies, book by book, in English and simple Egyptian Arabic.

Live at **https://bible.kamelnabil.com**

| Study | Status | Folder |
|---|---|---|
| The Life of Daniel: a storyline timeline | Live at [/daniel](https://bible.kamelnabil.com/daniel/) | `books/daniel` |
| Adam to Jesus: one family line with every name in it, for youth | Live at [/adam-to-jesus](https://bible.kamelnabil.com/adam-to-jesus/) | `books/adam-to-jesus` |
| The Miracles of Jesus: a record of all 35, with their Gospels | Live at [/miracles](https://bible.kamelnabil.com/miracles/) | `books/miracles` |
| The Nations of Genesis 10: Genesis 4, 5 and 10 as a family tree, with the Tower of Babel | Live at [/nations](https://bible.kamelnabil.com/nations/) | `books/nations` |
| Bible Maps: Abram's, Jesus' and Paul's journeys on one animated map | Live at [/maps](https://bible.kamelnabil.com/maps/) | `books/maps`, `books/abram`, `books/jesus`, `books/paul` |

- Story points restate the Scripture text; history and interpretation sit in labelled boxes.
- Arabic verse tooltips use the Smith & Van Dyke text (public domain). NLT references link to Bible.com.
- Commentary appears as exact headings, one short quote and summaries, credited to the author.

## Build

```
node tools/build.mjs        # → dist/
node tools/check-quotes.mjs # needs your commentary copies in commentary/
python3 tests/smoke.py
```

Pushing to `main` deploys on Vercel. Working on this with Claude Code? Start with `CLAUDE.md`.
