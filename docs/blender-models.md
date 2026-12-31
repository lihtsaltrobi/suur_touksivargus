# Car models made in Blender

A car is a Python script, not a `.blend` file: tables of numbers and a few details, run by Blender in the background, so anyone can make it again or change a line. The script writes a `.glb` that the game loads once, paints and bakes into one mesh, like the hand-built cars.

Shapes, proportions and lines may be a real car's, the grille's shape too. A maker's name, badge, logo or lettering never is.

A car one shall know at a glance (B1904: `pemm.py`, `laada.py`, `tosla.py`) is made after a sheet of its side, front and rear views: turn the picked points into the car's metres, scale the whole outline evenly by one number so that the wheelbase fits `motion.js`, and lay a straight-on render over each view until outline, window corners, wheels and lamps meet. Then exaggerate a little what one knows it by.

The other cars, those one meets by the dozen, come from `template.py` (B2127): a whole car from the numbers of its row. "A new kind of car" below is the way from a name to a car in the street.

## From the script to the game

| Step | Where | Example |
| --- | --- | --- |
| The shared tools (B1818) | `tools/blender/carkit.py` | its header lists the numbers a car has |
| The car's row (B2127) | `public/car-types.js`: name, price, size, wheels, lamps, doors, seats, the top to stand on, how it drives and sounds; every table below takes the car from there | `Pemm` |
| A car from its row alone (B2127) | `tools/blender/template.py`: bends the nearest measured car to the row and lays lamps, grille and doors on it, by a short `STYLE` | the one to copy for an ordinary car |
| A car drawn after photographs (B2128) | `tools/blender/family.py` with a short script a car, as `fookus.py` or `eeklaas.py` | the one to copy when the street should know the car at once: its outline is given as one reads it off a side view, true metres, and lamps, grille, doors and the far shapes by lists |
| A tall car: SUV, crossover, people carrier (B2129) | `tools/blender/tall.py` on top of `family.py`, as `metsavaht.py` or `sahver.py` | dark plastic round the foot of the body, the band along the doors, roof rails, a side window that ends in its own corner or kicks up, lamps kept off the bonnet |
| An old square car or a classic (B2130) | `tools/blender/classic.py` with a short script a car, as `kopikas.py` (saloon), `kroket.py` (hatch) or `nirvana.py` (upright tail) | round lamps with rings and hoods, chrome or black bumpers carried round the corners, slatted grilles, quarter lights, steel wheels with caps, a window in a steep tail (`tail_window`) |
| An electric, sports or luxury car (B2131) | `tools/blender/modern.py` on top of the three, as `taigen.py` (low saloon), `mustikas.py` (coupé) or `leht.py` (electric hatch) | lamps of any outline on a corner that leans and turns (`Eye`), bands of light across nose and tail (`strips`, `blade`, `lens`), closed wheels (`aero`) and thin spokes (`spokes`), a roof in another colour (`over`) |
| One that is like no other: van, canvas top, two-seater, two colours (B2132) | `tools/blender/motley.py` on top of `classic.py`, as `kolija.py` (van), `uisapaisa.py` (canvas top), `nutikas.py` (two colours) or `impulss.py` (wing, scoop) | faces of the bare body in another colour, near and far (`repaint`), a wing on stands (`wing`; what stands on the boot goes into the row's `top` as a bed), wheels in another colour (`gilded`), lamps of the plainer bodies (`end_lamp`) |
| The numbers and the car's own details | `tools/blender/<car>.py` | `car.py` (one plain car, the one to copy for a car with tables of its own), `hatch.py`, `saloon.py` (`--body Saloon` or `Wagon`, a file each; ribs of a grille as plain flat pieces), `estate.py` (`--body Estate` or `SUV`, a file each, as their wheels differ; `kit.tower`: a lamp up a rear pillar), `coupe.py` and `crossover.py` (one family: round lamps standing in the wings, `kit.eye`, one red band behind, a dark edge laid along the side glass, `kit.window_edge`), `patrol.py` (one body with packs it may wear), `pemm.py` (`kit.wrap`: a lamp placed by where it is seen from the front and the side, `kit.rim`: a frame that stands out), `laada.py` (a bumper carried round the corners), `aiksamm.py` (a very short one), `aukude.py` (a long estate), `toidujota.py` (square arches, a dark corner of the roof), `tosla.py` (glass from the bonnet to the boot, a black roof, closed wheels), `hiiluks.py` (a bed cut out of the closed body), `orkaan.py` (a side window of its own drawing laid on the paint), `fantoom.py` (a part `second` in a second colour, `seconds` in `public/sport-model.js`) |
| The loader: file → body names; the colour and kind of each part | `public/sport-model.js` `files`, `looks` | a car's file is in its row (`file`), fetched when needed (`early`: only the two the start waits for); the vans, lorries and others are listed there: `'hatch.glb':['Hatch','Touring']` |
| The driven car | `public/vehicles-art.js` `blenderBody` (parts, four wheels, wipers) | `Car` in `model`, `Sport` in `bodies` |
| Far traffic | `public/car-lite.js` takes `lod1_*` by itself when `blender[type]` is there | |
| Parked cars | `public/parked-cars.js`: `wholeShape` (the driven body), `lod1_*` near, `lod2_*` far | `Car`, `Sport` |
| Wheels, lamps, doors, the top to stand on | a car: its row (`wheels`, `lamps`, `door`, `top`); the others: `tyres.js` `wheelSpots`, `lamp-rules.js` `spots`, `acts.js` `doors`, `car-bodies.js` `shapes` | `Car`, `Hatch` |
| Does it fit? (B2127) | `node tools/check-cars.mjs Pemm` names every fault with the number that would be right; `--measure` prints the model's numbers for the row, `--pictures .debug/r` renders the file from four sides | all cars without a name |

```sh
BLENDER="C:/Program Files/Blender Foundation/Blender 4.3/blender.exe"
node tools/blender/dump-model.mjs Car .debug/old/old.ply      # the car the game has now, for the comparison
"$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/car.py -- --out public/models/car.glb --renders .debug/r --old .debug/old
node tools/blender/sheet.mjs .debug/r .debug/car.jpg --cols old,new --title "Car"
```

In a file of several bodies each has its own name on the pictures: `old-Hatch.ply`, `--cols old-Hatch,new-Hatch`. `dump-model.mjs --code` takes the hand-built body once the file from Blender is in.

Always `-b`: never a window. `--views side,front` renders fewer pictures, `--lod 1` the plainer body. Look at the sheet, change a number, run again; a run takes some 15 seconds. The last bits of the exact booleans can differ from run to run, so do not commit a `.glb` whose script did not change.

## Frame, units and size

Metres. In Blender x is right, **+y forwards**, z up, the origin on the ground between the axles; the export turns that into the game's x right, y up, **front towards -z**. So a door edge at y .70 is `hinge:-.7` in `acts.js`.

Keep the wheelbase near `motion.js` and the outside within `hulls` (`thing-rules.js`), which collisions use; only mirrors may stand out. A narrower body in the same hull is fine.

## Part names

`paint glass head tail black chrome white amber well`, and what else `looks` in `sport-model.js` knows; a part with another name is not drawn. Before them a prefix:

* none: the full body. `wheel_`: one right-hand wheel round the origin, its face towards +x; the game puts it at the four corners.
* `lod1_`, `lod2_`: the plainer bodies, without wheels (the game adds simple ones).
* `<Body>_` first when a file holds several bodies (`Hatch_lod1_paint`); `<pack>_` for what only some of them wear (`police_blue`).

A saloon's rear window lies on its back, not in the face of its tail: give `REAR_GLASS` (its top and foot), as `saloon.py` does, and keep both ends in the `keys` of `loft`.

## What hooks in by itself, and what does not

* **Paint** takes the car's colour (in the instanced shapes each car's own); a paint colour in any other part stays as it is.
* **Glass**: name it `glass`. Which of the four panes cracks is found from where a point lies on the body (`glass-rules.js`), so no part names are needed.
* **Lamps** (B1772): only `head` and `tail` glow. They are dark in a parked car, lit from dusk with a driver, and `tail` brightens in braking. Each lens that hangs together corner on corner is one lamp, drawn with a bright middle, ribs and an edge by `lensCorners`, so do not join two lamps, and keep a strip of day light apart from the lens. The pool on the road and the halo come from `lamp-rules.js` `spots`: put the point on the lens, a few centimetres outside it.
* **Doors**: the body is one piece. A door that opens is a panel laid over it from `acts.js` `doors` (half width, hinge, length, sill, waist, top, inset): give it the lines the script draws. **Dents** (B1783) bend the baked body itself: `dent-rules.js` measures the mesh and says where each corner goes, `dents.js` makes and keeps the copies, so a new body has nothing to set; **flat tyres** use `wheelSpots`.
* **Stickers** find the rear window and a flat bumper in the baked model by themselves; run `tests/stickers.test.mjs`.
* **The fallback**: when the file cannot be had, `blender.<Body>` is null and the hand-built body is drawn. Keep it and test it (`vehicles-art.js` `plainCar`, `tests/car-model.test.mjs`).

## Budget

| | Triangles | Example |
| --- | --- | --- |
| Whole car with its wheels and wipers | under 7000 | Pemm 6861, Laada 4397, Aiksamm 3648, Aukude 6725, Toidujota 6969, Tosla 6263, Hiiluks 6787, Fantoom 6079, SUV 6915, Hatch 6799, Estate 6641, Saloon 6801, Wagon 6658, Sport 6547, Car 6762, Coupe 6594, Crossover 6727 |
| `lod1` (without wheels) | under 520 | Hatch 506, Sport 453, Fantoom 442, Hiiluks 422, Coupe 412, Car 358, Estate 345 |
| `lod2` (without wheels) | 170 at most | SUV 170, Car 170, Fantoom 170, Toidujota 170, Sport 166, Hatch 140 |
| File | under 125 kB a body | car.glb 111 kB, hatch.glb 206 kB, saloon.glb 112 kB, suv.glb 116 kB |

One mesh and one draw a car, no texture and no material of its own: a new material is a new shader program. Lettering is the only second mesh (`hatch-art.js`).

## A new kind of car

1. **The row** in `public/car-types.js` (B2127). `type`, `make`, `body` (`saloon`, `estate`, `hatch`, `suv`, `coupe`, `pickup`), `hull` (`size:[width,length]`, `high`), `wheels` (half the track, front axle, rear axle, tyre across) and `drive` (`mass`, `power`, `drive`) must be there; `complete()` works out the rest from them as the cars there are have it. `price` and `line` put it in the shop. `worn` (0 to 1) is for an old and cheap one: that part of them rusts, has an odd door or wing and smokes, the more in the country (B2188, `public/car-wear-rules.js`); where the rust and the odd door are comes from `wheels` and `door` of the row, so look at a worn one if those were changed. No other table has to be touched, the server and the tests read the same rows.
2. **The model.** Copy `tools/blender/template.py`; in the copy keep the type, a `STYLE` and what the car has of its own:

```python
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from template import run
if __name__ == '__main__': run('Pemm', dict(grille=dict(kind='twin', half=.34, ribs=6), tail=dict(shape='corner', inner=.40), pipes=2))
```

   A third argument `extra(s, surf, g, n, c, S)` draws what only this car has, with the tools of `carkit.py`. `template.py --type Laada` draws any row that is there, without a script. Its message "nothing under a black band" names a piece the exact cut lost: move that piece a centimetre.
3. **The check**: `node tools/check-cars.mjs <Type> --measure --pictures .debug/r`. Put the lamps, the size and the arches it prints into the row and run it again until it finds nothing; then `tests/check-cars.test.mjs`, `tests/car-types.test.mjs`, `tests/car-model.test.mjs`. One of the fifty of [car-list.md](car-list.md) (B2126) has its row ready: `node docs/car-list.mjs <Type>`. `node tools/car-stats.mjs <Type>` then tells if it drives like the real one; the list stays as it is.

* **Where it is met** (B2127): `lives` (`centre`, `suburb`, `flats`, `rich`, `small`, `country`), `many` (beside one with 1), `rare` and `exotic` in the row; what is left out follows from its body and price. `public/car-mix-rules.js` deals the kinds over the country so that never more than six are in sight, the same for everybody. Each kind in sight costs draws of its own (near, far, parked, shadows). As long as there are only the cars of B1884 they stand where they stood; the first new row deals all the streets anew.
* **When it is loaded** (B2127): only `Car` and `Saloon` are `early`. The others are fetched when they are needed (`need(type)` in `public/sport-model.js`): `car-keep.js` asks for the kinds about the player and where he is heading, `car-wait.js` lets a new tile wait for its own. What nobody has needed for three minutes and no car wears is let go. `blender[type]` is null while the file is not in; a car made meanwhile stands in and gets its real body by itself. Whoever makes a shared mesh of a kind asks `whenIn(type, come, go)` and throws it away in `go`; whoever keeps something else by kind asks `onGone(fn)`. `test.carModels()` tells how many are in and what was fetched.
* **Paints**: `paints` in the row; `paintLimit` in `vehicles-art.js` counts the pairs of a kind and a paint by itself.
* **An electric motor**: give the car `motor` in the row's `drive` (the speed in m/s up to which it pulls evenly) and `gears:1`; without it one long gear is slow from rest.
* **A weak engine**: work out `controls()` on a slope of 12 % and off the road (`offRoad`), or the car stands still there. For a short car set `kit.AHEAD` lower (`template.py` does; `aiksamm.py` has a `flat()` of its own): the strips of `flat()` start too far ahead for it.

## Things other than cars

`tools/blender/ski.py` makes the ski lifts, huts, park and people of the slopes (B1888) in one file, `public/models/ski.glb` (some 12 000 triangles, 223 kB, under 240 kB). It has no texture and no `carkit.py` numbers: each mesh is named `<piece>_<colour>`, the colours are the table `colours` in `public/ski-model.js`, and `accent` is the hill's own. `shape()` makes one coloured mesh of a piece, `instances()` draws many of it, `collector()` puts many different ones into one mesh. A chair or bar has its origin at the grip on the cable, a standing figure at the snow, a sitting one at the seat. A figure's `top` and `low` colours come from the instance. Keep a piece that repeats under 600 triangles (`tests/ski-model.test.mjs`).

    ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/ski.py -- --out public/models/ski.glb --renders /tmp/ski --views front34,side

`tools/blender/zoo.py` makes the zoo's twelve kinds and the peacock (B2104) into `public/models/zoo.glb` (700 to 1800 triangles each, 311 kB). They have no bones: `public/zoo-art.js` bakes one shape for each pose (docs/zoo.md).

`tools/blender/anne.py` makes the crocodile and the boa of the Anne canal (B1785) into `public/models/anne.glb` (some 4000 triangles, 84 kB) in the same way. They have no bones: `crocodile()` in `public/anne-beach-art.js` turns the head, the jaw and the legs about the joints the script lists and beats the tail, `snake()` lays the boa, which is straight in the file, along any line of points. Keep `HINGE` and `HIPS` the same in both files (`tests/anne-beach.test.mjs`).

    ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/anne.py -- --out public/models/anne.glb --renders /tmp/anne

`tools/blender/animals.py` makes the dogs (shepherd, retriever, terrier, dachshund) and the cat (B1770) into `public/models/animals.glb` (806-960 triangles an animal, 144 kB, under 150 kB). Each is a row of numbers in `SHAPES`; the sections of the trunk, the head and the legs are shared. A mesh is named `<shape>_<piece>_<part of the coat>` and an empty `at_<shape>_<joint>` marks each joint, so the numbers stand only in the script. `public/animal-model.js` colours the parts by breed (`street` there, `coat` in `pet-rules.js`), bakes one mesh a joint and poses them; a sitting and a sniffing trunk are shapes of their own, put in the place of the standing one. The dog on a walker's leash is one skinned mesh in the walkers' program. Without the file `animals.js` makes them of balls.

    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/animals.py -- --out public/models/animals.glb --renders .debug/r --views side,front34

`tools/blender/wildlife.py` makes the rest (B1824) into `public/models/wildlife.glb` (112 kB, under 120 kB): the hare and the squirrel (standing and sitting trunks), the pigeon (standing, and flying with a wing apart), five fish, the cow, the sheep and the hen. The mammals and birds are measured on their reference sheets in pixels (`View`: a section is its top and bottom point and its half width), the fish are rows of numbers in `FISH`. Meshes and joints are named as above, only right legs and ears are in the file, and `pack()` of `hand.py` writes it small. `public/wildlife-model.js` holds the colour of each area and poses them for `animals.js` and `farm-animals.js`; without the file those build them of balls and boxes.

    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/wildlife.py -- --out public/models/wildlife.glb

The watched birds (`tools/blender/birds.py`, B2100) and mammals (`tools/blender/beasts.py`, B2103) are tables of measures, a line a kind, in `birds.glb` and `beasts.glb`; their recipe is in [nature.md](nature.md).

`tools/blender/santa.py` makes Santa, his sleigh and a reindeer (B1937) into `public/models/santa.glb` (72 kB): `<piece>_<colour>` about its joint and `at_<piece>` for the joints; `public/santa-art.js` colours them and makes one skinned mesh of the whole team.

    ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/santa.py -- --out public/models/santa.glb --renders /tmp/santa

`tools/blender/horse.py` makes the horse (B1800) into `public/models/horse.glb` (34 kB): an Estonian horse of 1.47 m at the withers with its mane, tail, saddle and bridle, some 1700 triangles with the tack, and a far horse, cow and sheep of 64-84 triangles for the herds. `<piece>_<area>` about its joint and `at_<joint>` as above, only right legs. `public/horse-model.js` holds the coats and makes one skinned mesh of it (`horse()`) or one posed geometry for instancing (`posed()`); `public/horse-gait.js` works the legs out from where the hooves are, so they do not slide.

    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/horse.py -- --out public/models/horse.glb --renders .debug/r --views side,front34

`tools/blender/people.py` makes the people (B1823) into `public/models/people.glb`: the heads and seven faces of men and three of women there, the hair, hats and glasses in `people_hair.py`, the clothes and shoes in `people_wear.py`, shared tools in `people_kit.py`. The file is 276 kB (330 at most), a whole figure about 2300 triangles and 2820 at most, without the outline, jewellery, scarf, socks and bag. `public/person-model.js` loads it in every page; `?oldfolk` in the address leaves it out and builds everybody by hand, to compare. A mesh is named `<piece>_<colour>`: the piece is a slot and its number in `appearance.js` (`torso5`, `hair4`), a `w` at the end is a woman's own; the colours are in the table `shades`. It lies about the joint of `person()` it hangs on, so the walk, the ride and the weapons are the same as before. Limbs, shoes and eyes are made once, for his left, and mirrored. The women's clothes are the men's, drawn in to a woman's figure by the game (`hers`), as weight and muscles are. Skirts and the long coat hang from the body and both legs at once (`drape()` in `person-art.js`, `userData.hold` in `weld.js`). A street walker's face follows from the looks (`faceOf()`), a player has the common one. The numbers were read off the reference sheets: x to his left, y up, z to the nose, in metres of the figure.

How an arm meets the trunk (B1962, `public/shoulders.js`): the arm's joint stands a hand's breadth outside the trunk, so an arm must not be one stiff piece about it. The first ring of every `arm` piece (`SOCKET`) lies inside the trunk and stays there, the next one (the shoulder, `PIT` its half in the armpit) turns half as far as the arm, the rest is the arm's. `ringsOf` tells the three apart by where a corner lies, so a new sleeve needs the same two rings: build it with `upper()` or `CAP`. `tests/shoulders.test.mjs` turns the arms of every top and build and looks for a gap. A trunk that sways does it about the hips: `sway` and `hinge` in `public/hinge.js`.

    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/people.py -- --out public/models/people.glb

`tools/blender/trees.py` makes the ten kinds of tree of `tree-rules.js` (B1825) into `public/models/trees.glb` (126 kB, under 150 kB): `<Kind>_crown`, `_wood` and a rowan's `_berries`, the bare winter form `<Kind>_bare_*`, and both far off, `<Kind>_far_*`, `<Kind>_bare_far_*`. Each kind is a row of numbers in `TREES`: the trunk's rings, the limbs, the clumps of the crown (the convex hull of a few corners each; faces hidden in another clump are dropped). A crown's colour is no hue but a tone (red, half of it) and how much snow lies there (green); `public/grove.js` puts the palette, spring, autumn and snow on it. Near at most 240 triangles (oak and birch 280, bush 90), far 28 (bare 46, spruce and bush 20): `tests/tree-model.test.mjs`. Keep the height of a kind, which `grove.js` stretches, and let near and far have the same outline and mean colour, or the swap shows. Without the file `grove.js` builds the plain trees of before.

    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/trees.py -- --out public/models/trees.glb

`tools/blender/street.py` makes the street furniture (B1825) in `public/models/street.glb` (16 things, 68 kB, under 120 kB): `<thing>_<area>`, the colour of each area in `looks` of `public/street-model.js` or given by the builder (`place(g, name, {colours})`: the paints of benches and bins). The script is written in the game's own frame (`P()` turns it). Corners at the height 0 are feet and are drawn down to the ground on a slope, `glow` shines after dark, `glass` casts no shadow. `batch()` puts all of a tile's into one mesh, so another thing costs triangles but no draw call. Two faces on the same corners are welded into one by the export: a pane seen from both sides needs its other side a few millimetres off (`sheet()`). The most triangles of each: `tests/street-model.test.mjs`. The faces of the area `glass` are see-through in the game (B1245): they come last in the file's order, cast no shadow and are drawn as a mesh of their own, so what stands behind a pane must be modelled too.

    blender -b --factory-startup --python-exit-code 1 --python tools/blender/street.py -- --out public/models/street.glb --renders DIR --views front34

`tools/blender/hand.py` makes what a hand holds (B1826) in `public/models/hand.glb` (28 things, 120 kB, under 130 kB): the four guns, the grenade, the drone with its bomb, rotor and remote, and the food. Each is written in the frame of the hand that `guns.js` and `food-art.js` use; a barrel must end at its place in `muzzles`. `pack()` writes the corners as int16 in one buffer, or the file would be 165 kB. `public/hand-model.js` hangs a thing as one mesh of a shared shape in the cars' paint (`thing(g, name, {f, colours})`); the colours are in its `looks`. `f` is the share left of a food: `bitten` cuts a bite out from the left (-x) and closes it, `eaten` takes whole pieces away, `deep` lets a drink sink. A bite cuts triangles in two, so the most triangles hold for every bite too: `tests/hand-model.test.mjs`. Without the file the plain shapes of before are drawn.

    blender -b --factory-startup --python-exit-code 1 --python tools/blender/hand.py -- --out public/models/hand.glb

`tools/blender/phone_hand.py` makes the hand that holds up one's own phone (B1799) in `public/models/phone-hand.glb` (`skin`, `nail`, `cuff`, `sleeve`; 2289 triangles, 26 kB, under 40 kB). The limbs are balls close together along lines of joints, made one skin by a voxel remesh, smoothed and thinned; what the phone hides is cut away. The numbers are millimetres round the foot of the glass; the phone itself is built by `public/phone-hand.js`, because its height follows the window, and nothing may reach in front of the glass, where the HTML lies.

    ~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/phone_hand.py -- --out public/models/phone-hand.glb

`tools/blender/ships.py` makes the ships, the island ferries, the three boats one sails and the yachts of the harbours, `tools/blender/planes.py` the airliners and the two planes one flies (B1827), in `public/models/ships.glb` (134 kB) and `planes.glb` (49 kB), each under 150 kB; what they share is in `vessel_kit.py`. The bow or nose points to -z, y = 0 is the water, the ground under the wheels or, in the three boats, the sailor's feet. A thing is one mesh; `extras.areas` lists its colour areas in the order of the index with the number of corners of each. Of an area whose name ends in `+` only the right half is in the file and the game mirrors it. `public/vessel-model.js` reads both files when the first ship or plane is to be drawn (`ready()`; the hand-built ones stand in when a file does not come). `ships-art.js`, `ferry-art.js`, `airport-art.js` and `boats.js` paint a thing with `put(g, name, {area: colour})`, so the liveries stay data there, and join it into one mesh as before. A window is a flat quad of the area `pane`; `lights()` lays the lit ones on just those panes. Lengths, the hubs of the propellers, the wheels, the name plates and the places of sailor and pilot are numbers of the game: `tests/vessel-model.test.mjs` compares them and holds the triangle limits. The island ferries are alike at both ends; the hood over an end (`praambigvisor`, `praamsmallvisor`) is a thing of its own, hung at its hinge and turned by `ferry.js`, and the car deck, casings and bulwarks one bumps into are `layout()` in `ferry-rules.js` (B2320).

    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/ships.py -- --out public/models/ships.glb
    "$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/planes.py -- --out public/models/planes.glb

## Furniture of the rooms (B1828)

`tools/blender/furniture.py` (tools in `furniture_kit.py`) makes one collection for every room one walks into: homes, cafés, bars, shops, pharmacies, offices, the bus station. `public/models/furniture.glb` has 76 pieces, one mesh each (460 kB, under 500 kB; at most 1450 triangles a piece).

    blender -b --factory-startup --python-exit-code 1 --python tools/blender/furniture.py -- --out public/models/furniture.glb --sheet DIR/kit.png [--only sofa,bed]

* **Frame**: the game's own (x right, y up, z towards who looks at its front, metres), the origin on the floor in the middle. A chair's back is at -z, a counter's customers at +z.
* **A piece** is a function that returns a `kit.Piece()` drawn with `box` (soft edges, 24 corners like a sharp box), `cushion`, `turned`, `rod`, `leaf`, `sheet`; its first argument names the colour area. Add the function to `MADE` and its size and colours to `pieces` in `public/furniture-rules.js`; `tests/furniture-model.test.mjs` compares the two.
* **Shade**: worked out for each corner by rays at the export (the piece itself and the floor) and kept beside the normal. It is multiplied into the colour in the game, so a room may give other colours.
* **In a room**: `place(g, 'chair', {x, y, z, a, scale, colours: {seat: 0x...}})` from `public/furniture-model.js`, then `batch(g)` as always. All the pieces and the room's own boxes become one mesh. `public/furniture-set.js` builds counters and runs of shelves with goods. `place` only writes the piece down, it returns nothing, and without `batch(g)` nothing is drawn.
* **What one bumps into is not in the piece**: a room keeps its colliders with `w.wall(x, z, w, d, h, null)`, which draws nothing. The test holds the colliders of every room as a hash; change it only when a room is meant to change.
* **Loading**: the file is fetched when the first room is opened, not at the start of the game. The room stands at once and gets its furniture when the file is there. If it cannot be had, a plain box of each piece's size stands in.

**Things for one's own home** (B2075): `tools/blender/home_items.py`, with the same tools and frame, makes the second collection, in packs by room (`public/models/home-<pack>.glb`, eleven of them, 50 to 290 kB each), and writes the table of sizes and colours itself (`public/home-pieces.js`):

    blender -b --factory-startup --python-exit-code 1 --python tools/blender/home_items.py -- --write
    blender -b ... home_items.py -- --only samovar,moose --sheet .debug/look.png      a picture, nothing written

A piece is a function under `@piece('kitchen', body=0x..., ...)`; its name is the item's key in `public/plugins/home/items.js`, which then needs a line there, a price in `prices.js` and its picture (`node dev/item-photos.mjs`). `hangs=True`: it hangs, its back at the wall. A page fetches a pack when the first of its pieces is put into a room, and shows what it has until then. `tests/home-pieces.test.mjs` checks sizes, corners, and that nothing floats.

## Checklist

1. The old and the new side by side in all six views, and beside the other cars of its class: is it recognised by its outline alone? No maker's name or badge.
2. `--lod 1` and `--lod 2`: the same outline, lamps and glass; a flat `floor` underneath, so the shadow has no hole.
3. A car: its row and `tools/check-cars.mjs`. Another vehicle: `sport-model.js`, `tyres.js`, `lamp-rules.js`, `acts.js`, `car-bodies.js`. Anything put on top of this body elsewhere (`taxi.js` roof light, stickers, `seats.js`).
4. In the game: by day, at night with the lamps on, braking, a door open, broken glass, a wreck, a flat tyre, someone on the roof, someone inside; then drive past at 14 m/s and watch the shapes change.
5. Tests: the parts are there, the size, the wheels against `wheelSpots`, the lamps against `spots`, the heights against `car-bodies.js`, the triangles and the file size, and the game without the file.
6. The README's list of features.

## Not a car: the Christmas market (B1688)

`tools/blender/market.py` makes the huts, the goods, the tree, the carousel, the stage and the train into one file, `public/models/market.glb` (0.7 MB, `fetchModels` in `public/market-art.js`):

```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 --python tools/blender/market.py -- --out public/models/market.glb [--renders .debug/r] [--only Long,Tree]
```

A part is named `<Model>_<look>`; the looks (a colour, whether it takes the hut's paint or lamplight) are in `looks` in `market-art.js`. Lamps are not modelled: the script writes only their points (`bulbs`), which the game draws as one mesh of small squares. The game's front is -z here too.

## Buses, trams, coaches and trains

A long vehicle is not lofted along its length like a car (B1821). `tools/blender/transitkit.py` takes its outline in plan at some heights (`Level`: half width, how far the front and the rear lie back, the radius of the corners, a nose that narrows) and joins them, so a flank is one flat strip however long. What lies on a flank is a polygon laid on it (`Flank`: `rect`, `poly`, `strip` round the wheel arches), what lies on a curved end is cut out of the body itself (`Ends`: `end`, `side`, `disc`). One script and one file a kind, each made in a second or two:

```sh
~/bin/blender -b --factory-startup --python-exit-code 1 --python tools/blender/bus.py -- --out public/models/bus.glb
```

| Script | In the file |
| --- | --- |
| `bus.py` | `Bus`, what stands on its roof (`Bus_gas`, `Bus_troll` for the trolleybus), `Long0` and `Long1` (the halves of the 18 m bus), `wheel` |
| `tram.py` | `New0`-`New2` (the low tram), `Old0`, `Old1` (the old one of two sections) |
| `train.py` | `FlirtCab`, `FlirtMid`, `SkodaCab`, `SkodaMid`; `FlirtMid_elec` and `_dies` on the roof; `<cab>_lamp` the lenses, which `trains-art.js` draws white or red by the way it runs. One length of the flirt is made; what lies beyond 5.2 m from the middle moves out or in for the others |
| `coach.py` | `Coach`, `wheel`; `paint` and `stripe` are the company's colours (`coach-art.js`), its name and picture a plane of their own as before |

* **`public/transit-kinds-rules.js`** says which body a departure has (`bodyOf`) and where its doors and axles are. The cabin one walks in, the windows, the people at the stop, the server's clamp and the timetable's plan all read it from there: change a door there **and** in the script. A longer body needs `node tools/plan-transit.mjs` (three minutes) again.
* **`public/transit-model.js`** loads the files after the start, colours and bakes a section, and gives `doorway.js` its two plainer shapes. `buses.js` builds the vehicles near again once their file is there; without it the hand-built ones drive.
* **One mesh a section**, so the draws are those of before. By distance the same mesh takes the plainer shape (`doorsOn(…).distance`, beyond 75 and 170 m), at a stop the one with open doors.
* **The body is a single skin.** `doorway-rules.js` cuts the doorways out of it and puts the saloon in; near a slanted nose the saloon must end before the skin does (`ends`).
* **Names**: `glass` is a window with the lit saloon behind it at night, `screen` the driver's, which stays dark; in a tram's front section it and the glass beside the driver show the cab (B2006, `public/tram-cab-rules.js`: change its numbers with the nose). `trim` is the second colour. The rest as in the table `looks`.
* **To fit a body to a sheet**: the outline seen from the side and from above is the table of levels alone (`levels` in `bus.py`, `new_levels` and `old_levels` in `tram.py`, `LEVELS` in `coach.py`, `rake` and `WIDE` in `train.py`): for each height the half width, how far the front lies back, its bow and corner radius, a nose's half width. The windscreen, lamps and lines of the face are lists of (x, low, high) seen from the front in `face`, `nose`, `front`, `round_`, `sharp`. Doors and axles stay as in `transit-kinds-rules.js`, the length and the half width of 1.2 m of the cabin too. Lay a straight-on render of each side over the sheet at the same metres to the pixel, scaled by the length; the sheets are off in height by up to a tenth, and the real sizes win. What an end shows is cut out of the body itself (`Ends`), so a strip of the hull that is bent is made of two flat triangles, both sides and ends alike: else the cut lies beside the surface and the body pokes through.
* **Budget**: a section under 7000 triangles near with its wheels, `lod1` under 1200, `lod2` under 500 (a train car 1500 and 800), a file under 320 kB: now bus 210, tram 293, coach 97, train 315 kB.

| | Draws before → now | Triangles before → now | Doors open | `lod1`, `lod2` |
| --- | --- | --- | --- | --- |
| Bus | 3 → 3 | 2268 → 3201 | 9020 → 9645 | 993, 418 |
| Trolleybus | 3 → 3 | 2448 → 3393 | 9200 → 9840 | 965, 390 |
| Long bus | new, 4 | 4505 | 12 947 | 1395, 636 |
| New tram | 5 → 5 | 4768 → 3696 | 19 045 → 14 960 | 2012, 1450 |
| Old tram | new, 4 | 2968 | 10 102 | 1532, 776 |
| Coach | 5 → 5 | 824 → 4490 | 2403 → 6023 | 1146, 500 |
| Train of three (Škoda) | 6 → 6, at night 9 → 6 | 3672 → 6454 | 7962 → 10 832 | 3598, 2230 |
| Train of four (FLIRT) | 7 → 7, at night 11 → 7 | 4456 → 7362 | 11 542 | 4648, 2618 |
