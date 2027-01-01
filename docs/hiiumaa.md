# Hiiumaa outside Kärdla

The places one drives to on the island (B2378): Ristimägi, Kassari with Sääretirp, Suuremõisa, the lighthouses, Ristna, Vaemla, Soera, and the map at the harbour. The town is in `docs/kardla.md`, trails in `docs/hikes.md`.

| File | What is in it |
| --- | --- |
| `public/hiiu-place.js` | where everything stands, what of it is solid, which mapped houses go, ground kept clear or bare, boards, marks on the map, the doors of the map's places, where one goes into the manor. Pure |
| `public/place-lots.js`, `public/lot-art.js` | a house on its own outline, for any place: its frame, which mapped house gives way; how it is laid into a tile |
| `public/hiiu-houses.js` | the chapel of Kassari, Leiger, Suuremõisa |
| `public/hiiu-yards.js` | the wool mill of Vaemla, the farm museum of Soera |
| `public/hiiu-shore.js` | the coast battery and the surfers' beach of Ristna, the memorial at Tahkuna and when its bell sounds |
| `public/hiiu-spit.js`, `public/hike-saaretirp.js`, `public/hike-orjaku.js` | Sääretirp: what grows and lies on it; the two trails |
| `public/hiiu-map-rules.js`, `public/hiiu-map.js` | the map on the board at Heltermaa |
| `public/bare-ground-rules.js` | ground that is no lawn: shingle, needles, gravel, sand |
| `public/hiiu-art.js`, `public/hiiu-work.js` | lays it all into the tiles; boards, the map's list, crosses, the bell |
| `public/hiiu-cross-rules.js`, `server/crosses.mjs`, `server/msg/crosses.mjs` | the players' crosses |
| `public/lighthouse-rules.js`, `public/lighthouse-art.js`, `public/lighthouse.js` | the three lighthouses one goes up |

* A new house is a line in `houses` and a function of the same name (or of the name in `draw`). `u` along the front, `v` out of it, `y` up from its floor. `tests/hiiumaa.test.mjs` compares the drawing with the solids.
* A flag on a pole: `flag({at, size, mast, look, high})` of what the function is given (`docs/cloth.md`).
* The pasture of Kassari with its junipers (`pasture`, `pastured` in `hiiu-spit.js`) is there for everybody; the sheep, the camp and the guards belong to mission 4 of "Valetuli". Nothing grows on the guards' `rounds`.
* A board is a line in `boards`. No jokes about the dead: Ristimägi and the chapel are told plainly.

## Crosses of the players

Ristimägi has some 1100 crosses of its own. A player takes two sticks from a heap by the path (pine, birch or juniper) and sets a cross up; it stays there for everybody. The server keeps one of each player and 500 in all: a new one takes the place of one's own earlier, and the oldest gives way. There are no words on them. The message is `{rist:{o:'set',at:[x,z],a,wood}}`; page and server check the place by the same rules. They are drawn by one instanced mesh a wood, only while one is within 260 m.

## Lighthouses

`towers` in `lighthouse-rules.js`: a door, a winding stair round a column, a landing under the lamp, the gallery. `carries()` is the floor under a foot (the tile's height asks it, by the height of who asks), `keep()` holds one inside the walls and the rails, `arm()` tells the camera how far back it may stand (`G.tower` in `view.js`), `walls()` are the solids. `lampOf()` is the lamp and `besideLamp()` where one stands beside it. Another lighthouse of `island-place.js` becomes one to go up by a line in `more` and a function in `lighthouse-art.js`.

## Tahkuna

By the lighthouse stands the memorial to the children who were lost with the ferry Estonia. Nothing else of the game belongs there: no work, no mission, no joke, no points, no board and no mark on the map within 100 m; a test holds the boards, houses and marks to it. `public/hushed-rules.js` names the place: within 120 m nobody asks for a favour, no small job begins and nobody paints on a wall (the server refuses it too). Another quiet place is a line there. Its bell sounds now and then in a strong wind, as it does.

## For missions

`manor` in `hiiu-place.js` has the steps to the hall and the cellar door behind the house; rooms can be hung on both. The trail of Sääretirp is free to its very tip.

## Sources

Outlines and heights: the Land Board's building model. Places, ways, gun pits, the shore on the map: © OpenStreetMap contributors, ODbL. The board's texts: visitestonia.com (Sääretirp, Leiger's place), Wikipedia.

What they look like, by eye, from photographs on Wikimedia Commons (none of them is in the repository):

* Ristimägi: "Ristimägi, 2011, regnr 22282" (TriinuR), "Ristimägi (vaade ristidele)" (Kristo Oks)
* Sääretirp: photographs by Athanasius Soter, KalervoK, Juhan Harm, Karel Frydrýšek, Ymblanter, Hiiumaamudeliklubi, Laima Gūtmane, MasDom
* The chapel of Kassari: Anvelt, MasDom, Ilme Parik, KalervoK, Athanasius Soter. The bird tower of Orjaku: Mart Keerutaja
* Suuremõisa: Athanasius Soter, Kalle Kaldoja, Hiiumaamudeliklubi, maigi (category "Suuremõisa manor (Hiiu County)")
* Kõpu: "Kõpu tuletorn Hiiumaal", "Kõpu tuletorn. Vaade ülevalt", "Kõpu Lighthouse 033". Ristna: "Ristna lighthouse 1" and "3" (the stair), "Ristna tuletorn 2014", "Ristna beach", "Ristna - panoramio - Tuderna". Tahkuna: "Tahkuna lighthouse 03" and "10" (the lens), "Tahkuna tuletorn 1"
* The memorial: "Estonia mälestusmärk Tahkunas-1-OlariPilnik" to 3 (Olari Pilnik), "Tahkuna Light, Hiiumaa and memorial to Estonia ferry", "Tahkuna Estonia katastroofi mälestusmärk"; also Mari-Liis Posti, Laima Gūtmane, Tanel Jõeäär
* Vaemla: "Vaemla-OlariPilnik-1" to 5, from the air (Olari Pilnik)

Not from a photograph: Leiger's figure (how he stands and what he carries is a guess from the tale), the gun pits and the tower of the battery, the surfers' hut and boards, the houses of Soera (their outlines are real), the inside of Kõpu and Tahkuna (only the stair of Ristna was seen).
