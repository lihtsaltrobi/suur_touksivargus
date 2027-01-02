# Island ferries

Edit `sizes` and `plan(size)` in `public/ferry-rules.js`. The cached result of `layout('big')` or `layout('small')` is read by Blender and by the client. Keep it immutable. All dimensions are metres. Positive `u` points towards the island, positive `v` to starboard and `y` is height above the car deck. In the exported mesh this is `(v, deck + y, -u)`.

- `floors` are slabs centred at `u,v`, length `l` along the ship, width `w`, top `y` and thickness 0.30. Use `pierced` to leave space for a flight and guard its three exposed edges.
- `walls` use the same footprint and run from `y` to `y+h`. Their `kind` selects the fitting in `tools/blender/ferries.py`. A window span stops a walker across the whole sill. Leave a space under a lintel for an open door.
- `stairs` rise by `h` in direction `dir` along u. The treads straddle the collision slope. `shipSolids` in `public/ferry-solids.js` transforms the rows at the walker's height. Slabs overhead also limit the camera. The hull ends at `hinge` with the closed visor taking up `overhang`. The extended ramp reaches the same spot on shore for each size.
- `places` give an unobstructed approach at `u,v,y`, a deck name, kind and local yaw in radians. Use `toWorld(s,u,v)` and `s.a + facing`. A seat place is beside the chair. No interactions are bound here.

Run from the root with Node on PATH and Blender 4.3 in background mode.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 4.3/blender.exe'
& $blender -b --factory-startup --python-exit-code 1 --python tools/blender/ships.py -- --out public/models/ships.glb
& $blender -b --factory-startup --python-exit-code 1 --python tools/blender/ferries.py -- --out public/models/ferries.glb
```

The first file contains the distant silhouette. The second supplies the hull, two instanced pairs of hinges, furnishings and lamps. `public/ferry-art.js` bakes the paint and names. The furnishings and lamps appear within 60 m of the ship. Run the ferry, ferry-harbour, ferry-decks, ferry-shell, transit-folk and vessel-model tests after changing the plan. Check both ends from inside and out with the ramp up and down.

## The people on foot (B2387)

`footway(y)` is their line from the ramp to the terminal's door; `passage(x,z)` is where the road's own railing stays open for them at the quay (`public/deck-ribbon.js`). After moving a path, a rail or a bollard run `node dev/ferry-cars-check.mjs --only fences [--yard kihnu:MK]`: it compares everybody's way of a whole stay with everything solid, at every harbour.

## The cars that cross (B2387)

Each is one car from the road on one shore to the road on the other. `public/ferry-cars-rules.js` holds the pure rules, `public/ferry-queue.js` keeps the cars of the departures near the camera and `public/ferry-roads-data.js` the 600 to 750 m of road before and behind each harbour. Run `node dev/ferry-roads.mjs` with `ELEVATION_DB` set after a change of the map or of a harbour's place (`--dry` only prints).

- **The plan.** `tripOf(y, time)` gives the cars of a departure: kind, paint, lane, place on the deck and turn. It follows from the clock, so every page has the same ones and says nothing. `planned` answers where a car is: leg 0 comes by the road, 1 goes from the booth to the lane, 2 goes on board, 3 goes ashore and away. The ways are driven by the wheels (`drivenTrip`) and the plan keeps them clear of each other.
- **Off the plan.** A car that is blocked, struck or late has a state that `step` moves on. It is late, never put elsewhere. It starts over the ramp only if all of it gets across before the ramp goes up, and backs off if it is stuck on it. Who misses a ferry takes the next one from the middle deck lane. The ship never waits.
- **The word.** `fc:<number>` in the room's state is `{l, n, m, p, o, s, v, t, g, e}` (see `wordKey`). The page of the nearest player sends it when the state is no longer what the last word leads to, and takes it back when the car is on the plan again. It goes by a message of its own, `fc` (`server/msg/world.mjs`), that neither asks for nor raises the room's revision: as `net.change` two a second had the presses of every player in the city refused at times. `validWord` checks it on the server, which takes at most `MOST` of them. `e` marks a car that was taken or wrecked.
- **Near and far.** Within `REAL` metres of the player each is a car in its tile's list, with plate, lamps, driver, blows and theft from the same code as the town's traffic (`kept: true`, so that a tile that goes does not take it along). One that stands further off, or drives more than `BODY` metres away, is drawn with the others of its body. Lorries have no such body and are always real.
- **On the deck.** `car.aboard` turns an accident into a push: no driver gets out there. `car.carried` keeps a trailer straight behind its lorry while the ship turns. A car taken or wrecked there has `deck` in its `ride:` state.
- **On foot.** `feet` in `ferry-harbour-rules.js` has the way from each ramp to the terminal's door. Where it crosses the cars' way they stand aside (`hold`) until the last car is aboard. The ramp's bar follows the clock for everybody and is solid while it is down.

Run the ferry-cars, ferry-harbour and transit-folk tests. `node dev/ferry-cars-check.mjs --url URL` plays it in a browser.
