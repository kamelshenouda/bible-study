# Adam to Jesus: decisions

- **Who it is for (26 Dec 2026):** youth, during a study or reading on their own.
- **Every name, the important ones highlighted (30 Dec 2026):** Kamel's words: "Yes all names that are mentioned. And highlight the close important ones then." This replaces the small version of 26 Dec (key people only) and the close-family step of the same morning. The tree still opens with the 74 people to know first; the rest open family by family, from top to bottom, never sideways.
- **All the names** are in `data/names.txt`, an outline by father. `node tools/names.mjs adam-to-jesus` turns it into `data/names.json` and checks that each Arabic name is in its Van Dyke verse; `--left "1CH 1-9"` lists the names of a passage that are not in the outline. `~` means "from that family, but the names in between are not given" (shown under "Also from the family of ..."), `^` a people and not a person.
- **Highlighted** are the people with a card in `data/people.json` and the ones with a one-line note in `data/notes.json` (Jabez, Caleb, Bezalel, Daniel and others).
- **Left out:** people the Bible names with no family link to the tree (Peter, Pilate, Goliath; Kamel was asked about these), and most of the long lists of returning families in Ezra and Nehemiah. One person may stand twice where two lists cannot be matched for certain.
- **The test:** show it to 3 to 5 youth and ask "How is Ruth connected to Jesus?" The search box and the "How ... connects to Jesus" part of the card answer exactly that.
- **Relatives without a name (1 Jan 2027):** Kamel asked "Where are Lot's kids and wife". Moab and Ben-ammi now stand under Lot on the tree. Close relatives the Bible mentions but does not name (Lot's wife and daughters, Noah's, Cain's, Paul's sister) are on the card as "her name is not given" (`...NoName` in `family.json`).
- **Wives, mothers and in-laws** are in `data/family.json`, shown on the person's card and found by the search. Jesus' brothers are labelled "Named as his brothers", without choosing an explanation, because churches differ.
- **74 people** in `data/people.json`: `m` is the main line, `of` a wife shown beside her husband, `child` her child on the line, `p` the parent on this page, `far` a dashed line (names in between not shown, or only the tribe is given), `gap` the names skipped before a person, `w` the one line, `v`/`also` what to read, `r` the verse for the family link.
- **The line** follows Genesis 5 and 11, Ruth 4, 1 Chronicles 3 and Matthew 1. The kings Matthew passes over are in the gaps. Luke 3 gives other names from David to Joseph; the page says so on Nathan's card and under "Good to know", without choosing an explanation.
- **Tribe only:** Paul (Romans 11:1), and Esther through Mordecai (Esther 2:5-7). 
- **Questions** are one per part, in "my" voice, for the group or alone.
- **The card keeps one height,** so the arrows do not move while stepping through people.
- **After changing references:** `node tools/names.mjs adam-to-jesus`, then `node tools/verses.mjs adam-to-jesus`.
