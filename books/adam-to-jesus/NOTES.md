# Adam to Jesus: decisions

- **Who it is for (26 Dec 2026):** youth, during a study or reading on their own.
- **Why it is small:** Kamel first asked for the tree "till the last person in the Bible" and picked every recorded name, then said "I don't want to build something that is not useful". Agreed instead: the main line from Adam to Jesus with 40 to 60 key people, each with one line on why they matter and a passage. Add names only when readers look for them.
- **The test:** show it to 3 to 5 youth and ask "How is Ruth connected to Jesus?" The search box and the "How ... connects to Jesus" part of the card answer exactly that.
- **Missing names (30 Dec 2026):** Kamel saw that names such as Abram's brothers were missing and asked for a fix. Read as: the close family (parents, brothers, sisters, wives, children) of everyone who has a card, not every name in the Bible. Nahor, Haran, Milcah, Iscah, the other eight sons of Jacob and Dinah now have cards, and Lot stands under his father Haran. The other relatives are in `data/family.json`, shown on the person's card and, for the main line, under a "More of the family" button on the tree; the search finds them too. Jesus' brothers are labelled "Named as his brothers", without choosing an explanation, because churches differ. The nations of Genesis 10 after Noah's grandsons stay on `/nations/`.
- **72 people** in `data/people.json`: `m` is the main line, `of` a wife shown beside her husband, `child` her child on the line, `p` the parent on this page, `far` a dashed line (names in between not shown, or only the tribe is given), `gap` the names skipped before a person, `w` the one line, `v`/`also` what to read, `r` the verse for the family link.
- **The line** follows Genesis 5 and 11, Ruth 4, 1 Chronicles 3 and Matthew 1. The kings Matthew passes over are in the gaps. Luke 3 gives other names from David to Joseph; the page says so on Nathan's card and under "Good to know", without choosing an explanation.
- **Tribe only:** Paul (Romans 11:1), and Esther through Mordecai (Esther 2:5-7). People with no recorded line to the tree, such as Peter, are left out.
- **Questions** are one per part, in "my" voice, for the group or alone.
- **The card keeps one height,** so the arrows do not move while stepping through people.
- **After changing references:** `node tools/verses.mjs adam-to-jesus`.
