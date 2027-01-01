# Learning and hiking trails (B2321)

A trail is a data file: `public/hike-<id>.js`, a line in `public/hike-list.js` and a run of `node tools/fetch-hikes.mjs <id>`, which finds the way on OpenStreetMap and writes it into `public/hike-lines.js` (© OpenStreetMap contributors, ODbL). Add a new one **at the end** of the list: its birds and animals are kept in the players' books by its number in it. No other code is touched.

## The data file

| Field | What it is |
|---|---|
| `id`, `name`, `short`, `where`, `say` | its names, the county or town, one sentence for the board at its head; `rule`: what it asks of a walker, when that is not to keep to the boards |
| `osm.via` | points `[x, z]` the way goes by, in the game's metres; the tool takes the shortest way on the map's paths between them. The first equal to the last makes a round. `osm.no`: bogs and boardwalks of the map left out, by number (Viru's ring round the tower, which has a deck of its own) |
| `deck` | `wide` in metres, `lay` of the planks: `across` or `along`; `then`: `[[point, {wide, lay}]]`, from there on otherwise |
| `mark` | the colour of the band on the posts and how many metres lie between them |
| `plants` | `bog` and `wood`: how much of each kind of `hike-plants.js` grows there, as shares |
| `tower` | `at`, `floor` (metres over its deck), `size`, `eaves` and `top` (0: no roof). It always stands beside the trail, its stairs towards it |
| `birds`, `beasts` | `[kind, lon, lat, how far they move, from where one looks]` as in `birds-rules.js`; kinds are those of the books, and within 125 m of the trail |
| `boards` | `at`, `title` (28 letters), `text` (230), and `book: ['bird' or 'beast', kind]` for a way into that book. Put `at` on the side of the trail where the board shall stand |

What one walks on (`boards`, `steps`, `gravel`, `ground`) comes from the map's tags (`kindOf` in the tool). Only `boards` and `steps` get a deck of ours; the paths of the other kinds are the map's own.

## How it works

- `hike-rules.js`: everything as plain numbers; `hikesAt(x, z)` is what a tile has of trails, null nearly everywhere, and everything else asks only where it is not null.
- `hike-ground.js`: the height of decks, stairs and platforms in `t.height` (by the feet's own height, so that one walks under a platform too), the bog that gives way (`soft`: 17 cm, half the pace, none of it in winter), and the walls a vehicle meets at a deck's edge.
- The map's bridges that our deck stands for are taken out of the tile's ways (`ours`), or there would be two.
- The open bog is a class of land cover of its own, `BOG`, on the page only. Its look is `hike-paint-rules.js`, painted into the ground's own map in the worker (`groundPaint`'s `bog`), so no material or draw of its own: ridges and hollows in bands round the pools (`pools` in `hike-lines.js`, an ellipse each), red and brown sphagnum, black peat at the water. Autumn browns it and the snow covers it by the ground's own rules. `HEATH` is its mean, for the far ground. A bog tile's map has 257 texels a side, others 129.
- `hike-art.js`: one sheet a tile, so one draw: decks, tower, boards, marks, the stunted pines, and the lip of wet peat and sedge at a pool's edge within 55 m of the trail. `hike-plants.js`: one instanced draw for each kind of low plant round the player, thinned with distance and by the quality level, at most ten of them.
- The pools are the ponds of the map with the pond's own shader (`shoreBox.w` 3: brown and still). In winter they freeze with `freezes()`.
- `hike.js`: reading, walking, the page *Rajad* under the books of birds and animals. A trail is walked when each 60 m of it has been walked, in any order, on foot.

## Checking

`tests/hikes.test.mjs`; `dev/hike-walk.mjs --url URL [--only viru] [--no-tower]` walks each trail with the keyboard from end to end and tells where one got stuck or fell through a deck.
