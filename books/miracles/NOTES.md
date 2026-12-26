# The Miracles of Jesus: decisions

- **Asked for (26 Dec 2026):** "a full record of all the miracles of Jesus with the total count and with every miracle you mention the gospels it's in". Built as one numbered list at `/miracles/`, with filters for Gospel and kind.
- **The count is 35.** Each miracle Jesus did that the Gospels tell as its own event, counted once however many Gospels tell it. Per Gospel: Matthew 20, Mark 18, Luke 20, John 8.
- **Not counted, but listed below the record** (`data/others.json`): 13 times he healed many people together, and four wonders about Jesus himself (conception, transfiguration, resurrection, ascension). Lists that say 37 add two of the group healings, the evening in Capernaum and Gennesaret.
- **Judgement calls:** the blind and mute man (Matthew 12) and the mute man (Luke 11) are one miracle, because the same Beelzebul answer follows. The centurion's servant and the official's son are two. The two great catches of fish are two. Peter on the water is part of Jesus walking on the water. Jairus's daughter and the woman in the crowd are two, one inside the other. Escaping the crowd (Luke 4:30) and the soldiers falling (John 18:6) are not counted, because the text does not call them miracles.
- **Order** follows `books/jesus` where it has the event; the page says it is approximate.
- **The page counts from the data.** The number is also written in `book.json`, the page title and "How the 35 are counted" in both strings files; `tests/miracles.test.mjs` checks the total, the per-Gospel totals and that every reference tells its miracle in the Van Dyke.
- **Direct links:** `/miracles/#lazarus` opens that miracle (the `id` in `data/miracles.json`).
- **After changing references:** `node tools/verses.mjs miracles`.
