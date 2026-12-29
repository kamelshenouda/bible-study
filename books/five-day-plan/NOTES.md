# Five-Day Bible Plan — notes

- 260 reading days: 52 weeks × Sunday–Thursday. OT 929 chapters spread evenly; NT 260 chapters read 1, 2 or 4 times (k chapters a day).
- Saved on the device (localStorage `five-day-plan-v1`): `{start, nt, st, days: {i: {done, note, t}}}`.
- Sync: Google sign-in, API `api/five-day-plan.js`, Redis key `five-day-plan:<sub>`. Merge: newer settings win (`st`); each day keeps its latest change (`t`), so unticks and deleted notes aren't undone by another device.
- Staying signed in (Kamel, 24 Dec 2026): `api/five-day-plan-session.js` swaps Google's one-hour token for a session on that device, 180 days from the last visit. The secret is an HttpOnly cookie sent only to `/api`; Redis keeps its hash (`five-day-plan-session:<hash>`) with the account ID and an owner flag, no name or email. A second cookie, `fdp-me`, lets the page show the name, email and photo. Requests must also say `Authorization: Bearer session`, so a cookie alone never counts. Sign out ends that device's session. If the session can't start, Google's token still works for its hour.
- Ported from the claude.ai artifact "Five-Day Bible Plan". Progress saved inside that artifact can't move here automatically (different storage).

## Today: the simple tracker (Dec 2026, from Kamel's YouVersion screenshots)
- Tabs are Plan · Today. Today is a strip of all 260 reading days (day number, date, a tick when read, a dot when half read; today's date is the gradient pill), "Day N of 260", then two rows to tick: the Old Testament reading ("Genesis 40–42") and the New Testament reading, one item each (Kamel preferred ranges over one row per chapter). "Start / Continue reading" opens the next unticked reading on Bible.com (NLT, or AVD in Arabic). The reflection box opens from "Add a reflection" (or shows when the day has one).
- **Chapter by chapter** (Kamel, 24 Dec 2026, after reading Genesis 1 and 2 of 1–3; replaces "one tick per reading"): a reading with several chapters has a small circle for each. The big circle ticks them all; the last chapter ticks the reading; Read opens and names the next chapter ("Read Genesis 3"). Saved as `days[i].c = { o: […], n: […] }`, places in `OT_CH` / `NT_CH`; a full reading is stored as `o` / `n` / `done` as before. Every chapter ticked counts in My plan, also on a half-read day. Pages from before this (`v` under 3) can't wipe them (`keepMore`). A reflection never ticks a chapter.
- My journey (chapters and books, bookshelf, year ring, moments, reflections) is folded under "My journey" below the day; open or closed is remembered on the device.
- The pill by the heading says "4 missed days" (or "Your plan") and opens the plan sheet: % read, start and end dates, progress bar, the missed days (tick a whole day, or open it), and "Catch up now".

## Catching up (Harrison's way)
- Kamel wants to finish within the year, so catching up never moves the dates. "Catch up now" starts a catch-up session: Today opens the first missed day with a "Catching up · day 1 of 4" bar; finishing a day moves on to the next missed one; "Stop" goes back to today. The session isn't saved (it's one sitting).
- On rest days (Fri/Sat) with missed readings, Today invites you to catch up, like General Harrison after a battle.
- The old "Welcome back" box (keep going / join today / spread it out) is gone. Plans that already used `lag` or `mode` keep them; Plan → Read later still lists missed readings.
- The story (see below) is General William Harrison's story exactly as Kamel wrote it himself in EN and AR (21 Dec: he asked for his text word for word; it is his own short telling, not the book's, which is much longer). On 24 Dec 2026 he asked for "me" instead of "you" here too: "How about me?", "Even if I'm the busiest person…", "teaches me two things", "why I read"; the rest is still word for word. Credit line: R. Kent Hughes, Disciplines of a Godly Man. Psalm 119:97–100 as he gave it (WEB in English, Van Dyke in Arabic). Never paste the book itself.

## Journal (third tab)
- Plan · Today · Journal (`#journal`). Every reflection in full, newest first, grouped by month, with its date, Day N and readings. Search (note text, readings, date) and filter chips: the books you've reflected on most, and "With photos".
- Tap one to open the reader: one reflection at a time, Earlier / Later (buttons, arrow keys, swipe), and Edit, which opens that day on Today.
- Export: a PDF booklet (a print page opens; Print, then Save to Files or Save as PDF) or a Markdown text file. Choose all, this month, or a date range.

## Motion
- Ring and stats count up; a tick bursts and shows a short cheer; five in a week (or the whole plan) gets a bigger burst.
- Tab pill slides; a view's cards rise in when you switch tabs; today's week dot breathes; only the just-ticked box pops.
- `prefers-reduced-motion` turns all of it off (the cheer message still shows).

## Streak
- Reading days in a row that are ticked (`Five.streak`). Fri/Sat never break it; today's reading only counts against it once the day is over.
- "Best" is the longest run in your current ticks. Milestones (3, 5, 10, 15, 20, 30, …) get their own cheer.

## Settings
- Old Testament per year: once or twice (`ot`, old saves read as once). Twice = each half-year reads the whole OT (7–8 chapters a day).
- Day 1 picker is built in: weeks start on Sunday, only Sundays can be picked, shown as "Sun, 3 Jan, 2027".

## My journey (two tabs)
- Tabs are Plan · My journey. My journey holds today's reading, then progress, then reflections, in one scroll. Old `#journal` links land here.
- Progress shows chapters read (of the year's total) and books finished, never days "behind". `F.journey(days, ot, nt)` works it out: a book counts as finished once every chapter of it was ticked.
- Bookshelf: Old and New Testament shelves, one spine per book sized by chapters, filled by what's read, outlined on the current book.
- Your year: a ring of 52 weeks, lit in the colour of each week's Old Testament book and taller the more days read; a dot marks this week. Mirrors in Arabic.
- Moments: big cards with confetti for books finished, streaks of 3+, full weeks, halfway, a Testament and the whole plan; outlined cards for what's next. Confetti falls only when the tab opens, never with reduced motion.
- Reflections: cards with a strip in the day's book colours, newest four first, "Read more" for long ones, "Show all".

## Plan tab: year at a glance and day by day
- The year at a glance is a river of books: a thin strip of sections (Law, History…) over one band per book, as long as the days spent in it. Across on wide screens (names inside when they fit, otherwise angled underneath), down the page on phones (container query). Tapping a book says when it's read and what's read alongside.
- Day by day is hidden until "Show day by day" (remembered on the device), then all 52 weeks sit in one sideways river that opens on this week, with arrows on wide screens. "Open in plan" from a reflection opens it at that week.

## The title is the settings
- "The Old Testament once, the New Testament four times. Starting Sun, 3 Jan, 2027." Each of the three parts is a button: the two words open small menus, the date opens the Sunday-only calendar. "Begin my plan" sits under the intro as the main button. The old settings panel is gone; its "Set up your plan" line sits above the title.
- Your week: the bars line up on the start edge.

## Two kinds of visitor (21 Dec 2026)
- No plan begun (`state.on` false): the page is the story, General Harrison told as 11 tap-through cards (stories style, S3 typography) in Kamel's own words, every line, EN + AR (`story` in the strings). Tap right/left, arrows, swipe, hold to pause; each card waits by word count. The main button says "Continue" / "كمّل" and moves one card on until the last one, where it becomes "Set up my plan" (Kamel, 24 Dec 2026: "so we can make sure they continue the story"). The last card, "How about me?", opens the plan.
- "Set up my plan" pill at the top right for everyone. The plan (setup, key numbers, week, year, every day) is a full panel that grows out of the pill (clip-path) and shrinks back; #plan in the URL, Escape or × closes. Begin my plan → Today.
- Plan begun: Today · Journal tabs only. The story stays one tap away from the panel ("Read the story", #story).
- Until 80 or 90 (21 Dec; Kamel first chose 70/80, then asked for 80/90 with age and years left shown): birth year only (`by` in the plan, synced), 80 or 90 chip (`to`, default 80; Psalm 90:10 shown), on the story's last card and in the plan panel. Years left × ot / nt a year (`F.lifetime`); past that age it shows the next 10 years.
- Only 80 (23 Dec, Kamel): the 80/90 choice and Psalm 90:10 are gone, the count always runs to 80 (old synced `to: 90` is ignored). A new plan now starts at the New Testament once a year (was 4×), so the first count reads OT once, NT once.
- Card 11 "Why day after day" (21 Dec, from Kamel's highlighted Hughes page): one short exact Hughes line ("You cannot be profoundly influenced by that which you do not know."), the rest of his paragraph in our words as chips (home, children, work, decisions, inner life). The rest of the Hughes paragraph is not pasted (copyrighted, public page); the Psalm stays in WEB/Van Dyke, not the book's ESV.

## Spoken or written reflections → notes, on every day (23 Dec 2026)
- Kamel asked for it on every day of the plan: write the raw words or record them, and the notes are made. The box is always open under the day's readings, for everyone (Kamel, 23 Dec: "For all not necessarily for me only"); making notes asks for Google sign-in. Accounts in the Vercel env var `REFLECTION_EMAILS` are Kamel's: no limits. Everyone else: 6 of each step a day, and 90 a month together, so the shared free credit (about 125 reflections every 30 days) keeps some for him. Stopping a recording starts everything by itself; typed words need "Make my notes", because the page can't know when typing is finished.
- Code: `src/voice.js` (inlined into `app.js`), `api/five-day-plan-voice.js`, `api/_voice.js`. The raw words are the day's `note` (limit now 12,000 characters, sync body 3.5 MB). What is made from them is one Redis value per day, `five-day-plan-note:<sub>:<id>`; the day keeps only its id (`sn`). Changing the words offers "Update my notes".
- Order everywhere: raw words, my reflection, Study Notes. The Journal list shows each reflection as a closed note; the reader opens it; search, PDF and Markdown export include all of it.
- The free credit also allows only 5 Gemini requests a minute for the whole site, about one reflection. The API waits it out (up to 90 s a call), so two people at once are slower, not broken.
- Study Notes get up to 12 other days' reflections as a second source and may link to one day, only when the lessons truly meet.
- From his Acts 12 example: his own reading stays his ("I trust that…"), and a fact in the same chapter that balances a rescue is stated once (Herod had killed James).
- The trial page below is built only for previews (`previewAssets`). Remove it once the real box has proved itself.

### Reflections as notes that open and close (Kamel, 23 Dec 2026, evening)
- A finished reflection is a closed note (title, passage, chevron). Edit reopens the box, where the notes can be made again. My reflections, Study Notes and every point inside open and close by themselves; My own words is a closed line at the foot of My reflections (Kamel, 24 Dec 2026); the Kingdom Principle is what shows first in Study Notes. Exports print everything open.
- A day can hold up to 6 reflections ("Add another reflection"), for example one for each Testament's reading. The first is `note` / `sn`, the others `more: { 1–5: { note, sn } }`. In the page each has a key: the day's number, or 12.1 to 12.5. Pages mark what they sync with `v: 2`; without it the server keeps the `more` it has, so a page opened before this change can't wipe it.
- A− / A+ sets the size of everything written (box, notes, Journal, reader), kept on the device.
- Simple Egyptian in every Arabic note (Kamel, 24 and 26 Dec 2026). Asking the writer for Egyptian isn't enough, so a last reader (`egyptian` in `api/_voice.js`, about $0.008) rewrites every line of the Study Notes and, since 29 Dec, of the reflection too; quoted Scripture and "كرجل لله،" can't change. Before, only reflection lines with a word on a short list were sent, so lines like "أريد أن…" were missed, and a failed run was never repeated. Lines that still show a formal word (`formalWords` in fiveday.cjs) go once more with the words named. Translations send only lines with a formal word. Notes without `eg` (reflection) or `study.eg` are put right once by the page itself, after sync, and saved for every device.
- "I need God's help to live this out" lists everything they said they need, ask, decide or want to change (Kamel, 26 Dec 2026: it had one line for five prayers). The writer had been asked for "practical actions", never saw the "For me" points, and the second reader could delete its lines. Now each line says which "For me" points it covers (`LIVE`, `liveAll`); missing ones are asked for once more, then stand in the person's own words; the second reader may correct but not remove them. Notes without `study.lv` get this part made again once by the page (`vLive`).
- Direction (Kamel, 24 Dec 2026: "support RTL whenever there's arabic text"): `dirOf(text)` decides by the letters in the text, never by its first word or the page's language. Use it, not `dir="auto"`, for anything a reader wrote or the AI made. `:where([dir])` in style.css sets the side again, because Safari pins text inside a list item to the list's side (Chromium doesn't, so the looks test copies it).
- Translate: English ↔ simple Egyptian Arabic, line by line, with "View original". Since 23 Dec (Kamel: "In English it shall be English and in Arabic it shall be Arabic") reflections follow the page's language by themselves: those in the other language are translated once each, in the background, after sync; the globe shows the other language for one reflection. "My own words" stay as they were said. Saved inside the note (`tr`); a reflection without notes keeps it on the device. Verses are never translated: each language shows its own. Exports use the original.
- Speed (Kamel: "performance started to be slow"): every tap redrew the whole site, hidden parts included, and made hundreds of date formatters. Now `render()` draws only what is on the screen, date formatters are kept, notes and the Journal draw their inside when opened, and panels have no backdrop blur. Keep new sections behind the same "is it open" checks.

### Leaving the page while recording (Kamel, 25 Dec 2026)
- He records, opens his Bible app to read the verses, and comes back. He tested it: Safari on the iPhone keeps recording behind another app (a test under a minute; iOS shows its orange microphone). He chose S1, protect the recording.
- `src/keep.js`: every second of a recording also goes to IndexedDB (`five-day-plan-rec`) on the device. After a reload the day opens with Continue recording, Make my notes, Cancel. Deleted when the words are saved (`vPut`), on Cancel or Record again (`vDropRec`), when it can't be read, on Start over, on signing out, and after 14 days. A Web Lock keeps a second tab from offering a recording that is still running.
- A recording can have parts, one for each time the microphone was opened; `vEncode` joins them into one MP3.
- The recorder stopping without Stop or Cancel means the phone did it: nothing is sent, and the same three buttons show. A short pause (`mute`) is said with its length.
- Chrome on Android gives silence in the background and tells the page nothing, so there the page listens to the part recorded while away and says so when 4 seconds or more had no sound at all. Not tested on a real Android phone. Neither is a reload during a recording on a real iPhone.
- Test: `node tests/five-day-plan-voice.e2e.mjs away`.

## Spoken reflections (trial, 23 Dec 2026)
- Kamel speaks or types after reading (a typed reflection skips only the speech step); it becomes short notes. Format (F3, his order): a title, "اللي شفته في …" / "What I saw in …" as bullets, then "ليا أنا" / "For me" as bullets. A1: his own words, only tidied, nothing added. Since 24 Dec 2026 (Kamel) similar points stand together, idea by idea, each followed by its own "ليا أنا" / "For me". The note keeps the flat lists `saw` and `me`; `groups` holds only places in them, so sorting (`GROUP_RULES`, its own AI step) can't change a word. A note without `groups` is sorted once by the page itself.
- Titles (`TITLE` in `api/_voice.js`): one short, complete truth, clear by itself, in one language, never a prayer. His good example: "ربنا مش مستعجل في البنا بتاعه"; his bad one: "أنا بأصلي إنك تعلمني أ-operate بالـ model بتاعك". The sorting step gives older notes a better title too and keeps a good one.
- Notes and Study Notes are always made in the language he used (`langOf`: Arabic with many English words is Arabic); an answer in the other language is refused. Translating comes after. B1: stays in the language spoken, Egyptian Arabic included. D1: Kamel only first, then everyone. Audio is not kept (he first took C1, then said saving it doesn't matter): text only.
- Trial page: `/five-day-plan/voice-trial.html` (`trial/`), API `api/voice-trial.js` + `api/_voice.js`. The API answers only on Vercel previews, which need Kamel's Vercel login; on the public site it is a 404.
- Speech to text: MAI-Transcribe-2.5 through Vercel AI Gateway ($0.10 an hour, no training). Its predecessor had the lowest error rate on Egyptian Arabic of the commercial services in arXiv 2611.19512. ElevenLabs Scribe v2 scored close but has no zero-retention or no-training commitment on the gateway. Kamel chose the free monthly credit first (P2), so guaranteed zero retention, which needs purchased credit on the Hobby plan, is off.
- Tidying: Gemini 2.5 Flash on the same gateway, two passes, about $0.02 a reflection. The second pass compares the notes with the transcript and may only return small find-and-replace fixes; one pass alone once dropped "بس" and reversed the meaning, and a second pass free to rewrite put the fillers back. Free credit doesn't open Claude or the newer Gemini models. Words in the result that weren't in the transcript are saved with the note (`added`) but no longer shown: Kamel read that list and "didn't understand what this means" (25 Dec 2026).
- Verses: each "what I saw" point gets the verse behind it when one clearly says it. The model names the chapters, the API gives it their real Van Dyke text, and it may only pick from those; the pick is looked up again, so a verse can't be invented (it can still be a weak match). References are set apart from his own words. Arabic opens the verse in place; English links to the NLT.
- Order on the page: his raw words, his reflection, then STUDY NOTES (his request): a Kingdom Principle that starts "As a man of God, I shall…" / "كرجل لله، …", one section per lesson he shared (verse, what the text says, points, application), practical actions, a closing question. Never a lesson he didn't share; ideas may be opened up in short statements. A second reader checks every line for Bible accuracy and invented lessons, and may only correct or remove single lines. It costs about $0.02 more a reflection.
- For Kamel, Study Notes speak to a married man of God. For everyone else the same rules are swapped (`FOR_ANYONE`) to "As a child of God, I shall…" / "عشان أنا من أولاد الله، …" and assume nothing about the writer.
- He asked for his other reflections as a secondary source. The trial page can't see the Journal, so that comes with the Journal version.
- NLT stays a link in the Study Notes too (copyright); the Van Dyke text is shown.
- The page turns any recording into 16 kHz mono 32 kbps MP3 (`src/lame.js`, LGPL) because Safari records MP4 and Chrome WebM, which the transcriber doesn't take, and Vercel limits a request to 4.5 MB.
- 24 Dec 2026: notes for Genesis 3 failed again and again on Kamel's iPhone. The log then showed why: our own language check (#45) refused what the AI made ("the notes came back in the other language"), every time. Now a second try names the language, and after that notes are kept (when he really mixed both) or translated, never refused.
- Same day, Kamel: "keep trying in the background … without the user having to click try again". One request (`make`) makes the reflection and then the Study Notes on the server, which goes on when the page is closed (up to 5 minutes; the result waits 3 days). The page keeps a list of what isn't finished (`five-day-plan-making`), asks how far it is, and tries again after 5 seconds to 5 minutes, at once when the page is opened or the internet is back. Finished steps are never made or counted twice. Out of credit: every 6 hours; daily limit: every hour. "Try again" shows only after 6 real failures. A reflection without Study Notes gets them on opening. A recording is only in memory, so that one step needs the page open.
- Safari gives up on a request after 60 quiet seconds (WebKit bug 165897), so other requests have a name too (`job`) and their answer is kept for 20 minutes. The page's own translating waits while notes are being made. Failures are logged in Vercel (the reason, never the words).
- 24 Dec 2026, Kamel: "something visual while creating it … create first the reflection points and tell the user that they can check the reflection points until the study notes get generated". He saw three moving designs (Dawn, Stars, Written page) and picked **V3, Written page**: the parts of the Study Notes are written one after the other (`vPage` in `voice.js`). The reflection opens as soon as it is made, with a line saying it can be read meanwhile; then "My Study Notes are ready" appears under it and nothing jumps. Since 25 Dec 2026 there is no such card: Kamel didn't understand "I can finish reading first." and asked to "just highlight the study notes section when it's ready and when I open it the highlight will be gone". The section gets the gradient edge and "Ready" (`vNew` in `voice.js`, kept on the device until opened); a closed card shows "Study Notes" in aqua. It shows the step, never a percentage. In all looks.
- 24 Dec 2026, Kamel: the last part of the Study Notes is titled "I need God's help to live this out" / "محتاج ربنا يساعدني أعيش الكلام ده" (it was "Lord, help me live this out"). It is a label in `NL` (`voice.js`), so saved notes and exports show it too.
- 24 Dec 2026, Kamel: "auto generate some key words tags that I can filter by later in the journal page to connect the dots of what I learn from the word of God". Out of three designs he picked **G3, The thread**, and then: "I don't want anything in the mobile to look bulky". So: plain words, a hairline and small dots (`topics.js`).
  - The Journal has two views, Reflections and Topics. A topic shows its reflections on one line in Bible order, then the topics found with it. Tapping one opens it, and Earlier / Later walk along the thread.
  - Topics come from one fixed list in both languages (`TOPICS` in `fiveday.cjs`), so the same lesson always gets the same word. The AI gives each reflection two to four, once, also the older ones (`vTag`). They are kept in the note (`tags`).
  - "Edit topics" at the foot of a reflection takes one away or adds one, also a word of my own (`~word`). What I chose (`mine`) is never replaced, also when the notes are made again.
  - Only reflections with notes have topics. Each costs one small AI request, with the same limits for other readers as the other steps.

## Three looks to choose from (23 Dec 2026)

Kamel asked for the best phone layout on every page of the plan, saw three designs, and chose to use all three daily before keeping one: **D1 Big and quiet**, **D2 Timeline**, **D3 By book**. They cover the story, setup, Today, Journal, the reader and My plan.

- Only the accounts in `REFLECTION_EMAILS` see the switch (the sync API's GET answers `looks: true`). Everyone else keeps the current design.
- Switch: the menu button at the top corner → Look. In "Current" it's in the account menu.
- All looks draw the same plan, ticks and reflections. The pick is kept on each device (`five-day-plan-look`), not synced.
- 23 Dec, evening: Kamel said the live looks didn't match the pictures he chose from, so every screen was rebuilt to the pictures' sizes and checked side by side at 390×844. Keep them that way: a new control goes in the menu or below, not into the designed screen.
- What the pictures don't show, kept on purpose: the missed days link, "Mark as read" and the small day arrows in D3, the folded Study Notes at the end of the D1 reader. Export is in the menu. The writing box opens from "What stood out to you?" and closes with Done.
- 24 Dec: Kamel asked "Why all this free space?" about the story cards (short text at the bottom, half the screen empty, as in the picture). On phones each card's words now grow to fill the card and sit in the middle (`lookStory`).
- 24 Dec, his other asks, same release (looks only, unless noted):
  - "Make it beautiful fluid smooth natural lively": `src/story.js`. Words light up one by one at a reading pace, and the card lasts as long as its words take; cards follow the finger; the sky brightens to dawn by the last card. Still with reduced motion. His Harrison text stays word for word.
  - Last card and the birth-year fold: one fact per line, never wrapping. It names the plan ("By 80, with the Five-Day Bible Plan") and counts with the chosen times a year. "Set up my plan" stays in view.
  - Birth year (everyone): it stays through Start over (the synced copy then holds only the year), a half-typed year never replaces it, and only emptying the box clears it (`by: 0`).
  - Sync (everyone): a begun plan is never replaced by a copy that wasn't begun. Before, typing a birth year on a new phone made that empty copy the newer one, and signing in put it over the real plan.
  - Menu: who is signed in comes first (photo, name, email, what it gives, Sign out). Signed out, the same promise sits above Google's button. The top bar stays while the menu scrolls.
  - My plan's sentence: one line per part, sized so "the New Testament four times," fits.
- The text size setting changes only what you read or write (reader, notes, writing box), never titles and lists.
- Code: `src/looks.js` (inlined in `app.js` at `/*@looks*/`) and `src/looks.css`, keyed on `html[data-look]`. My plan's sections are moved into folds and put back when leaving the looks.
- Test: `node tests/five-day-plan-looks.e2e.mjs`, same build as the other browser tests.
- **When he chooses:** make that look the only one, for everyone; remove the other two, the switch, `looks` in the API and the old markup it replaces.

## Back to the earlier phone design (Kamel, 24 Dec 2026, 23:06)

"Take me back to the version before that message and let's take it again from here." The message was "I don't want anything in the mobile to look bulky please". The slim phone styles (#52) and the soft cards (#53) are off the page; their code is in those pull requests. Topics went off with them (#54) and came back at 23:16: "First bring topics back". From here the design changes one thing at a time, shown to Kamel before it goes live.

## Today, from Kamel's sketch (25 Dec 2026)

He wants one look only ("the 4 looks are confusing me") and is leaning to "By book" (D3), with Today redrawn from his own sketch. Built in D3; the other looks and the switch stay until he says this is the one.

- Top: "Day 5 of 260", the short date ("Thu, 24 Dec"), then the five days of the plan's week: joined by a line like a path. A read day is filled with a tick, any other day fills along its edge with each chapter read, a missed day is dashed orange. The selected day has a thick edge: the progress itself is the selected border, never a second line around it (25 Dec, 11:04), and what is not read yet is white, black on light, orange on a missed day (11:14); a read day opens from filled to a full edge. The shape is being tried two ways (25 Dec, 10:48, "Do both and I will assess them"): Menu > Days > Rings / Squares, `dayWay` in looks.js. When he picks one, remove the other and the "Days" row. Swipe for other weeks.
- "On track!" (opens My plan), or how many days behind with "Catch up", which walks through the missed days in order. Dates never move.
- Per Testament: its name above a slim card (book, Read, progress, "Chapters 15–17 of 50", "Mark all read"), then one row to tick per chapter. The bar counts chapters actually read; Read goes on at the first unread chapter ("Read 16–17").
- "What stood out today?" on today only; other days keep "What stood out to me?".
- 25 Dec, 9:50: he chose the chapters as checkboxes inside the coloured card. It took too much space for the reflection to show; a tighter version (two chapters per line, finished cards folded to one line) he did not like. So the card keeps its size and the two cards sit **side by side**: he tried this against stacked cards on his phone and chose it at 10:33 ("Side by side wins"). Swipe, or tap the card that peeks in. The Old Testament is in front until it is read, then the New slides in by itself.

## Recordings made by mistake, and Cancel (25 Dec 2026)

He tapped record by mistake, stopped at once, and notes were made from "So."

- A recording under 3 seconds asks before anything is sent; one with fewer than 6 words asks before anything is saved or made: Yes, go on / Record again / Cancel (`SHORT`, `FEW` in voice.js). Written words ask too, when "Make my notes" is tapped with fewer than 6 words (Kamel, 25 Dec: "At least it has to be a sentence"): Yes, go on / Keep writing. It asks and doesn't block, because a true sentence can be shorter ("God is with me").
- Cancel shows while recording, while the words are written down, and while the notes are made. Before the words are written down the recording is thrown away (`vDropRec`). After that my words stay as a note to edit, remove or make notes from later, and a reflection already made stays without its Study Notes.
- The server stops before its next step (`DELETE ?job=`), so no credit goes on it. A note cancelled before its Study Notes carries `stopped: true`, so no device starts them by itself.

## Swiping between days, and one corner radius (25 Dec 2026)

- A finger moving left or right on Today goes to the next or previous day, in every look (`touchstart`/`touchend` before the `#today` click handler in `app.js`; mirrored in Arabic). On the two cards it first slides from one card to the other; past the last or first card it changes the day. The strip of days still slides by itself. It does nothing while writing or recording, for slanted moves, or from the outer 20px, which is Safari's own Back.
- Kamel: "Let the radius be the same in all". Day squares, book cards, reflections, photos and the writing box are all 6px in the looks. Buttons stay pills and ticks stay round.

## The reflections section (25 Dec 2026)

Kamel's four asks: smaller titles (15px in the looks, 16px in Arabic); topics that look like tags (thin 6px outline, `.tw`); Study Notes first, then "Reflections" / "التأملات" (was "My reflections"), also in the full-screen reader; "My own words" the same label, size and height as the other sections, still at the foot of the reflections. The exports keep their order.

`vnSave` drops a save when the reflection was removed while it was on its way (topics or a translation made after the notes could bring it back).

**Points that open, and two inner cards** (Kamel, 25 Dec 2026, 19:41: "it looks a very long wall. We need to make them like the study notes, expandable points"). Each idea is one closed line, its first words up to where the sentence pauses (`leadOf` in `voice.js`: his own words, never a made-up title). Opened, the same line goes on with the rest of the sentence, then the verse, the other points of that idea and its "For me". A single idea starts open, and so do all while searching the Journal. Print and export stay in full. Study Notes and Reflections are cards inside the reflection's card (`.card .part`); the Kingdom Principle keeps only its side line there, so there is no third box.

**E2 Light** (Kamel, 25 Dec 2026, 20:02: "I need a visual elegance"; out of E1 Quiet, E2 Light and E3 Page he picked E2). An open reflection has a soft light from its corner, Study Notes an aqua to blue wash, points a round chevron, "For me" its own softly lit panel. Translate, Edit and Remove are plain words at the foot of the card (`cardBody`), "Open all" sits beside the heading. All in `style.css` under "E2 Light", only inside `.card`; the full-screen reader keeps its own style.

**Copy icon** (Kamel, 25 Dec 2026, 20:42: "I need a copy icon if I want to copy any reflection"). Beside the arrow of every reflection card, open or closed, and in the reader's top bar (`copyText`). It copies the whole reflection in the language shown, as plain text with the verse references: title, what I saw, "For me", then the Study Notes. Without notes it copies my own words.

## The Home Screen app (Kamel, 25 Dec 2026)

He sent iPhone's Add to Home Screen sheet (a plain "F", a long name) and said "Let's make it world class". From pictures he chose I1, the open Bible, **without the cross**; the name **Five-Day** (N1; "الخمس أيام" when added from the Arabic page); and a daily reminder (R1).

- Pictures: `app/`, drawn by `tools/app-icons.mjs` (`NODE_PATH=$(npm root -g) node tools/app-icons.mjs`). The launch pictures match iPhones by width and pixel ratio only, because iOS 27 misreads the height (WebKit bug 326500). The same drawing, `.openm` in page.html, then draws itself in under a second. Only in the installed app; never with reduced motion.
- No internet: `app/sw.js` keeps the last page and fonts. The newest page wins; the saved one is used only when the network fails or takes over 3 seconds. Nothing under `/api` is ever kept.
- A new Home Screen app gets a copy of Safari's cookies, not its storage. The sign-in is a cookie already; language, colours, look and text size are now also in one (`fdp-prefs`).
- Reminder (`src/homeapp.js`, `api/five-day-plan-push.js`, `api/five-day-plan-remind.js`, `api/_push.js`): in the menu, for signed-in readers with a plan. On iPhone only the installed app can have it. It names what is left to read, says nothing when the day is read, and on Friday and Saturday speaks only when a day was missed. Vercel Schedules (`vercel.json`) runs every 15 minutes and on the Hobby plan can start 15 minutes late, so the page says "around". The site's key pair is made once and kept in Redis (`five-day-plan-push-key`): never delete it, or every reminder stops.
- Tapping a reminder only brings an open app forward, never reloads it, so a recording goes on.
- Not tested on a real iPhone yet: recording while in another app (one report says the installed app loses the microphone, although Safari keeps it), Google's sign-in window, and the reminder itself.
- Test: `node tests/five-day-plan-app.e2e.mjs`, same build as the other browser tests.

**Round or square** (Kamel, 25 Dec 2026, 20:55: "How about making the reflection cards also round or square so that they match each other?"). In By book the corners follow Menu > Days (`cardShape`, `html[data-shape]`): with Rings the reflection cards are round, and so are the book cards, tags, photos and Journal tiles (24px outside, 15px inside, tags as pills), because he also asked for one radius everywhere; with Squares all are 6px. A fold now rises in only when it is opened by hand (`.op`), so a redraw no longer moves the words.

**E2 Light in the Journal** (25 Dec 2026, after his pick of E2 for Today's card). A reflection opened from the Journal has the same light: on the page itself, behind the title and the bar, with the Study Notes or the Reflections in one lit card (`.card.lit`), the points, circles and "For me" as on Today, larger text for reading. The switch and the card follow Menu > Days too. The Study Notes / Reflections switch stays. The Current look's reader uses the same parts.

**A quieter card foot, Record, and photos** (Kamel, 26 Dec 2026).
- "This part needs to be visually cleaner": of K1 icons only, K2 one line with three dots, K3 two words, he took K2 (he first wrote K3, then "No I meant k2"). The topics are one line that slides, soft, without outlines; Translate, Edit my words, Edit topics and Remove are behind the dots (`.cfoot`, `.cmore`).
- "Let voice memo button be a secondary button I can reach from a small down arrow inside the record button": `recBtn`. Both menus are the same small `.pop`.
- "Hide the add photo feature, I'll tell you if I need it one day": `photoAdd` in app.js. Photos added before still show and can be removed; the test turns it on to keep it working.
- "The study notes ready highlight shall become normal when I open it": it only cleared for a day's first reflection; a second one (key 20.1) stayed lit. Fixed, with a test.
- The writing box: R1 one card with words, R2 one round button, R3 open page (sketch-today/writing-box.png) were all refused ("None of the Rs"). Don't propose them again.
- Voice memo, 00:42: "Hide the attach voice memo feature, I'll tell you if I need it one day": `memoOn` in voice.js. Record is one plain button; the test turns the arrow on to keep it working.
- Grey text, 00:47: "No need to add the gray text. Keep them all in a privacy page and have it inside the menu": the hint and AI line under the writing box and "Translated by AI" under a translation are gone; the privacy page says it all, and Privacy is a row in the menu (a link in the account box in the Current look). Errors and what is running still show. Keep `hub/pages/privacy.html` true to what the plan does: it is now the only place that says it.
- 26 Dec, 09:41: "Done and make my notes look confusing to what the user would understand". One step at a time: the box has only Record and Done (Done is the main button once something is written); after Done, the closed card has one button, "Make my Study Notes". A recording still makes its notes by itself.
- 26 Dec, 10:13: "Let the buttons be in the right and inside the text box. Let record be an icon and done be a right mark. Let the text formatting also be down with 2 buttons. Let the text box expand … up to a limit then I scroll". One box (`.redit`): the words, then one row (`.wfoot`): formatting at the start, Record and Done as icons at the end (mirrored in Arabic). While recording, or when it asks something, the formatting steps aside. The words grow to 250px, then scroll. The bright frame became a soft line.

**26 Dec 2026, morning, four asks from daily use:**
- 10:28: "instead of showing another CTA for making the study notes, … ask me if I need to create the study notes now or continue editing". The check mark keeps the words and opens a question (`#askSheet`, `vAskMake`): "Yes, make them" or "Continue editing" (back in the box, at the end of the words). Closing it is fine: the open card's three dots have "Make my Study Notes". Not asked when nothing changed. A few words get one more line, that a sentence is better. This replaces the button under the card (09:41). A recording still makes its notes by itself.
- 10:29: "Allow 2 more levels smaller text": `SIZES` begins at -2, so sizes saved before keep their number. Small labels stop at 10px. The writing box stays at 16px or more, or the iPhone zooms in.
- 10:31: "When the card has all its reading done it needs to look different enough that it's done": the colour leaves the book card and stays as a closed border, like a finished day's ring (`.kb.on`). An unread card is unchanged.
- 10:34: "Find a better placement for the copy icon instead of seeing it look that noisy": gone from closed cards; in an open one it sits at the foot, beside the three dots.
- 10:25: "How can we improve the writing experience to have the text both stay in the screen fully while eliminating all distractions". 10:40: "I need to try p1 and p2 to assess". Both are in, in the looks only, on phones: Menu > Writing > Full page (P1) or Floating (P2), `html[data-write]`. `writing()` in app.js sizes the box to the visual viewport, since iOS doesn't shrink the page for the keyboard; the check mark, or closing the keyboard, brings the page back where it was. Safari's own bar and address pill can't be hidden by a page. When he picks: remove the other one and the row, and drop `look()` in `writing()` so every phone has it.
- 10:47 and 10:56: "use the white space by using 2 columns which will also minimize the card height", C1: the chapters in the book card stand in two columns (`.kchs.two`). A name too long for half a card becomes "Chapter 15" (`long` in looks.js); a day with two books and a long name keeps one column. The test measures all 260 days. (On 25 Dec he refused two per line together with folded cards; this is his own ask.)
- 10:51: "sometimes a person decides to start today, which could be Tuesday … keeping the rule of in the next new week it will always be like Sunday to Thursday". T1, Day 1 is today: `start` stays the Sunday of that week and `lag` counts the reading days before Day 1 (`F.startOn`), so saved plans and the server needed no change. The first week is short, a 53rd week holds the rest. On Friday and Saturday Day 1 is Sunday. The calendar offers any Sunday to Thursday. A Day 1 that passed before the plan was begun becomes today.
- 11:08: "Can I remove these and have a close icon inside the card to close it", about Safari's address pill and its bar with the arrows and check above the keyboard. A page can't remove either; the pill is gone in the Home Screen app. Added: a close icon in the corner while writing on a phone (`.wx`, `vShut`): the words are kept and nothing is asked, unlike the check mark. The page behind the floating box is also darker, and the last line no longer fades.
- 11:09: the finished card as a border without fill (`.kb.on`): "I don't like it show me other better options". Drawn: Q1 check by the name, Q2 deep color, Q3 turns green.
- 10:57: N1 "Notes first" (`partsHtml` with `foot`, `.sn1`, `.rf1`): an opened reflection is its Study Notes at once, lying on the card, under one title; "My reflections" / "تأملاتي" is one quiet line at the end that opens in place, with my own words at its foot. Notes that arrive while the card is open stay one marked line ("Ready") until I tap it, so what I'm reading doesn't move. A search in the Journal opens the reflections too. The full-page reader keeps its switch. The line "Study Notes open up my ideas…" is off the card; the privacy page says it.
- 11:31 (26 Dec): the finished card is a green overlay with one check in its middle (`.kb.on::after`, `.kdone`), Kamel's own idea instead of Q3's green card. The book's name and Read stay on top; a tap on the check makes the whole reading unread (one chapter alone can no longer be taken back on a finished card in By book).
- 11:33 (26 Dec): "My reflections" at the end of a card opens that reflection in the Journal, on Reflections (`toRefl`). Closing the reader goes back to Study Notes first.
- 13:58 (26 Dec): a wave of my voice while recording (`vWave`): the real level from the microphone, dots in silence or when the phone turned the microphone off. It only listens beside the recorder.
- 27 Dec, 10:02 screenshot: the bottom bar and the background stood 297pt too high in the Home Screen app. Measured on the screenshot: the fixed layer is moved up whole, not made smaller, by about the keyboard's height. That is iOS 26 leaving `visualViewport.offsetTop` above 0 after the keyboard closes (Apple forum 800154, WebKit 297779). `vvSeat` nudges the page, and takes back what stays (`html.vvoff`). Can't be reproduced here: the test fakes the offset.
- 27 Dec, 10:04: the copy icon asks: My Study Notes, My reflections, My own words, or all (`copyAsk`). With only my own words it copies at once.

## Personal journal (28 Dec 2026)

Kamel: "a plus button before everything that will allow me to add a personal journal note", two kinds of journal in different folders, "and I can switch between both, or have one view that has everything". When finished: not Study Notes, but "organizing everything I have said in points and paragraphs with title in case needed".

- **Where:** Journal tab, `src/mine.js`. The row on top is the plus, then All · Bible · Personal (`#jFold`). It always opens on All. The writing box is in `#jNew`: the same editor, recording, full page and floating box as a reflection.
- **Data:** `state.mine = { "<ms it was begun>": { d, note, sn?, t } }`. A removed entry stays with an empty note and its `t`, so no device brings it back. Entries merge one by one by `t`. Pages send `v: 4`; `keepMore` protects entries from older pages. The key works like a day's key everywhere (`isMine(k)`, `dateOf`, `noteOf`, `recSet`, `vnOf`).
- **Organized note:** saved like a reflection's, `{ kind: "mine", lang, title, parts: [{ h, items: [{ k: "p"|"b", s }] }], checked, tr }`, made by `tidy()` in `api/_voice.js` (`make` with `mine: true`). Everything said stays, only in order; nothing is added. Always a title and a heading for each part (Kamel, 29 Dec).
- **Connections:** the 6 latest personal entries go along as `others` when Study Notes are made, so a note may link to one (`connect.at`). Nothing is added to the personal entry. They have no topics.
- **Start over and Export ask every time** (Kamel): keep or delete the personal journal; which journal to export.
- **Ours, not Kamel's words** (told to Kamel, may change): the row's design, asking before organizing typed words, "My own words" closed at the foot.
- Test: `tests/five-day-plan-mine.e2e.mjs`.

**A photo of a written page** (Kamel, 29 Dec 2026: "allow adding a photo, and read this photo … transform all its text into text").
- The camera beside Record, only in the personal box. The photo stays with the entry (`state.mine[k].ph`, up to 6; pages send `v: 5`), and its words go into the box line by line to check: underlined is bold, boxed is `[**…**]`, a drawn line is `---` (`<hr>`), each line in its own direction. Words the AI wasn't sure of are named under them.
- `POST {photo}` → `readPhoto()` in `api/_voice.js`: one reading, then a second look that may only correct or add lines. The sent picture (2200px) isn't kept; the saved copy is 1400px, at most 260 KB. Upstash's free 256 MB holds about 1,000 for the whole site.
- **Ours, not Kamel's words:** Done asks nothing. Start over keeps or deletes these photos with the entries.
- Reading (29 Dec, evening): plain text first, which got far more of Kamel's Arabic right than asking for JSON; then a second look for corrections and unsure words. A bad answer is mended or the page is read the other way, because a page of Kamel's failed six times in a row. The log says how an answer ended, never its words.
- Copied verses: `api/_quotes.js` finds the Van Dyke verses a page seems to quote, and the second look compares hard words with them; the page still wins where Kamel changed a verse on purpose. Then `mendQuotes` puts the verse's word where the reader wrote a word that doesn't exist beside a word of that verse.
- **Organized by itself** after Done (Kamel, 29 Dec, evening: "it didn't apply formatting on it with a title"), in the wording of the page: `make` with `page: true` skips the Egyptian pass.
- Reader: on Kamel's own page (Arabic handwriting) Gemini 2.5 Flash got words wrong in every try, also with closer pictures of parts of the page (worse). The newer models are closed to the free credit. So (Kamel, 29 Dec) the free one reads first, and only a page with Arabic handwriting is read again by Claude (`api/_claude.js`, `ANTHROPIC_API_KEY` in Vercel, paid per page). Without the key, or when Claude fails, the free reading stays.
- Test: `tests/five-day-plan-photo.e2e.mjs`.

**All as cards** (Kamel, 29 Dec 2026: "each in a separate beautiful card … tap on any card to open in a full screen with a fluid smooth beautiful natural animation and scrolling down would turn it back in a card").
- `src/cards.js`: All and Personal are cards, newest first; Bible keeps its own list and topics. A tapped card grows into the reader on a spring. It goes back with the back button, a pull down at the top, or scrolling on past the end (finger or wheel). Reduced motion: no zoom.
- **Changing the kind:** three dots, or "Personal ⌄" in the writing box. To Bible asks which reading (the day of the entry's date is chosen); to personal asks first when Study Notes would be lost. Photos move with it (`POST {move}`).
- A day holds one reflection per slot (`slotFree`), so a changed entry never replaces another.
- Test: `tests/five-day-plan-cards.e2e.mjs`.

## Backup in Google Drive (Kamel, 28 Dec 2026)

He asked for a daily backup that never loses data, that he can read and change himself in Drive "for example, as markdowns", in everything (own words, reflections, Study Notes, both titles), and "you always read from that latest backup". Read as two-way: what changes in the app goes to Drive, and what he changes in Drive comes back.

- Code: `api/_drive.js` (Google's permission and the run), `api/_drive_md.js` (reflection → Markdown → reflection), `api/five-day-plan-drive.js`, `api/five-day-plan-drive-daily.js` (every night, 01:00 UTC), `src/drive.js` (the row in the menu). It also runs when the plan is opened and 15 seconds after a change. A file has the app's order (Kamel, 29 Dec: "The backup should have what is in the app"): Study Notes or organized words, reflections, then my own words. Reading a file back doesn't depend on the order.
- Only the accounts in `REFLECTION_EMAILS` see it (`drive: true` in the sync API's GET). Needs `GOOGLE_CLIENT_SECRET` in Vercel (Production), the Drive API turned on, and the redirect address `https://bible.kamelnabil.com/api/five-day-plan-drive` in the Google client. Without the secret the row is hidden. The Google app must be "In production", or Google ends the permission after 7 days.
- Permission is `drive.file`: only files this site made. A new file he makes himself in the folder is not seen. The lasting key is stored encrypted with the client secret; a new secret means connecting again.
- In Drive: `Five-Day Bible Plan` / `Bible journal`, `Personal journal` (`state.mine`), `Photos`, `Safety copies` (one JSON a day with everything: 30 days, and the first of each month), `Removed from the app`, `Other versions`.
- The files on Drive carry what was the same last time (`appProperties`: k, h, m, w), so a run can stop anywhere, and connecting again makes no doubles. `w` is a hash of my own words: an entry that changes its kind (personal or Bible) keeps its one file, which moves to the other folder.
- Google Docs edits .md files since October 2026 (phones since 17 December) and rewrites them in its own style. So a file has only headings, bullets and paragraphs, and `apply()` compares with our own file read back: only what he really changed changes. After an edit the file is left as he wrote it until the app changes that reflection.
- Changed in both places: the newer one stays, the other goes to `Other versions`. An emptied or deleted file never empties the app: it is written again. Removing a reflection is done in the app. The version of the notes before an edit stays in Redis for 30 days.
- After an edit the translation is dropped and made again by the page. Taking the Study Notes out of a file sets `stopped`, so the page doesn't write new ones.
- `PUT` in `api/_sync.js` now merges with what is saved (`merge`), because the server changes the plan too.
- Tests: `tests/five-day-plan-drive.test.mjs`, and `tests/five-day-plan-drive.e2e.mjs` (same build as the other browser tests). Both play Google.
