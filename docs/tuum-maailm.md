# The world loads in the core (B2302, step 8 of docs/tuum.md)

What a map tile goes through from the server's answer to being shown, what of it could leave the game's thread, and the first step that has
been made: joining a tile's many small things into a few meshes (`tuum/src/join.rs`, `public/tuum-join.js`). **The step is wired into the game behind a switch
of its own, `tuumTiles`: on where the app brings a core, off in browsers** ("Where it goes in"). Line numbers are those of 30.12.2026, branch `tuum-maailm`.

## The way of a tile

A tile is 300 × 300 m. "Worker" is `public/tile-worker.js` (two of them at most, `tile-pool.js`); "thread" is the game's own thread, where a build goes on in
steps of about 1 ms (`build-steps.js`) for as long as the picture has room (`city.js:669 construct()`).

| | Step | Where | Runs in | What it is |
|---|---|---|---|---|
| 1 | Ask for the layers (tile, streets, houses, terrain, water, cover) | `tile-stream.js:37`, `tile-pool.js:47` | worker | network |
| 2 | Read the JSON, smooth the streets, join the forks | `tile-worker.js:98`, `tile-prep-rules.js` | worker | pure |
| 3 | The answer as one row of numbers, made into objects again | `tape.js`, `tile-pool.js:22`, `bit-by-bit.js` | worker, then thread | pure, but its result is JavaScript objects |
| 4 | Take the data in: blocks merged, grades, water levels, kerbs | `city.js:425 foresee()`, `city.js:432 assemble()` | thread | nearly all pure |
| 5 | The ground: 17 × 17 or 97 × 97 heights, its painted picture, normals, the shore | `city.js:539`, `:363 paintCover()`, `ground-job-rules.js` | worker (a coarse one's heights on the thread) | pure; a texture at the end |
| 6 | Tracks, bridges, squares, landmarks, stations | `city.js:545-605` | thread, big landmarks in a worker | three.js objects, some canvases |
| 7 | The houses: walls, roofs, wall parts, shop signs, solids | `city.js:161 housesOf()`, `house-job-rules.js`, `facade-walls.js:388` | worker (Old Town houses on the thread) | pure |
| 8 | Fuel stations, car parks, house numbers, yards | `city.js:612-623` | thread | choosing places (pure) mixed with objects and canvases |
| 9 | The street's surface, kerbs, markings | `road-mesh.js:39 laid()`, `street-job-rules.js` | worker | pure |
| 10 | Traffic, walkers, cars, animals, junctions | `road-art.js along()` | thread; the cars' rounds in the worker | game rules and objects |
| 11 | The side of the streets: signs, verges, lamps, stops, adverts, posters, bins, shadows, decals, leaves | `road-art.js:717`, `street-side.js` | worker in browsers; **thread on the Xbox** (`tile-pool.js:114`) | choosing places (pure), then three.js objects even in the worker |
| 12 | The walls as a mesh, the wall parts as meshes | `city.js:626-628`, `facade-kits.js:183 meshes()` | thread | copying numbers; a mesh at the end |
| 13 | **Joining the small things** | `city.js:631`, `prims-art.js:114 batching()`, `street-model.js:189 gather()` | thread | pure once it is known where each part is |
| 14 | Freeze, clear out empty holders, ask for the programs, change the old tile for the new | `city.js:633-655`, `freeze.js` | thread | three.js objects |
| 15 | The ball round each instanced mesh | three.js, `draw-list.js:48` | thread, in the first picture that asks | pure |

So the big pure steps (streets, houses, ground) are in workers already. What is left on the thread is thousands of small steps in some hundred files.

## How much there is

Real tiles as the server answers them (`data('tile',i,j)` from the files in `server/`, no network), and what `layHouses()` makes of them:

| Tile | JSON (gzip) | Houses | Streets | Small things given | Lists in it | Wall corners | Wall mesh | Wall parts | Their numbers |
|---|---|---|---|---|---|---|---|---|---|
| 0,0 | 59 KB (19) | 6 | 87 | 336 | 1411 | 2 573 | 188 KB | 2 269 | 0.5 MB |
| 1,0 | 87 KB (25) | 62 | 159 | 520 | 2358 | 14 643 | 1.0 MB | 11 768 | 2.4 MB |
| 2,1 (Old Town's edge) | 110 KB (33) | 138 | 200 | 174 | 3735 | 39 993 | 2.9 MB | 25 589 | 5.3 MB |
| 9,4 | 70 KB (23) | 26 | 126 | 61 | 2057 | 10 764 | 0.8 MB | 6 964 | 1.4 MB |
| -10,7 | 22 KB (8) | 15 | 37 | 4 | 708 | 3 764 | 275 KB | 4 504 | 0.9 MB |

"Lists" are the arrays of numbers (points and rows). The wall parts are by far the most numbers: 27 f64 each, of which 26 f32 go to the card.
The side of the streets (step 11 alone, without traffic lights, crossings and car parks) leaves 120 to 190 loose meshes in tiles 0,0, 2,1 and 9,4, which become 21 to 31 of 0.8 to 1.2 MB.
The whole tile in the game has more of them (car parks, stations, yards, squares); that was not counted here.

## What the steps cost on the Xbox

Nothing was measured for this. The numbers are the two profiles already taken there (`_briefs/b1982-kiirus/`): a rainy evening street at 200 km/h (640 pictures,
1336 ms of building, 2.1 ms a picture) and a fast descent (339 pictures, 523 ms). Own time by kind of work:

| Kind of work | 200 km/h | Descent |
|---|---|---|
| Pure questions: heights, kerbs, the nearest street, inside a line (`shapes`, `streets`, `kerb-rules`, `roadway`, `squares-rules` ...) | 322 ms, 24 % | 119 ms, 23 % |
| three.js itself and freezing | 130 ms, 10 % | 51 ms, 10 % |
| People and cars that come into being | 99 ms, 7 % | 21 ms, 4 % |
| **Joining: step 13 (43 ms) and the wall parts of step 12 (57 ms)**, with all they call | 100 ms, 7.5 % | 32 ms, 6 % |
| The rest, spread over some hundred files | about half | more than half |

By part: traffic and people along the streets 318 ms, house numbers 142, verges 73, car parks 72, shadows under things 67, adverts 61, wall parts 57, decals 51, street signs 50.
These are one drive each, sampled; an entry of a few ms is a guess.

**So the joining, which looked like the obvious big step, is small: at most 0.16 ms of a picture's 2.1.** It was made first all the same, for these reasons:

- it is the only place where all the small things pass through as plain numbers, so whatever moves later (step 11 above all) can write its parts straight into the core's rows and needs no three.js objects;
- it is closed: no rule of the game is in it, and its answer can be compared bit for bit;
- the wall parts among it are already plain numbers from a worker;
- the balls round the meshes come with it, which are otherwise measured in the first picture that shows the tile.

It should not be expected to make the long pictures go away by itself.

## What of `roads` can run whole somewhere else

Counted 30.12.2026 with `dev/tile-same.mjs` and the counters of the engine (how often each function runs, no times), tiles 0,0, 2,1 and 9,4 together, as on the Xbox (no worker makes the
side of the streets); "questions" are the calls to the pure files about ground and streets. Winter; autumn where it differs.

| Part of `roads` | Calls | Of them questions | Can it go whole? |
|---|---|---|---|
| The surface of the streets, the lakes (`teekate`, `tiigid`) | 21.0 M | 14.3 M | it is in the worker already |
| Traffic, walkers, lights, junctions (`along()`) | 617 000 | 13 000 | no: objects, figures and functions; the rounds of the cars are in the worker already |
| Name signs, traffic signs and their poles | 45 000 | 17 000 | no: words and pictures, and every later part keeps clear of them |
| Verges with their trees | 205 000 | 131 000 | the choosing could: some hundred mapped trees and a cover grid in, places out; but it reads and writes ten lists of the tile |
| Street lamps | 194 000 | 78 000 | the same; needs all that stands before it |
| Adverts, election posters | 200 000 | 96 000 | the same |
| Bins, cabinets, odds and ends | 45 000 | 8 000 | not worth it |
| **Shadows under things** | **793 000** | **590 000** | **yes: 8 numbers a thing in, three lists of numbers out, nothing after it asks for them** |
| Decals | 58 000 (autumn 131 000) | 18 000 (59 000) | the drawing of them could; the choosing asks for ten lists |
| Fallen leaves | 100 (autumn 1 945 000) | 0 (1 064 000) | yes, by the same way as the shadows: the trunks in, five lists and a table out. In winter and spring there are none, in summer 8 % |

So the 24 % are not spread evenly: in winter two of three questions of the thread's part come from the shadows (some 15 000 heights in the three tiles, one for each of the 8 or 21 points round every thing and trunk, 54 calls each), in autumn nearly all from
the leaves and the shadows. Both only ask for heights, and the worker that has laid the tile's streets has all that a height hangs on (grid, grades, kerbs, water, platforms), with its tables made.

**Made: the shadows from that worker** (`contact-pads-rules.js layPads()`, `tile-pool.js pads()`, `tile-worker.js`), behind a switch, `padJobs.on` of `tile-pool.js`, **on since it was measured** (below). The page sends
one list of numbers (8 a thing, 10 to 60 KB a tile) and waits with `yield 'wait'`, as for the streets; three lists come back, handed over and not copied. The worker keeps the whole of a tile's streets job for it,
two tiles at most, only while the switch is on. If it has it no more, or anything fails, the page lays them as before. Where a worker makes the whole side of the streets (browsers, `sideJobs.on`) the switch
does nothing: the shadows are in there already. The page and the worker run the same steps; `node dev/tile-same.mjs --workers` with and without `--pads` shows the tiles are the same to the last bit.

Why this may do what the whole side of the streets in a worker did not (it saved nothing on the Xbox and gave more long pictures): there the page has to copy the tile out and to put some hundred things together
from the answer; here it is one list out and three in. The leaves are the next candidate, for the autumn; the rest of the side should wait for the core's own heights (1 below).

To measure it: `(await import('./tile-pool.js')).padJobs.on=true` or `false` for the tiles built from then on, by turns in one drive. Compare the thread's time of the part 'varjud asjade all' (`clocks` of
`tile-guard.js`; its waiting is in steps of nothing) and the long pictures. `padJobs.made` counts the tiles laid by a worker, `padJobs.left` must stay 0.

**On a thread of the core** the same could go once the core holds the tile's heights: `terrain`, the kerbs' field, grades and platforms are the better part of 2 800 lines of JavaScript that would have to be made again, bit for
bit. For the shadows alone that is not worth it; for step 7 of docs/tuum.md it is needed anyway.

## Which steps next

1. **The questions about the ground and the streets** (24 %): `terrain`, `footing`, the kerbs' lift, `nearestEdge`, `distance`, `inside` over a tile's lists. The core holds a tile's
   grid, grades, streets and house plans once and answers many points at a call. One question at a call would lose most of it again (the way into the core costs as much as a
   small sum), so the steps that ask must first gather their points. It is also what the row about heights and collisions (step 7 of docs/tuum.md) needs.
2. **The side of the streets** (a third of the build on the Xbox, where the worker does not do it: tried there, it saved nothing and gave more long pictures, `tile-pool.js:110`): with 1 in place its choosing
   of places can go over a file at a time, and it writes rows for `join.rs` and no objects. In the app the core's memory is the same for all threads, so nothing is sent.
3. **Shadows under things and decals** (118 ms): lists of corners laid on the ground, pure after 1.

Not worth moving: reading the JSON and the tape (in a worker already), painting (canvases), programs and the change of tiles (three.js), who walks and drives (game rules: step 6 of docs/tuum.md).

## The first step: `join.rs`

What `batching(g,100,ground)` does for a tile and `meshes(root,keep)` for its wall parts, on numbers:

- the parts by shape and by 100 m square, squares with little in them sharing a mesh (`batch-rules.js`), what casts a shadow first; the matrix into the tile, colour, ground height, grime and seed of each;
- the street models with their feet on the ground, few plain boxes and the glass as one shape: places, normals (8 bits), tones, ground, seeds, index of 16 or 32 bits, and which stretch is whose;
- the wall parts, those left out that stand in a spot kept free;
- the ball round each mesh, as three.js reckons it.

All sums are in f64 in the order three.js has them and are rounded to f32 once, where they are written, so there is no tolerance: **the bits are the same** in WebAssembly and in machine code.

Left to the page: walking through the objects to write the rows down, asking the ground's height and the seed of each, taking the parts out of the scene, linking the things (`joined()`),
and the signs of the atlas (`mergeSigns()`: some dozens of plates). A group with a room's furniture in it (`userData.kit`) goes the old way whole.

### The face

    join_new() -> list of shapes          join_drop(list)
    join_shape(list, at, words) -> number (u32::MAX: its numbers do not fit together)
    join_job(kind, rows, marks, more) -> job, with room for so many f64, u32 and f64
    join_at(job, which) -> address        join_size(job, which) -> how many numbers
    join_go(list, job, apart)             apart 1: on a thread of its own (machine code; WebAssembly does it at once)
    join_ready(job) -> 0 not yet, 1 done, 2 cannot: the page does it
    join_free(job)                        waits for its thread

Lists of a job (`which`): written before `join_go`: 0 rows (f64), 1 marks (u32), 2 more (f64); read once it is done: 3 meshes (u32), 4 bounds (f64), 5 order (u32), 6 stretches (u32), 7 data (words).
What was written is used up by `join_go`; its addresses are not good after it.

- **A shape** (`join_shape`): 8 u32: corners n, faces' corners, how many corners cast, how many faces' corners cast, areas, feet, flags (1 a street model, 2 never goes along: the lit box), 0;
  then places 3n f32, normals 3n f32, the index u32, each area's first corner and count u32, the feet u32.
- **Kind 0, a tile's things.** Row: 21 f64: matrix in the world 16, colour 3, height of the ground, seed. Mark: 4 u32: shape, flags (1 casts, 2 glass, 4 somebody looks it up by its instance),
  its tone in the models' mesh (r, g, b, a in a word; of a model: where in marks its areas' tones begin), where in the drops its feet begin (u32::MAX none). The models' tones follow the marks.
  More: 21 f64: from the world into the tile 16, the square's side, the most corners of a mesh, the most corners of a shape that goes along, 1 with grime, how much; then the drops.
- **Kind 1, wall parts.** Rows: the lists of `facade-kit-parts.js` one after another, 27 f64 a part. Marks: of each list its shape and how many parts. More: x, z, radius of each spot kept free.
- **Answer.** 14 u32 a mesh: kind (0 instances, 1 models, 2 wall parts), shape, count, how many cast, first part in `order` (kind 2: which list), parts, faces' corners that cast none, those of glass,
  and where its lists begin in `data`: kind 0 matrix 16 f32, colour 3, ground and grime 2, seed 1 (u32::MAX: none); kind 1 places 3 f32, normals 4 i8, tones 4 u8, ground and grime 2 f32, seed 1, index;
  kind 2 matrix 16, colour 3, scale 3, ground and grime 2, seed 1, how soon it goes flat 1.
  8 f64 a mesh: its middle (kind 2: how far its scale reaches to each side), 0, the ball. 11 u32 a part of kind 1: two stretches (there or not, first corner, corners, first face, faces), whether the second is glass.

### Where it goes in

**Measured on the Xbox (30.12.2026, nine tiles built six times by turns, the thread's ms for all nine):** joining 44 -> 25, the details of the facades 30 -> 15, the shadows under things from the worker 91 -> 3. Nothing was left to the page.

On by default in the app and, since 31.12.2026, in every browser. The switch: `?tuumTiles=1` or `0` for one visit, or the setting `tuumTiles` = `1` of the device (`localStorage`; the app has no address line). It has nothing to do with `tuum`, which moves the places of
things. While the game runs `(await import('./tuum.js')).tiles.on=true` or `false` holds for the tiles joined from then on (`stats.off` of `tuum-join.js` is the same thing turned round), so that old and new can be
compared by turns.

`core` is `await joiner()` of `tuum-join.js`: the app's core, or in a browser a WebAssembly of its own. It must not be the page's one, since that holds the windows of `tuum-scene.js`,
and all of those have to be made again when the memory grows. `null` without a core. Where there is none (yet), or whatever fails in it before its meshes stand ready, the page joins that tile itself, as before; a core
that threw is not asked again, and the console is told once. `stats` of `tuum-join.js` counts the jobs, the parts joined and the tiles left to the page (`left`).

1. **The page's side** (`city.js`, the step 'ühendamine'): `joining(core,t.g,100,ground)` in the place of `batching(t.g,100,ground)`. The rows are written in steps, in the app the job runs on
   a thread of the core, and `yield 'wait'` lets the picture go on. In a browser WebAssembly does it on the page, at once; sending the rows to the worker is possible (they are one buffer) but is not made.
2. **The wall parts** (`facade-kits.js meshes()`, the step 'fassaadide detailid'): `wallLists(core,cells,shapes,keep)`; the arrays that come back are the meshes' own, with no second copy, and the ball and the reach come with them.
3. **Browsers, in the worker that is there** (`street-side-job.js`): the side of the streets ends in `joining(…,{apart:false})`, which never waits. The page tells the worker that the core is wanted by a field of the job (`core`), since
   a worker has neither the page's address line nor `localStorage`. The worker loads the core itself in front of its first job of that kind (`tile-worker.js joinsHere()`): it fetches the module's bytes from
   `tuum/tuum.wasm` (from the browser's cache the second time) and makes its own memory; nothing is shared, so no SharedArrayBuffer and no COOP/COEP are needed. The worker's script is served with the page's
   Content-Security-Policy, so `'wasm-unsafe-eval'` counts there too. The ball goes along in `userData.gathered`. On the Xbox no worker makes the side of the streets (`tile-pool.js sideJobs`), so there 1 does all of it.

### What to look at when it is measured

- On the Xbox once, old and new by turns in the same running game: the time of 'ühendamine' and 'fassaadide detailid' for each tile and the longest step in them. The arrays are copied out of the core's memory (up to 1 MB a list) in single steps.
- The app's core must hold `join_*` in its Node face, and a thread made by Rust must not take a core from the drawing thread (the app deals the cores out by hand).
- Pictures side by side of one street and one block of houses: the numbers are equal, but nothing was drawn.
