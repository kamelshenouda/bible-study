# The Nations of Genesis 10 (Genesis 4, 5, 10 and 11:1-9): decisions

- **Name (26 Dec 2026):** first "From Adam to the Nations"; renamed so it does not look like Adam to Jesus on the home page. Same address, `/nations/`. Noah's card in Adam to Jesus links here.
- **Asked for (26 Dec 2026):** "an interactive visual hierarchy for Genesis 10". Built as a family tree at `/nations/`. Kamel asked to publish it the same day.
- **Adam to Noah (asked for 26 Dec 2026):** the ten generations of Genesis 5 are the trunk, always open, one under the other. Cain (with his line, Genesis 4:17-22) and Abel branch off Adam in a quiet grey. Lifespans on the cards are the numbers in Genesis 5. Wives (Eve, Adah, Zillah) are named in cards and scenes, not drawn. Enoch and Lamech each appear in both lines, so their cards point to each other.
- **NLT:** the request came with the NLT text pasted in. It is copyrighted, so the page restates it in our own words and links to it. Only the Van Dyke text is shown.
- **The tree follows the NLT.** Where the Van Dyke reads differently, the name's card says so: Rodanim / Dodanim (10:4), Nimrod or Asshur building Nineveh (10:11), the Philistines from the Caphtorites or the Casluhites (10:14), and 1 Chronicles 1:17 (Aram's sons, Mash / Meshech).
- **Lines mean "came from"**, not always "son of". Peoples (names in "-ites", and the Philistines) are drawn as rings (`clan` in `data/people.json`).
- **Order** is the chapter's own: Japheth, Ham, Shem. Inside a family, names with no children listed share one column, so the left-to-right order can differ from the text; the scenes keep the text's order. Each son has one colour from the gradient.
- **Same name twice:** Havilah and Sheba are each listed under Ham and under Shem, so their ids carry `-ham` / `-shem` and the cards point to each other.
- **"The name again in Scripture"** only claims that the name appears there. `tests/nations.test.mjs` checks every such verse against the Van Dyke text.
- **Nimrod's cities** are in his card and scene, not on the tree, because they are not descendants.
- **Arabic names** are the Van Dyke forms, with vowel marks removed and the hamza written.
- **Layout (Kamel, 26 Dec 2026: "not easy to grasp visually, can it be a tree from top to bottom"):** the first version grew sideways and became a long indented list on phones. Now Adam is at the top, the ten generations run down the middle to Noah, and the three sons stand side by side below. Cain's line runs beside Seth's, level by level. Families of single names hang as a list under their father. Wide screens show every family at once; at 1100px and below one son's family opens at a time and the tree shrinks to fit, so there is no sideways scrolling. `src/app.js` works out the positions itself.
- **Tower of Babel (asked for 30 Dec 2026):** Genesis 11:1-9 is the closing scene. The passage names no one from the tree, so its `names` is empty: nothing is lit and nothing is dimmed. The rest of Genesis 11 (Shem to Abraham) is in Adam to Jesus.
- **After changing references:** `node tools/verses.mjs nations`.
