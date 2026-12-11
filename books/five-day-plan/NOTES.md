# Five-Day Bible Plan — notes

- 260 reading days: 52 weeks × Sunday–Thursday. OT 929 chapters spread evenly; NT 260 chapters read 1, 2 or 4 times (k chapters a day).
- Saved on the device (localStorage `five-day-plan-v1`): `{start, nt, st, days: {i: {done, note, t}}}`.
- Sync: same Google sign-in as /reading-plan/, API `api/five-day-plan.js`, Redis key `five-day-plan:<sub>`. Merge: newer settings win (`st`); each day keeps its latest change (`t`), so unticks and deleted notes aren't undone by another device.
- Ported from the claude.ai artifact "Five-Day Bible Plan". Progress saved inside that artifact can't move here automatically (different storage).
