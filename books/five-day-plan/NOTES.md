# Five-Day Bible Plan — notes

- 260 reading days: 52 weeks × Sunday–Thursday. OT 929 chapters spread evenly; NT 260 chapters read 1, 2 or 4 times (k chapters a day).
- Saved on the device (localStorage `five-day-plan-v1`): `{start, nt, st, days: {i: {done, note, t}}}`.
- Sync: Google sign-in, API `api/five-day-plan.js`, Redis key `five-day-plan:<sub>`. Merge: newer settings win (`st`); each day keeps its latest change (`t`), so unticks and deleted notes aren't undone by another device.
- Ported from the claude.ai artifact "Five-Day Bible Plan". Progress saved inside that artifact can't move here automatically (different storage).

## Today: the simple tracker (Dec 2026, from Kamel's YouVersion screenshots)
- Tabs are Plan · Today. Today is a strip of all 260 reading days (day number, date, a tick when read, a dot when half read; today's date is the gradient pill), "Day N of 260", then two rows to tick: the Old Testament reading ("Genesis 40–42") and the New Testament reading, one item each (Kamel preferred ranges over one row per chapter). "Start / Continue reading" opens the next unticked reading on Bible.com (NLT, or AVD in Arabic). The reflection box opens from "Add a reflection" (or shows when the day has one).
- My journey (chapters and books, bookshelf, year ring, moments, reflections) is folded under "My journey" below the day; open or closed is remembered on the device.
- The pill by the heading says "4 missed days" (or "Your plan") and opens the plan sheet: % read, start and end dates, progress bar, the missed days (tick a whole day, or open it), and "Catch up now".

## Catching up (Harrison's way)
- Kamel wants to finish within the year, so catching up never moves the dates. "Catch up now" starts a catch-up session: Today opens the first missed day with a "Catching up · day 1 of 4" bar; finishing a day moves on to the next missed one; "Stop" goes back to today. The session isn't saved (it's one sitting).
- On rest days (Fri/Sat) with missed readings, Today invites you to catch up, like General Harrison after a battle.
- The old "Welcome back" box (keep going / join today / spread it out) is gone. Plans that already used `lag` or `mode` keep them; Plan → Read later still lists missed readings.
- The story (see below) is General William Harrison's story exactly as Kamel wrote it himself in EN and AR (21 Dec: he asked for his text word for word; it is his own short telling, not the book's, which is much longer). Credit line: R. Kent Hughes, Disciplines of a Godly Man. Psalm 119:97–100 as he gave it (WEB in English, Van Dyke in Arabic). Never paste the book itself.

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
- No plan begun (`state.on` false): the page is the story, General Harrison told as 11 tap-through cards (stories style, S3 typography) in Kamel's own words, every line, EN + AR (`story` in the strings). Tap right/left, arrows, swipe, hold to pause; each card waits by word count. The last card, "How about you?", opens the plan.
- "Set up my plan" pill at the top right for everyone. The plan (setup, key numbers, week, year, every day) is a full panel that grows out of the pill (clip-path) and shrinks back; #plan in the URL, Escape or × closes. Begin my plan → Today.
- Plan begun: Today · Journal tabs only. The story stays one tap away from the panel ("Read the story", #story).
- Until 80 or 90 (21 Dec; Kamel first chose 70/80, then asked for 80/90 with age and years left shown): birth year only (`by` in the plan, synced), 80 or 90 chip (`to`, default 80; Psalm 90:10 shown), on the story's last card and in the plan panel. Years left × ot / nt a year (`F.lifetime`); past that age it shows the next 10 years.
- Only 80 (23 Dec, Kamel): the 80/90 choice and Psalm 90:10 are gone, the count always runs to 80 (old synced `to: 90` is ignored). A new plan now starts at the New Testament once a year (was 4×), so the first count reads OT once, NT once.
- Card 11 "Why day after day" (21 Dec, from Kamel's highlighted Hughes page): one short exact Hughes line ("You cannot be profoundly influenced by that which you do not know."), the rest of his paragraph in our words as chips (home, children, work, decisions, inner life). The rest of the Hughes paragraph is not pasted (copyrighted, public page); the Psalm stays in WEB/Van Dyke, not the book's ESV.

## WhatsApp reminders (23 Dec 2026)
- Kamel chose OpenWA (open-wa.org, github.com/rmyndharis/OpenWA) with a spare number, knowing WhatsApp may block it, over Meta's official API. Today's reading and reflection first; a morning message, plus one evening nudge only while the day is open. Only Kamel for now.
- `api/_reminder.js` writes the messages (EN and AR), `api/five-day-plan-reminder.js` sends them and hears the replies. Vercel Schedules (`schedules` in `vercel.json`, Cairo time) calls it morning and evening; on the Hobby plan a run starts within 15 minutes of the hour. To change a time, edit `vercel.json` (before 15:00 counts as morning).
- Message format M2 (Kamel, 23 Dec): bold headings with one emoji each (Read, Reflect), 7:00 AM and 9:00 PM Cairo. English first.
- Replying "done" / "تم" / ✅ (the whole message) ticks the day that was last reminded about, also after midnight. Fri/Sat: one morning invitation, only if a day was missed; "done" then ticks the first missed day.
- Saving the plan now merges with the synced copy, so an open page can't undo a tick made from WhatsApp.
- OFF until all of these are set in Vercel (Production only): `OPENWA_URL`, `OPENWA_API_KEY`, `OPENWA_SESSION_ID`, `OPENWA_WEBHOOK_SECRET` (16+ characters), `REMINDER_PHONE` (digits with country code), `REMINDER_EMAIL` (the Google account that syncs the plan), `CRON_SECRET`. Optional `REMINDER_LANG=ar` and `REMINDER_NAME` (the name in "Good morning, …"). Never in the repo. After setting them, open the plan signed in once: that links the reminder to the plan.
- Gateway: one small always-on container (`ghcr.io/rmyndharis/openwa`, pinned version) with a volume at `/app/data`, `ENGINE_TYPE=baileys` (about 200 MB), `AUTO_START_SESSIONS=true`, `RESOLVE_LID_TO_PHONE=true` (without it a reply may carry a privacy id and be ignored). Pair the spare number there; add a webhook for `message.received` to `/api/five-day-plan-reminder` with the webhook secret. Give Vercel an operator key limited to this session and Kamel's chat, never the master key.
- Host: Railway's free plan (Kamel, 23 Dec), template railway.com/deploy/openwa. A free service sleeps after 5–10 minutes without outbound traffic; the open WhatsApp connection should keep it awake, and the sender wakes it and waits up to about a minute anyway. Free usage is $5 a month; when it runs out the service stops until the next cycle.
