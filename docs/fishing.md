# Fishing: the waters, the fish, the law, the book (B1943, B2105)

- **`public/fish-rules.js`** has the waters (`spots`), the fish (`kinds`), what bites where and when, the cast, the fight and the law. Pure: page and server both use it.
- **`server/fishing.mjs`** draws the fish and keeps the biggest of each kind for each identity; **`server/nature.mjs`** has the book: which kinds one has caught, the hints, the prizes.
- **`public/city-fishing.js`** plays it, **`public/fishing-art.js`** draws the things of a water, **`public/fish-room.js`** is Meremuheum, where the book is sold, **`public/fish-book.js`** what the book has besides the common one of `docs/nature.md`.

## The waters

One stands on dry ground and the water is in reach of the whole cast (looked at on the measured shore, `node dev/fish-check.mjs … spots`). A new one goes to the end of the list: the shoals follow from the place in it.

| id | place | lon, lat | law |
|---|---|---|---|
| tiik, meri, jogi | Šnelli tiik, Linnahalli kai, Emajõgi in Tartu | | sise, meri, ema |
| peipsi | Mustvee harbour, Peipus | 26.9507, 58.8467 | peipsi |
| vorts | Valma, Võrtsjärv | 25.9679, 58.3698 | vorts |
| parnu | Pärnu jõgi at Sindi | 24.6573, 58.4122 | merejogi |
| narva | Narva jõgi at Narva-Jõesuu | 28.0457, 59.4639 | merejogi |
| haapsalu | Haapsalu laht, the promenade | 23.5399, 58.9506 | meri |
| sorve | Sõrve säär, Saaremaa | 22.0543, 57.9098 | meri |
| ahja | Ahja jõgi at Taevaskoja | 27.0477, 58.1109 | sise |
| nikerjarv | Nikerjärv, Aegviidu | 25.6270, 59.2731 | sise |
| kasmu | Käsmu laht | 25.9235, 59.6043 | meri |

Which fish live where was checked water by water at kalaportaal.ee. The size of a fish and how often it bites are the game's own.

## The law

What is undersized, in its closed days or protected goes back: one line on the card says why (`whyBack`), it brings no money and no record, and it counts in the book. `letGo()` decides on the server by the game's own calendar.

Sources, read in December 2026:

- Least lengths: Kalapüügieeskiri (Government regulation no. 108 of 23.11.2023), annex 3, in force from 23.01.2026: riigiteataja.ee/aktilisa/1200/1202/6014/VV_108m_lisa3.pdf
- Closed days and protected kinds: the same regulation, § 53 and after, as printed at kalaportaal.ee/kalastusinfo/keeluajad-ja-keelualad, and the Environmental Board's page keskkonnaamet.ee/en/wildlife-nature-protection/fishing/closed-periods-and-locations-fishing-minimum-sizes (of 05.05.2026)

| kind | least length, cm | closed |
|---|---|---|
| ahven | sea 21 | |
| angerjas | sea 35; Võrtsjärv, Peipus, Emajõgi 55; other inland 50 | sea 1.09–31.03 |
| haug | 50 | sea 1.03–30.04; inland 15.03–30.04; Peipus 1.04–5.05 |
| jõeforell | 36 | 15.09–31.01 |
| koha | Võrtsjärv 51, else 46 | sea 15.05–15.07; inland 5.05–10.06 |
| latikas | Peipus, Emajõgi 35 | (not for a hand rod) |
| lest | Sõrve 21, else 18 | Sõrve, Haapsalu 15.02–15.05; the gulf 15.02–31.05 |
| linask | 30 | (not for a hand rod) |
| luts | 40 | Peipus 10.01–10.02 |
| lõhe | 60 | rivers 1.09–30.11; Pärnu jõgi always |
| meriforell | 50 | rivers 1.09–30.11; Pärnu jõgi always |
| rääbis | 12 | Peipus 21.08–20.06 |
| siig | Peipus and inland 40, else 35 | Peipus 1.11–30.11 |
| silm | | rivers 1.03–30.06 |
| säinas | sea and the rivers into it 38 | |
| vimb | 30 | Pärnu jõgi 10.05–20.06 |
| harjus, tõugjas, säga | protected, never kept | |

Simpler than the law: the game has no fishing card, no forbidden stretches of a river and no daily limits, and a lamprey comes on a hook (its fisher says that it only clings to the lead). In the real Narva-Jõesuu and Taevaskoja one needs a card, and near river mouths parts are closed.

## Money

A fish is paid as ever: `payOf`, €1–8 by its weight, reason `fishing`. No new water pays more for a cast than the best of the old three (a test holds it). The book costs €15 and a hint €6 (reason `shop`); the steps at 9, 18 and 30 kinds bring €25, €60 and €250 once (reason `nature`). A first catch brings no money of its own.

## The old catches

Before B2105 everybody had the book free. At the first start `server/nature.mjs` (store `nature-fish`) gives the book with every kind to whoever had caught a fish; the table of records is not touched. `tests/fish-book.test.mjs` does it with a store of that time.

## A new kind

A line in `kinds` of `fish-rules.js` (where, how far out, hours, seasons, weight, build, law), its words in `told` of `fish-book-rules.js`, its colours in `coats` and shape in `fish` of `wildlife-model.js`, its build in `catches` of `animals.js`; then `node dev/fish-photos.mjs --url …` (`--sheet x.jpg` to look at) and `node dev/fish-check.mjs URL DIR spots`.
