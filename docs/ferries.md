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
