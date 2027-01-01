# Stories of the regions

A region's story is a few missions one after another, told where they happen ("Valetuli" on Hiiumaa is the first). On the big map (M) they are in the panel „Missioonid“ under „Eestimaa lood“, each with its missions in order, and from far off one badge a story („Hiiumaa · 0/2“, with `place`).

## To add one

1. **The entry** in `public/series-rules.js`: `title`, `place`, one `line`, the ids of the `missions` in order, `start`, `area` (who gets there for the first time is told `hint`, once, a few seconds after they are on its ground), `pay` and `thing` for the whole, and the ids of its `folk`. `wrong()` says what does not fit.
2. **The missions** as in [missions.md](missions.md), with `side: '<the entry's id>'` and `needs: ['<the one before>']` from the second on. The first begins at the series' `start`.
3. **The thing** in `things` of `public/perk-rules.js`: to look at, never of use.
4. `node --test tests/series.test.mjs tests/mission.test.mjs`.

**The switch.** A mission that is not in `missions` of its entry is closed to the players, wherever else it is listed, and a DEBUG server plays it all the same. An entry without missions is seen nowhere. `whole: false` means that more parts are to come: the map says so and the pay of the whole waits.

**The pay of the whole** is paid once to a player, when the last one missing is done and `whole` is true (`award` in `server/msg/mission.mjs`, key `series:<id>` in `money_once`); who had done them all before it became whole gets it the next time they finish one of them.

## How it is written

- Something only this place has, in play and not in a speech: a lighthouse one turns by hand, a ferry queue, an island that answers in jokes.
- People who belong to it, adults, made up. Where a well-known legend is used, the figure is the legend's.
- True things are true: what a character says about a real place as a fact has been looked up. What is not true must be certainly not true.
- Places of mourning are not stages.

## Where „Valetuli“ has its facts

The baron is the figure of the legend of Hiiumaa's false lights. The game claims nothing about the real family: the legend itself has no papers behind it. What the papers have is in the National Archives' blog (<https://blog.ra.ee/how-the-manorial-lords-wrecked-ships/>): Otto Reinhold Ludwig von Ungern-Sternberg of Hiiu-Suuremõisa was convicted in 1804 for deceit in salvaging ships and for the killing of a captain, and sent to Siberia. False lights are not in it.

The ships he names at Ristimägi (mission 6), the sailor Toomas and the boy are made up; no real ship or person is meant.

What the islanders say in mission 1 and is true:

| what | where from |
| --- | --- |
| on an ice road the seat belt must be open | the police's words in ERR's news of the ice roads, err.ee |
| the Swedes of Reigi were sent from the island to Ukraine in 1781, a good part of the way on foot, and their village is there still | en.wikipedia.org/wiki/Gammalsvenskby, err.ee/447674 |
| Tahkuna lighthouse was made in Paris and came in pieces | hiiumaa.ee, Tahkuna lighthouse |
| 17 minks of Tallinn Zoo were let loose on Hiiumaa in 2000 | tallinnzoo.ee, resettlement |
| Kõpu lighthouse has burned since 1531, at first an open fire | the board at Kõpu (`public/hiiu-place.js`) |
| there is a school in the manor house of Suuremõisa, built 1755 to 1760 by countess Ebba Margaretha Stenbock | visitestonia.com, err.ee/1609365488 |
| the crater of Kärdla is 4 km across and about 455 million years old | visitestonia.com, Model field of Kärdla meteorite crater |
| Kärdla had a broadcloth mill (1829 or 1830) long before it became a town (1938) | hiiumaa.ee, history of Hiiumaa |
| the tower of Kõpu is about five hundred years old; its stair is younger, so nobody says how old that is | the board at Kõpu |
