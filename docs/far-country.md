# The far country level (B2422)

Outside the city what is seen past the full tiles (300 to 450 m) came from nowhere: an edge of trees with sky behind it. Now all of Estonia has a middle level: ground with its
relief, woods, fields, water, roads and houses to 3.6 km from the ground and 4 km from the air. It is not a second system: a square of it is the same set of numbers as a square of
the city's files (docs/middle-level.md), so `middle.js` draws it with the same three programs, shares of the pixels, haze and squeezed depth.

## From where to where
1. `server/far.bin` (19 MB, in git) holds the country in blocks of 2400 m: heights every 50 m in steps of 0.4 m, land cover every 20 m, carriageways as lines, each house as a box. An adaptive
   range coder (`public/far-rules.js` pack, unpack) makes a block some 2.3 KB, at most some 10.
2. `server/far-country.mjs` sends a block as it lies there: `/far/index.json` (which there are, and the file's name by its content), `/far/<name>/<a>_<b>`. Nothing is worked out on the server; the browser keeps it for good.
3. A tile worker (`tile-worker.js` far) unpacks it and makes the square: `public/far-make-rules.js`, pure. Level 0: a quarter of a block, 1200 m; level 1: the whole, 2400 m.
4. `middle.js` asks for what its reach needs (`far-rules.js` REACH, by tier), sends it to the card 130 KB a picture at most and lets go what is 900 m out of reach. Where the city has a file (`/middle/index.json`) the country has nothing.

A kilometre on the road brings some three new blocks: under 10 KB.

## What is in a square
* Ground: a grid of 50 m (level 1: 100 m), painted by the near tiles' own `coverAt()`. Under a full tile's edge it dips 1.2 m (3 m from the air) and goes on for 20 m, for the two are not of the same height to the decimetre.
* A wood is a lid over its crowns with a wall where it ends, in the ground's mesh, and single crowns out of it: nearly all at the edge, one in eight inside. They stand where the near tile plants them (`landcover-rules.js` plantings). Crowns some 7 m wide are drawn into the lid by the shader (`middle.js`, `midFine`); where one is smaller than a pixel, their mean. Under a full tile's edge it comes down to the ground. Cells with a road through them
  have no lid, only trees clear of the road.
* Roads are bands on the ground; at level 1 the narrow ones are in the ground's picture. Houses are boxes with a gable or a flat roof, with windows at night at level 0; at level 1 they are in the ground's mesh.
* The last number of a corner's colour says what it is: 255 the ground's picture, 0 a road, 64 to 128 a thing of its own colour, from one that sheds its leaves to one that never changes (autumn and snow in the shader).

In the country the clear weather fog lies at 360 to 1000 m (`weather.js` LAND) instead of 330 to 640; with the first drops it comes in as in town. Ships and ferries are drawn to the same distance (`clearNow()`).

Phones: off, as the middle level is (`middle-switch.js`). Slower tiers of a computer: a shorter reach.

## Cost
Counted in the page over 60 pictures, the far squares shown and hidden, before squares behind the camera were left out (`boxes.js` skip): the road at Otepää 25 draws and 315 000 triangles, 120 m over it 28 and 342 000, 450 m over the Haapsalu road 23 and 217 000. Two thirds are crowns. Without those behind (reckoned in Node, not yet counted in the page): at most 20 draws and 200 000. One place takes some 5 to 6.5 MB on the card. To make it cheaper: the shares of crowns in `far-make-rules.js`, then REACH.

## Making far.bin anew
When the archives of streets and houses (`rural.bin`, `belt.bin`, `cities.bin`) are made anew, or for newer land cover. From geoportaal.maaruum.ee, no account: `DTM_25m_eesti.tif` (343 MB) as `dtm25.tif`, and of `ETAK_EESTI_SHP.zip` (1.2 GB) the `.shp` and
`.dbf` of the layers that the tool names, in `etak/`. Then, some two minutes:

    node --max-old-space-size=2500 tools/pack-far.mjs --from <that folder>

Sources: heights and land cover from Maa- ja Ruumiamet (ETAK, DTM 25 m, taken 01.01.2027), open data; roads and houses © OpenStreetMap contributors (ODbL), by the archives. Both are in the map's credit line already.

`node --test tests/far-country.test.mjs`. In the page: `test.middle.land` (on here), `test.middle.sent.made` (squares made), `test.middle.drawn`.
