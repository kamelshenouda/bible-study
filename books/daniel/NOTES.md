# The Life of Daniel: decisions

- **Scope:** backstory starts at Hezekiah showing Babylon's envoys his treasures (2 Kings 20, Isaiah 39) and runs to Daniel 12, with context from Kings, Chronicles, Jeremiah, Ezekiel and Ezra. Each Daniel chapter is split into its turning points; 53 milestones.
- **Order:** where Kings and Chronicles differ (e.g. Jehoiakim and Jehoiachin), follow the Scripture wording and show both. Daniel 1 is Jehoiakim's third year (605 BC); Jehoiachin's exile is 597 BC and has its own milestone.
- **Views:** chronological Timeline (map of reigns as the hero, then the River or the Descent, switchable) and Chapters 1–12. Story mode plays slide by slide (slow enough to read, holds while a verse popover is open) and opens a vertical reading journey in place.
- **Visions:** a short "meaning and fulfilment" box: what the text itself says, then labelled history and interpretation, then Wiersbe's reading labelled as his view.
- **Daniel's age** on every milestone: born about 620 BC (about 15 in 605, Daniel 1:4 "young men"). Error = 2 years + the date uncertainty of that milestone (tables `DATEU` and `CHU` in `src/app.js`); accuracy = 100 × (1 − error/age). A tooltip explains the calculation.
- **Verse tooltips:** the AVD tooltip shows the Van Dyke verses and says to click for Bible.com; the NLT tooltip says the text isn't shown and to click for Bible.com. Van Dyke text cross-checked against two independent copies.
- **Wiersbe** (Be Resolute): a collapsed section in each Daniel milestone (chapter title, his section heading, one short quote, his teaching summarized, a "For your life" question, the source line); his readings in the six vision boxes; his closing review "A Resolute Man God Greatly Loved" with nine traits linked to milestones. His view is dispensational and premillennial and is labelled as his.
- **Hidden for now:** cross-book threads (built, hidden with CSS `#thr{display:none}`).
- **Design:** Premium, no grid, dark by default; the map of reigns is the full-width hero with motion.
- A private copy also lives as a Claude artifact (claude.ai/artifact/1H8buVR4eRakgo81KAtiqb). The live site is the source of truth now; the artifact isn't updated from here.
