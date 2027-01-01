# Bible Studies: project guide for Claude

Kamel's visual Bible studies, one site with a folder per book. Live at **https://bible.kamelnabil.com** (the hub), with each study at `/<slug>/` (Daniel: https://bible.kamelnabil.com/daniel/). The old address daniel.kamelnabil.com redirects there.

Kamel is Egyptian, fully bilingual, and a devoted Christian. These pages are for his own deep study first, and they are public. Answer him in English unless he asks for Arabic.

## How to work with Kamel

- Ask before building anything new or expensive. Ask in multiple choice, at most 3 questions at a time. Give every option a short code and explain the codes first (e.g. "R: Repo, R1/R2"); he replies like "R2, D1, not C3". Mark your recommended option.
- Each round, say in one short list what is decided, the one open question, and where to look.
- He chooses designs by gut: show real rendered options, never ask him to describe a font or colour in words.
- He gives short feedback ("too heavy", "it reads very fast"). Say how you read it, then adjust.
- When he asks "what next", offer 2–3 concrete options with codes.

## Content rules (all books)

- **Scripture first.** Every story bullet restates what the text says. No invented details, motives, dialogue or feelings.
- **Writing style:** numbered scenes with a short descriptive title, each with sub-points. One bullet is one story moment of 1–2 sentences. No paragraphs disguised as bullets, no fixed bullet count. Include the key dialogue, decisions and turning points.
- **History outside Scripture** is labelled as such (e.g. "Outside the Scripture text: history and interpretation") and kept minimal.
- **Where books differ** (e.g. Kings vs Chronicles), follow what the Scriptures say and show both references.
- **Verses:** every scene carries its references as links to Bible.com in **NLT** (English) and **AVD**, the Smith & Van Dyke Arabic. The Van Dyke text is public domain, so it can be shown in tooltips (`shared/bible/ar_svd.json`, look up with `node tools/avd.mjs DAN 6 10-13`). NLT is copyrighted: never embed NLT text, only link to it.
- **"My", not "your":** the site speaks as the reader (Kamel, 24 Dec 2026): "My plan", "For my life", "What stood out to me?", and in Arabic خطتي، تأملاتي. Never "you" for the reader: "How about me?" / "وأنا؟", "Even if I'm the busiest person", also in the notes the AI writes (`ME` in `api/_voice.js`). Not changed: Scripture, book quotes, and the privacy and terms pages.
- **Two languages:** English first, plus a **simple Egyptian Arabic** version of all content and interface text (Arabic is not a later phase). Arabic is right-to-left; numbers stay Western digits and left-to-right.
- **Commentary** (Warren Wiersbe, and maybe Charles Stanley later): use his exact headings and **one short exact quote (under 15 words) per milestone**; everything else is a summary in our words, and the page says so. Label his interpretations of prophecy as his view and note where others differ. Never paste long passages, even though Kamel owns the books. Run `node tools/check-quotes.mjs` after any commentary change: every heading and quote must match the book word for word.
- The commentary books themselves are copyrighted, so they stay out of git: keep your copies in `commentary/` (gitignored). Expected file names are in each `book.json` under `commentary`.

## Design rules

- Use Kamel's design system (the `kamel-design-system` skill, if available). For these studies he chose **Premium mode without the background grid**, **dark theme by default**, with a light theme toggle.
- Fonts: Sora 600 headlines, Outfit 300 body, Montserrat for labels and small text, Cairo for all Arabic. No serif or monospace, nothing heavy.
- Colour: the aqua → sky → blue gradient (#7AF5E6 → #2EA8F5 → #3D6CF2) and the blurred ribbon are the accent. Cards 6px corners, pill buttons.
- Motion is part of the experience: calm fade-and-rise, staggered reveals, and respect `prefers-reduced-motion`.
- Every page works in English and Arabic, dark and light, desktop and mobile. Check all of them before shipping.

## Project layout

```
books/<slug>/          one folder per study
  book.json            title, status (live / planning), hub card text, and how to build its page
  src/                 the page itself: page.html (shell), style.css, app.js, strings.en.js, strings.ar.js
  data/                the content, as JSON (milestones, Arabic text, verses, commentary)
  NOTES.md             decisions specific to this book
api/                   Vercel functions: five-day-plan.js (Google sign-in + Upstash Redis sync), five-day-plan-session.js (staying signed in), five-day-plan-whatsapp*.js (WhatsApp reminders, off until set up); shared code in _sync.js
hub/                   the home page (index.html) and upcoming.json (studies being planned)
shared/bible/          the whole Smith & Van Dyke Arabic Bible (public domain)
shared/map/            the animated-map engine (app.js, style.css) behind Bible Maps (/maps/); each map's src/config.js sets it up
shared/family/         the look shared by the family-tree studies (style.css), used by The Nations of Genesis 10 and Adam to Jesus
shared/verses/         verse links and the Van Dyke popover (verses.js, style.css), used by Daniel, the family-tree studies and the Miracles
tools/                 build.mjs, avd.mjs (verse lookup), verses.mjs (tooltip verses for a book), names.mjs (all the names of Adam to Jesus, checked against their verses), check-quotes.mjs, wiersbe.mjs (his commentary cut by chapter and encrypted, for the Five-Day plan), basemap.mjs + relief.py (map data for map studies)
tests/smoke.py         browser test: every page in EN/AR, dark/light, desktop/mobile, no errors
commentary/            your copies of commentary books (gitignored, never commit)
dist/                  build output (gitignored; Vercel builds it)
```

Each book can have its own kind of page (C2): Daniel is a timeline, `books/nations/` (Genesis 4, 5, 10 and 11:1-9) is a family tree, and Paul's and Jesus' journeys are animated maps on the shared engine in `shared/map/`, all shown on one page, `/maps/` (`books/maps/`), with a selector at the top. A map is a book with `"in": "maps"` in its `book.json`; list it in `books/maps/book.json` to add it. See `books/maps/NOTES.md` (each map's images go in `books/paul/assets/` and are listed under `page.assets` in `book.json`, which the build copies next to the page). When a second book needs something Daniel already has (verse tooltips, the Arabic switch, the theme toggle, story mode), move that piece into `shared/` and have both books use it. Don't copy it. Pull it out when the second book actually needs it, not in advance.

## Build, test, deploy

```
node tools/build.mjs            # builds every book + the hub into dist/
node tools/build.mjs daniel     # one book
node tools/check-quotes.mjs     # commentary headings and quotes match the books
python3 tests/smoke.py          # needs: pip install playwright && playwright install chromium
node --test tests/*.test.mjs                # reading plan logic + sync API (fakes for Google/Redis)
PUBLIC_GOOGLE_CLIENT_ID=ours.apps.googleusercontent.com node tools/build.mjs five-day-plan && NODE_PATH=$(npm root -g) node tests/five-day-plan.e2e.mjs
NODE_PATH=$(npm root -g) node tests/five-day-plan-voice.e2e.mjs desktop   # same build; also run with: mobile, background, cancel, away, cancel
NODE_PATH=$(npm root -g) node tests/five-day-plan-mine.e2e.mjs              # same build: the personal journal
NODE_PATH=$(npm root -g) node tests/five-day-plan-photo.e2e.mjs             # same build: a photo of a written page
NODE_PATH=$(npm root -g) node tests/five-day-plan-gallery.e2e.mjs - phone      # same build: a reflection's photos, collage and full screen; also: phone-ar, desktop, desktop-ar, calm
NODE_PATH=$(npm root -g) node tests/five-day-plan-cards.e2e.mjs - phone     # same build: the Journal as cards; also run with: phone-ar, desktop, look1-ar
NODE_PATH=$(npm root -g) node tests/five-day-plan-edit.e2e.mjs - phone       # same build: editing every part of a reflection; also: phone-ar, desktop, desktop-ar
NODE_PATH=$(npm root -g) node tests/five-day-plan-looks.e2e.mjs             # same build: the three looks
NODE_PATH=$(npm root -g) node tests/five-day-plan-app.e2e.mjs               # same build: the Home Screen app, offline and the reminder
NODE_PATH=$(npm root -g) node tests/five-day-plan-drive.e2e.mjs             # same build: the Google Drive backup
NODE_PATH=$(npm root -g) node tests/five-day-plan-wiersbe.e2e.mjs - phone      # same build: Wiersbe in the Study Notes; also: phone-ar, desktop, desktop-ar
node tools/build.mjs maps && NODE_PATH=$(npm root -g) node tests/maps.e2e.mjs   # Bible Maps: the selector, every part of every map, the look
```

- Pages can read public build-time settings: `"%ENV:PUBLIC_NAME%"` in a page becomes that env var as a JSON string. Only `PUBLIC_*` names, never secrets.
- Making notes from a reflection (/five-day-plan/) is open to everyone who signs in, with limits (`api/five-day-plan-voice.js`). `REFLECTION_EMAILS` in Vercel lists Kamel's own Google emails: no limits, and Study Notes in "man of God" wording.
- The Google Drive backup (/five-day-plan/, Kamel's accounts) needs `GOOGLE_CLIENT_SECRET` in Vercel; without it the row in the menu is hidden.
- Wiersbe in the Study Notes needs `WIERSBE_KEY` in Vercel and the encrypted pages in Redis (`books/five-day-plan/NOTES.md`). Never commit the pages, not even encrypted, and never show more than a summary and short quotes.
- /reading-plan/ was retired; it redirects to /five-day-plan/ (vercel.json).
- The Five-Day plan's sync (/five-day-plan/) needs Vercel env vars `PUBLIC_GOOGLE_CLIENT_ID` and Upstash Redis (`KV_REST_API_URL`, `KV_REST_API_TOKEN`); without them the page works on each device only. See `books/five-day-plan/NOTES.md`. `ANTHROPIC_API_KEY` (optional, paid) lets Claude read photos of Arabic handwriting.

- Open `dist/index.html` or `dist/<slug>/index.html` in a browser to look.
- **Deploy = push to `main`.** Vercel (project "daniel", id prj_BiEIvP3TI6BA8y6Om46x2KWuChDu, team team_T63cKq45JhwnLLhimPJiA4Nf) runs `node tools/build.mjs` and serves `dist/`. Settings are in `vercel.json`. The old daniel.kamelnabil.com address is sent to /daniel/ by a redirect in `vercel.json` and, as a fallback, a one-line script at the top of `hub/index.html`.
- Commit as Kamel: `git -c user.name="Kamel Nabil" -c user.email="kamelnabil@gmail.com" commit ...`.
- A new book goes live when its `book.json` has `"status": "live"`. The hub lists it automatically. Add the idea to `hub/upcoming.json` while it's being planned.
- Before pushing a content change, run the build, the quote check and the smoke test, and look at the pages you touched in both languages.

## Adding a new study

1. Ask Kamel the scoping questions first (codes, max 3): scope and where it starts, views, commentary, Arabic.
2. Create `books/<slug>/` with `book.json`, `src/`, `data/` and `NOTES.md`. For a timeline study, start from `books/daniel/` as the template.
3. Write the content in the data files, following the content rules above. Pull AVD verses with `tools/avd.mjs`.
4. Build, test, show him, iterate, then set `"status": "live"`.

See `ROADMAP.md` for what's planned.
