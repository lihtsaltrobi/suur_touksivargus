# The physics in the core

Rob, 31 December 2026: "the aim is realistic physics, solved optimally", and it is the whole game's, not one corner's. Rows B2301 and B2326–B2333.

## What it is

- `tuum-phys/`: a crate of its own beside `tuum/`, built with `node tuum-phys/build.mjs browser here xbox`. The browser gets `public/tuum/phys.wasm`
  (fetched only when something asks for it), the Xbox and later apps get machine code of the same source.
- `public/phys.js`: the one face for the game's scripts. `load()` answers null where the part is missing, and then the old rules go on.
- What touches what, joints and rest come from Rapier's Rust crate, kept behind our own interface (`tuum-phys/src/world.rs`), so that it can be
  exchanged. Tyres, suspension, water, lift and rolling resistance are our own.
- What drives by itself has a lighter body of its own, in flat numbers and ready to be moved here: [driving.md](driving.md) (B2388).
- The world counts from an origin near the things (f32 inside, metres of the map in f64 outside), so nothing trembles far from Tallinn's centre (how the picture keeps still there: the end of this page).
- When everything lies still no step is made at all.
- The same start gives the same end, bit for bit, in the browser, on Windows and on the Xbox (`tests/phys.test.mjs`).

## Rules

1. **Everybody sees the same end.** One page works a thing's fall out and sends its way (as `public/topple-rules.js` does now), or the server decides;
   two pages never each believe their own.
2. **Blows between players are judged by the server.** The core on a page only shows them.
3. **The old way stays behind a switch** until the new one has been live and tried; the way a car drives does not change before its owner row (B2000) is agreed.
4. **Weights and materials stand in one table**, `public/mass-rules.js` and `stuff` of `topple-rules.js`; no numbers of their own in the callers.
5. **Nothing moving costs nothing**, and the part is loaded and warmed (one step) before the first blow needs it, never in the picture of the hit.

## Steps

| Row | What | Done when |
|---|---|---|
| B2301 | the crate, the face, tests, the time on the Xbox | 50 things' step at most 1 ms in the slower 5 % |
| B2326 | the ground, houses, bridges and stairs round the thing, how slippery each is | the core's ground is the one people walk on |
| B2327 | loose things: posts, bins, crates, parked scooters | their falls worked out by the core, sent as now |
| B2328 | people and animals fall with joints | |
| B2329 | parked cars, wrecks, trailers, ropes | |
| B2330 | the player's cars and bikes (after B2000) | |
| B2331 | walking: stairs, slopes, being pushed | |
| B2332 | ships, boats, helicopters, planes, water | |
| B2333 | the old rules out, two weeks after the last step is live | |

## The ground (B2326, `public/phys-land.js`)

Squares of 2.4 m, a height every 30 cm, each built when something comes near it and gone with its world. Where a bridge or a gallery lies over the ground each floor
is a layer of its own. Houses stand as thin walls along their outlines, with their courtyards and passages open; posts are cylinders. How slippery it is comes from what
lies there (`surface.js`): ice .08, snow .3, slush .42, a wet street .45, gravel .55; the less slippery of the two that touch does not count, the more slippery does.

## Loose things (B2327, `public/topple-core.js`)

- A blow starts a world of its own with the things within 24 m, at most 24 of them. What stands loose sleeps until it is pushed; what is bolted down, or a bike on its
  stand, holds until the blow is stronger than that, and then the two share the blow by their weights.
- It is worked out at most 1.5 ms a picture, ahead of what is shown, and the way of each is sent once at the end, as before.
- What still falls over after 4 s may go on to 6 s. Before, a tall post could freeze half way down.

**One world for blows that follow each other** (`topple-steps.js`). A car through a row of cones strikes ten things in a second. Each blow joins the
world of the one before it if that began at most 0.6 s ago, so all of them meet and nothing is reckoned twice. Till a quarter of a second has passed
without a blow the world keeps a step ahead of the picture; after that it runs to its end. A body's own time begins when it was struck (`t0`).
The heights of the ground are kept for the next world at the same place.

**Told at once, corrected later.** The page that sees the blow sends it at once (`broke` without a way, `shoved` for a parked car). The others
reckon the start of the fall by themselves. When the whole way comes they go over to it without a jump (`adopt()`), so all end in the same place.

### By hand and foot

- What is thrown, put down or let go leaves the hands as a body with that speed (`flight()` of `grab-rules.js`): it bounces, piles up and pushes others.
  The others hear of it at once (`toss`), reckon it themselves and go over to the thrower's way when that comes (`pushed`, with the place it counts from).
- The room state keeps how it lies in the end (`moved:…` with `Y` and `end`), so one who comes later finds the pile as it is.
- `push-rules.js`: a walker's foot sends on what lies before it up to 55 kg, the lighter the faster; a bumper sends on anything. So nothing left on a street
  can shut anybody in or block a road.
- Any single thing that lies about can be taken up again. Of two who take it in one moment the one with the lower number has it.
- The server (`thing-check.mjs`) passes on only what happens near its player: a throw within 25 m and at a throw's speed, a thing at rest within 200 m.

## Shoved cars (B2329, `public/rides.js`)

A parked car, van or lorry struck at over 2.5 m/s is a body like the rest: it slides (from 8 m/s on dry asphalt 5.3 m), takes along what it meets,
goes over a kerb and may end on its side or roof. Its shape has a low sill, a wide shoulder and a narrower roof, with the weight at a third of the
height. One that lies on its side can be put back on its wheels with E, so it never blocks a road for good. Dents come from the hardest blow on the way.
A car of the traffic goes the same way (`public/accident-tumble.js`): the accident's record carries how it was struck (`v`) and then its whole tumble
(`fell`). One left on its side or roof is set on its wheels before it drives off. Another player's car still goes by `shoved-rules.js`, because its own
page drives it; the server works out the blows between players.

**Seams.** The ground comes in pieces of 2.4 m. At a seam the solver knows no neighbour and pushed a sliding car sideways, which stopped it dead.
`Seams` in `tuum-phys/src/world.rs` puts the face's own normal back in the outermost cells of a piece.

## People (B2328, `public/fall-core.js`)

- Nine parts: the trunk with the head, thighs, shins, arms, forearms. Knees and elbows are hinges that bend one way, the hips have their limits, the shoulders are free.
- One who is shot goes slack in the knees while the back still holds; one who is struck tenses. After .8 s every muscle gives up, and it comes to rest within 1.9 s.
- A figure has no ankle: its shoe would hold it up, so the toe grows out only on the way down.
- `tumble()` of physics.js hands over to it, with the same draws from the same seed, so every page has the same fall. The place where somebody ends up is still worked out
  before the fall and sent as before; the body falls round that place, against the walls and on the stairs there.
- No continuous collision check on parts with several shapes: it threw one body in fifteen into the air.
- At most 16 falls are open at a time; a new one brings the oldest to its end.

A player who is thrown stops .32 m from a wall and would then lie 1.8 m long through it: `public/fall-wall-rules.js` moves the drawn figure out by what its
head, hips, hands and soles need, on every page from the same pose and walls. How far a car throws somebody goes by its speed (`public/throw-rules.js`).

## Somebody on foot (B2331)

Walls, stairs, slopes and kerbs stay the game's own rules (`movement.js`, `streets.js`): they already hold, and a capsule in the core would
only do the same again. What the core sets going is what a walker did not feel, and that is in `meet-rules.js` and `meet.js`:

- A vehicle that does not stand on its wheels is a solid as it lies (`lain`), with a flat top to climb onto. Till then it was the upright car's
  box, lifted by as much as the car lay higher: one stood 3 m up in the air over a car on its roof.
- A shoved car, one that turns over and a thing that flies strike the player (`blow`) with the speed that is left when the two go on together
  (`left`): a cone does nothing, a wheelie bin pushes or throws, a car throws. The page of the one who is hit says so. Who is driven at is still
  told by the driver's page.

## Boats and fallen aircraft (B2332)

- **Where a boat goes** stays with `boat-rules.js` `stepBoat`: top speeds and turning rates are as they were. New: out of a turn it slides to the
  outside (`keel`, 1/s: how soon that stops), and along a quay met at a slant it scrapes on; only what runs straight at it stops. Boats under sail keep their own rules.
- **How a boat lies** (`boat-motion-rules.js`): swell by the wind, the bow up on its own wave, the lean in a turn. Every page works it out from
  where the boat is seen to go, so nothing is sent.
- **A crashed helicopter or plane** (`craft-fall.js`): the pilot's `wreck` event carries `f` (how it went), every page lets the core work out the fall.
  Only the pilot's page moves what stands about. The wreck burns where it lies, can be walked into, and is gone after 45 s when nobody is near.
- Check with two pages: `node dev/craft-check.mjs --url …`.

## In the water (B2357)

**What falls in** floats or sinks by its density. The force is our own, `swim()` in `tuum-phys/src/world.rs`: a body's box is cut into 4 × 4 × 4 cells, each under the
surface is pushed up by the water it takes the place of and slowed by it (its square, and a little that is even, so that it comes to rest). So a thing lies as deep as
its weight says, tips to its natural side and follows the wind and the current a little. What has come to rest sleeps and costs nothing.

- `world.water(id, level, volume, dx, dz)` of `public/phys.js` (order 18) says what water a body is in. A core from before it answers `swims` false and then the
  surface is the ground, as it was. The body's volume is its weight by its density.
- Densities: `density` in `public/mass-rules.js` by kind, else `dense` of its material (`stuff` in `topple-rules.js`). They are those of the whole thing with the air
  in it: a wheelie bin 300 kg/m³. 1000 and over goes to the bottom.
- Where there is water and how deep: `town.waterUnder(x, z)` → `{level, bed}` (`sea.js`; the open sea from `boats.js`). Ice is ground, and so are causeways and ferry quays.
- A thing in the water is reckoned up to the 6 s that a way may last. What drifts is led to a stop over its last 3 s, so that the end is an end for everybody.
- The room state is as before (`moved:…`, `ride:…` with `fell` and `sank`), so one who comes later finds it where it is.
- For the eye only, and only within 70 m: what floats rides the swell (`ride()` in `things.js`). Its place for everybody is that without the swell.
- A car, a scooter or a bike that is driven, pushed or knocked in goes to the bottom as it came and lies there (`sinks()` in `rides.js`). Where it can be got back (Autod)
  nothing has changed.

**A boat against a boat** (`boat-bump-rules.js`, `boat-bump.js`). Hulls are long pills, seen from above. They share the blow by weight (`kg` in `boat-rules.js`).

- One that nobody sails hangs on its ropes: it gives up to 2.4 m, swings and comes back to its berth. Each page works that out from the boats it sees go and sends nothing;
  the end is the berth, so it is the same for all. On the way the pages may differ.
- Between two players the page that met the other says so (`contact.ram`, as with cars), the server works the blow out from how both really went (`judgeBoats`), and the
  page of the one who was hit moves that boat.
- With nobody near who sails there is no step. A boat that only drifts gives way to one on its ropes, or the two pages would keep different ends.

**A boat under a bridge** (B2383, `boat-clear-rules.js`, `boat-bridges.js`). `town.water` still has no water under a way: it is the answer for who walks, grows or parks there.
`town.waterOpen` is the same question under a bridge too; only a road that lies across the water on the ground closes it.

- What a bridge lays it tells its tile, as it is drawn: `t.spans`, pieces of its underside between two stations (`span()`, from `beam()` in `bridge-strip.js`,
  `kaarsild-art.js` and `rail-bridge.js`), a wall down to the ground as one without an underside; its piers are among `t.railings` already. Whoever draws a new kind of bridge over water does the same.
- What of a boat is how high stands in one table, `shapes`: masts, stays, lamps, cabin, rail, and the head of whoever stands at the helm of an open boat. A test measures the
  three from `ships.glb` again. A part that is higher over the water than the underside over it is where the boat stops. Sails and boom are not in it: the mast and its stays come first.
- `openWater()` gives a hull its water and, as `fits`, the question for the whole boat; `afloat()` asks both, so steering, shoves, ropes and blows all keep to it. A boat that has
  no room where it is already (the tile came after it) may leave. Yachts, submarines and the places where a boat is brought keep the old `water`.
- On the water the height never comes from the deck: `deckAt()` of `boats.js` asks the ground, `wet()` is the water for a swimmer and a car under a bridge.
- The camera behind a boat comes down so far that it looks under the beam (`lens()`), from before it gets there, so it makes no jump.
- Near no bridge it costs one look at a list that is gathered again after every 12 m.

`node dev/water-check.mjs --only sillad,jogi,mast,ujuja` drives it: each bridge both ways and which boats have room, all of Tartu in one go, where a mast stops, a swimmer and a crate.

Check with two pages, and a third that comes later: `node dev/water-check.mjs --url …`. On 1 January 2027 they differed by 0–0.02 m.

## The picture far from Tallinn (B2357)

The graphics card counts in numbers that step by 1.6 cm at Võru, 200 km from the middle of the map. Our own renderer multiplied camera and place there, and a still thing
6 m away jumped by up to 4 pixels from one picture to the next. Now each place goes to the card in two parts, the rounded one and what that leaves over (`fine` of the camera
block, the feet of the normals' columns in a thing's own block), and the difference of the two places is taken before the turn (`viewOf` in `public/own/text.js`).
Three.js's WebGL takes the difference on the processor and never had it. The joints of people and animals went as places in the world in both: a skeleton now counts from a
point near it (`origin`, `public/kit/scene.js`). `tests/far-out.test.mjs` does the card's sums. A new shader should take `modelViewMatrix`, never `viewMatrix*modelMatrix`.

## What it costs

31 December 2026, the Xbox, a heap thrown on uneven ground between 30 walls, ms a step of 1/60 s:

| Things | mean | slower 5 % | longest |
|---|---|---|---|
| 10 | 0.02 | 0.08 | 0.35 |
| 50 | 0.11 | 0.32 | 2.3 |
| 200 | 0.75 | 1.59 | 3.5 |

The browser's build takes two to three times as long for ten things and about the same for 200 (on one computer, not a measurement of the game).
The first step in the browser compiles for some 20 ms: hence rule 5.
