# Five-Day Bible Plan — notes

- 260 reading days: 52 weeks × Sunday–Thursday. OT 929 chapters spread evenly; NT 260 chapters read 1, 2 or 4 times (k chapters a day).
- Saved on the device (localStorage `five-day-plan-v1`): `{start, nt, st, days: {i: {done, note, t}}}`.
- Sync: Google sign-in, API `api/five-day-plan.js`, Redis key `five-day-plan:<sub>`. Merge: newer settings win (`st`); each day keeps its latest change (`t`), so unticks and deleted notes aren't undone by another device.
- Ported from the claude.ai artifact "Five-Day Bible Plan". Progress saved inside that artifact can't move here automatically (different storage).

## Views and getting back on track
- **Plan** holds the intro, key numbers, weekly rhythm, setup, year chart and every day. Before you begin it is the whole page (with "Begin my plan"); settings never need sign-in.
- Once begun (`on: true`) tabs appear: **Plan · Today · Journal** (tab bar: top on desktop, bottom on phones; `#plan` / `#journal` in the URL).
  Plan holds "Your plan" (change start or NT pace any time), Read later, the year chart and every day.
- Tracking only shows what's done (days, chapters, this week, finish line). No "behind".
- Missed readings show as a gentle catch-up card; on rest days the oldest two can be ticked there.
- After 10+ missed, "Welcome back" offers three choices (shown again only if 10 more pile up; `ack`):
  - Keep going: `lag` shifts the plan later so the first unread reading is today.
  - Join today: `mode: "today"`, missed readings wait in Plan → Read later.
  - Spread it out: `mode: "spread"`, one extra reading a day (two on rest days).
- Changing the start date resets `lag`, `mode` and `ack`. All of these are settings and sync via `st`.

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
