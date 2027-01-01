# Physics: walls (B956), flight and shoves (B1996), things knocked about (B1997)

What happens when something runs into a wall. The rules are in `public/wall-hit-rules.js` and have no game state; `physics.js` `drive()` uses them for vehicles and `movement.js` for the player on foot. The tyres, gears and weight of a car are in `motion.js` (B767), two vehicles that meet are in `collide-rules.js` (B1147), and what gives way is in `mass-rules.js` (B1546).

## A car

Each of the car's circles (nose, middle, tail) that touches a wall gets an impulse there: along the wall's normal, so that the speed into the wall is taken away and a little of it comes back (30% at walking pace, 9% at 50 km/h, nothing when it only leans), and along the wall, the rub of the sheet metal (at most 0.3 of the first). Off the centre the impulse also turns the car, so the nose is thrown off the wall and the tail comes round. The rest of the frame goes on from there, and the tyre model catches the slide. For 0.15 s after a touch (`p.touch`) the tyres slide also at walking pace, or a car that leans on a wall could never come round.

The blow (dents, sound, glass, police) is the speed into the wall where it was touched, so a first hit dents as it did before. Against a vehicle that cannot be shoved (a bus, a player at peace) only the difference counts when that one drives on ahead.

**How hard it corners** (B1997; numbers in `vehicles`, `slideGrip`, `rearGrip` and `bend` of `public/motion.js`). Bending the way of a sliding car towards its nose used to pull harder the faster it went; now it is held to a share of the tyres' grip. Every kind has its own grip, and `rear` for how much more its rear tyres hold.

| | before: g at 50 / 80 / 110 km/h | after |
|---|---|---|
| Car | 1.21 / 1.43 / 1.68 | 1.09 / 1.15 / 1.15 |
| Sport | 1.58 / 2.08 / 2.68 | 1.35 / 1.36 / 1.36 |
| Coupe | 1.46 / 1.96 / 2.58 | 1.18 / 1.18 / 1.18 |
| SUV | 1.21 / 1.46 / 1.75 | 1.02 / 1.05 / 1.06 |
| Van | 1.15 / 1.40 / 1.68 | 0.97 / 1.00 / 1.01 |
| Laada | 1.02 / 1.21 / 1.50 | 0.89 / 0.92 / 0.93 |
| Truck | 0.89 / 1.02 / 1.82 | 0.84 / 0.85 / 0.81 |

A right-angled town corner in a lane of 18 m radius is taken at 51 km/h by the Car (53 before) and 57 by the Sport (59). With the wheel hard over the tyres sound first, then mark the road and smoke, at a slide of 7–9° (a lorry at 110 km/h 16°). Lifting off or braking there swings the tail out to 12–30° and no farther (the ease in `car()` that starts at 14° without the hand brake); the hand brake still drifts. Laps by the bench's one driver: ovaal 18.6 s with the Car (17.3 before), sadam 29.8 (27.8), kopli 41.6 (36.3); with the Sport 15.3 (14.6), 25.6 (22.5), 34.4 (29.9).

**How firmly it answers the wheel** (B2133; `firm` in `public/motion.js`, its strength in `aids()`; off with the driving aids off and under the hand brake). The tyres cannot turn the nose faster than the way can bend; a turn that a wall or a knock gave the car stays. Before, it swung far past the way, hung across it and whipped back when the wheel was let go. The body's lean (`public/lean-rules.js`) was as much to blame: slanted instead of turned, on springs that rocked. With the wheel hard over for 2 s (`node dev/steer-bench.mjs`):

| | Car 90 km/h, before | after | Sport 130 km/h, before | after |
|---|---|---|---|---|
| nose past its steady turning | 54 % | 6 % | 317 % | 23 % |
| widest slide | 13° | 6° | 17° | 7° |
| body's lean, how far past it | 6.3°, 21 % | 4.4°, 10 % | 1.1–4.5°, never still | 3.0°, 3 % |

**The race** (B2000): lap records began a new season (README, Seasons). The made-up rivals take the bends of each track by its own `pull` in `plugins/race/laps.js` (9.4, 9.2 and 7.9 m/s², 11 before), so that the best of them needs as long as an ordinary car driven well: 59.4 s to its 58.1 on ovaal, 62.5 to 62.6 on sadam and 85.5 to 85.9 on kopli (55.9 to 55.3, 58.5 to 58.7 and 76.3 to 76.7 before).

Police and traffic do not use these tyres: they have a simpler body with wheels of its own (B2388, [driving.md](driving.md)). An ordinary car still gets away as before: in a computed chase through town corners of 18 m radius 110 m apart, the police cutting every corner, one star is over in 25 s and three stars in 75 s, as before the change, with the police at most 48 m behind (49).

On a road that is not paved: [gravel.md](gravel.md) (B2265).

**Brakes of the lorries** (B1997): from 80 km/h a lorry stops in 42 m and one with a trailer or timber in 45 (32 and 34 before; 0.60 and 0.56 g).

## A scooter, a bicycle, a motorbike

Up to 65° from along the wall, the wall turns the wheel at 9 rad/s and the ride loses speed by how far it is turned. More squarely it springs back. A blow over 6 m/s throws the rider off as before (B1536).

**The rear wheel steps out** (B1997, `public/cycle-skid-rules.js`; scooter, bicycle, cargo bike and motorbike). `p.slip` is the angle between the nose and the way it goes. It is 0 while the tyre holds, and then a ride is the same to the last bit as before.

- **Hand brake with the bars turned**, from 3.2 m/s, on any road: the rear swings round at 2 rad/s, past 30° slower. Let go, it comes back in about a second and the way bends after the nose, so a short pull turns the ride sharply. Straight on it only stops.
- **A bend taken harder than the road holds**, only where it holds less than dry asphalt (wet, gravel, slush, snow, ice): the rear hangs out by a certain angle and no farther: about 6° on a wet road, 8–11° with the throttle open, 25–30° on snow and ice. The bend itself is as wide as it was.
- **Catching it**: steer against it (3.4 rad/s) or just let go.
- **A fall** only past 62° and over 5 m/s: hand brake and bars held for about a second. A scooter or a bicycle on dry asphalt stops before that, a scooter on a wet road too. The rider slides on the way they went and loses 4–19 points of health. On snow a motorbike with full throttle and full bars held for 6–7 s goes down as well.
- One hears it, and it smokes and dusts like a car's slide. Others see it, as the heading and the place they are sent differ.

## On foot

What stands in the way takes only the part of the step that goes into it. The step used to be tried along the map's x and then its z. That works for a house square on the map; at one turned to it the player stood still from half of the directions.

## Off the ground (B1996)

A vehicle used to be put on the ground every frame, so it never flew over a crest, and off an edge it fell straight while it still steered and accelerated. The rules are in `public/airborne-rules.js`, their state in `public/airborne.js`; `movement.js` asks for the height once a frame after `drive()`.

- **Take-off.** The body moves as thrown: up or down with the slope it has driven, averaged over its wheelbase, and by gravity (9.81 m/s²). The springs hold the wheels on the ground until the body is higher over it than they reach: `droop`, 0.30 m for a car, 0.35 m from 5 t, 0.25 m for a motorbike and a quad, 0.16 m for scooters, bicycles and boards. There is no other threshold; that one length keeps kerbs, joints and the facets of the terrain quiet.
- **Another level is no ramp.** A step in the height of more than 0.4 of the way plus 0.25 m is a deck, a kerb or a roof's edge: it gives no upward speed. Down off it the vehicle falls.
- **In the air** the pedals, the brake and the wheel move nothing (`drift()`); speed, direction and spin stay as they were, the engine revs freely. Walls, posts and vehicles lower than the flight are passed over, and a bridge overhead stops it. One cannot get out.
- **The nose** starts at the slope just driven and follows the flight at a rate of 3.5/s; after landing it settles in about a quarter of a second.
- **Landing** speed is measured against the ground's own slope. Up to 3 m/s of it is free for a car or a motorbike and 1.5 for light ones; only a blow over 6 m/s after that dents the car, nose first, or throws the rider. So the 1.6 m ramp at 80 km/h (6.5 m/s) does no harm, and a fall from 7 m (12.6 m/s) dents a little. The thump, the dust and the camera come from the same number.
- **Others see it** through the height their snapshots already carry. The server's movement check (`server/leap.mjs`) looks at the horizontal way only and needed no change. More than 0.32 m over the ground is drawn as flight.
- A lorry lifts the front of its trailer with it; the trailer's own wheels stay on the ground.

How `droop` was chosen: 407 routes, 128 km of the real streets, bridges and viaducts, driven at a constant speed by `hover()`. A car leaves the ground about 8 times at 30 km/h, 15 at 50, 27 at 70 and 49 at 90, over 10 cm only 7 times at 30 km/h and 19 at 70, and nearly the same at 30, 60 and 144 frames a second. With 0.2 m ordinary unevenness made hops. The real jumps are the crests of Toompea tänav, Falgi tee and some places on Paldiski mnt and Laagna tee.

## A shoved car (B1996)

With the compiled physics a parked car is a body of `docs/physics-core.md` (B2329); this is how it goes without it, and for the cars of the traffic.

The rules are in `public/shoved-rules.js`. How two vehicles share a blow is unchanged (`collide-rules.js`).

**Off a wall.** A shoved car stopped dead at the first wall, and only when its middle was there, so its nose stood inside the house. Now `course()` works out its whole way at the hit: it slides until its body touches, the wall throws it back by the wall-hit rules above, and it slides on, at most five legs. Locked tyres hold it well: straight on it comes back about 0.1 m; into a slanted wall it is turned and slides off along it.

**A parked car** has that way on its entry in the room state (`slid: {at, way}`), sent at the hit. Every page plays the same slide. Before, the others saw the car jump when it had already stopped. The server takes only a way that hangs together, begins within 20 m of the car and is told by someone within 60 m (`server/rides.mjs`). A car of the traffic has the way in its accident record (`way`).

**Another player's car** stood like a wall. Now:

1. The page that drives into it feels its own share at once and tells the server where they touched (`contact: {id, ram}`).
2. The server works out the blow itself from the two players' snapshots (`judge()`), and tells the other driver.
3. That driver's page adds it to its car's motion. Only that page ever moves the car, so nobody fights over the place.
4. Until the snapshots show it, the first page draws the car ahead by the part they do not show yet (`foreseen()`). When another car's snapshot lands right inside this one (a slow computer, a fast head-on), that counts as the hit too; before, the two could pass through each other.

Both pages may find the same contact, head-on for example. The first one to tell counts and each driver feels one blow. A car that stood with nothing pressed slides on its handbrake instead of rolling off; any key lets it go.

Limits against pushing somebody about (`ram` in the rules):

| | |
|---|---|
| two blows of the same two cars | 0.5 s apart |
| one blow | 12 m/s of push, over what stops the other's own speed |
| from one player to another | 30 m/s of blows in 20 s, then the car stands like a wall for that player |
| from all together | 45 m/s in 20 s |
| the speed a page names | no more than its last positions show (×1.3 + 4 m/s) |
| cannot be shoved | players at peace or away, passengers, right after a teleport |

A scooter or bicycle rider is still knocked off as before (B1546), and a two-wheeler does not shove a car.

## A thing knocked about (B1997)

Since B2327 the compiled physics works the falls out (`public/topple-core.js`, docs/physics-core.md) once it has loaded, some seconds into the game; what follows on
`topple-rules.js` holds until then, where it cannot be loaded, and with `?phys=0`. How a way is sent and played is the same for both.

Bins, benches, cones, signs, crates, café chairs and parked scooters used to follow a fixed curve with one hop: through walls, through each other, and a scooter stood upright again at its new place. The rules are now in `public/topple-rules.js` (pure), the street's side in `public/topple.js`, `things.js` and `rides.js`.

**Worked out once.** The page that saw the hit works out the whole tumble in that frame, at most 4 s of it: gravity, contact impulses at the thing's corners with bounce and friction (`stuff`: by material), the ground's height every 30 cm, walls, posts, and each other. That is not an engine that runs along; until something is hit nothing is computed at all. The first blow is the car's speed, less what crumples over 8 m/s, at bumper height; a kick or a slow push goes high up, so the thing falls over.

**Told as a way.** The tumble is cut down to at most 14 poses (between them a parabola in the air, a line on the ground), 18 characters each, and every page plays that one string, also the page that worked it out. So everybody sees the same tumble and the same end. A thing goes with the event it always had (`broke: {..., way}`); others it knocked over or pushed go with it. The room state keeps only the last pose (`end`) for those who come later. A parked scooter has its way on its entry (`fell: {at, from, way}`), as a shoved car has. The server checks the form and the length of every way (`validWay`, `validFell`), and that a parked ride moves no more than 20 m.

**They push each other.** What stands loose or lies within 24 m may be met: cones, crates, boxes, chairs, bins (when the blow is stronger than their bolts), lying things and parked two-wheelers. At most 12 move in one tumble; the rest stands like a wall. Pieces of one thing (a bench falls apart) do not push each other.

**At rest** it lies on at least three points of its own shape on the ground's slope. A thing that would slide or roll on for long is braked more the farther it has come and from 2 s on, so it ends within 22 m (a scooter within 17) and in 4 s also on a steep street.

**A thrown rider's scooter** goes on without them at 0.6 of the speed, falls to the side it leaned to and lies there. Whoever gets on picks it up.

Since B2327 a thing thrown or put down by hand goes the same way (it had an arc of its own), and a foot or a bumper pushes on what already lies there (`push-rules.js`).

Cost: 0.3–3 ms for one thing, once, at the hit; 5–20 ms for a pile of several. The first tumbles of a page would take several times as long until the browser has compiled them, so eight tiny ones that nobody sees are worked out in the first seconds. Playing a way makes no garbage.

## Where the method comes from

Impulses with restitution and Coulomb friction: Chris Hecker, "Rigid Body Dynamics, part 3: Collision Response" (Game Developer, 1997), and the idea of Box2D-Lite (Erin Catto, GDC 2006, MIT licence). No code was copied.

## Checking it

`node dev/traffic-check.mjs --url …` (B2329): cars of the traffic are hit along, from the side and once more, on two pages: where each
shows them at rest, what one who comes later sees, and that they stand on their wheels again when cleared.

`node dev/hands-check.mjs --url …` (B2327): crates piled up by hand, a cone thrown at the pile, things kicked along, one thing taken by two at once and one who comes later, on two pages.

`node dev/topple-check.mjs --url … [--before …] [--film]` (B1997): a car through a row of things, things against a wall, parked scooters, a rider against a post, in two pages: how far apart both have everything at the end, and with `--late` what a third page finds that joins afterwards.

`tests/wall-hit.test.mjs` drives vehicles and a walker at walls by a fixed simulation: at every angle, at 14 to 144 frames a second, at pieces of a house front side by side, in corners, and against thin walls at top speed.

`node dev/physics-check.mjs --url http://127.0.0.1:PORT [--before URL]` does seven such moves in the running game at a real house wall, picture by picture, and prints how far each went along the wall, the most the heading turned in one frame and the wear. `--film` also makes a video, two servers side by side.

`tests/airborne.test.mjs` and `tests/shoved.test.mjs` hold the rules of B1996.

`node dev/flight-check.mjs --url URL [--before URL] [--film]` drives over the crest of Toompea tänav and off ramps it lays on a street, on a clock that goes on a picture at a time. `node dev/shove-check.mjs --url URL [--before URL] [--film]` opens two players on one server, lets one drive into the other's car and into a parked one, and prints what each page saw and how far apart the two are.

`tests/cornering.test.mjs` and `tests/cycle-skid.test.mjs` hold the cornering and the skids of B1997, `tests/firm-steer.test.mjs` the answer to the wheel (B2133). `node dev/handling-bench.mjs [--repo another/copy] [--only grip,brake,corner,slide,laps,cost] [--types Car,Sport]` measures every vehicle without a page, also those of another copy of the game to compare with. `node dev/skid-check.mjs --url URL [--before URL] [--film]` skids and bends on the airport's runway in the running game.

## Tyres one can choose (B2291)

`public/tyre-rules.js` `treadHold()` changes the grip that the ground leaves (rain, slush, snow, ice, an unpaved road), only for a car of one's own whose tyres were changed; nothing else in the driving knows of them. The ordinary car at 50 km/h, best g in a bend / metres to a stop (`node dev/handling-bench.mjs --only tyres`):

| Tyres | dry | soaked | slush | snow | ice | gravel | gravel in winter |
|---|---|---|---|---|---|---|---|
| as sold | 1.09 / 10.5 | 0.75 / 14.3 | 0.79 / 13.8 | 0.48 / 21.2 | 0.21 / 39.3 | 0.53 / 19.4 | 0.31 / 29.3 |
| summer | 1.09 / 10.5 | 0.85 / 12.9 | 0.73 / 14.8 | 0.38 / 25.4 | 0.17 / 45.4 | 0.53 / 19.4 | 0.28 / 32.3 |
| winter | 1.03 / 10.6 | 0.75 / 14.3 | 0.85 / 12.9 | 0.63 / 16.7 | 0.34 / 27.7 | 0.55 / 18.7 | 0.51 / 20.2 |
| gravel | 1.01 / 10.7 | 0.72 / 14.9 | 0.74 / 14.7 | 0.50 / 20.5 | 0.19 / 41.3 | 0.67 / 15.9 | 0.41 / 24.2 |

The race tracks are rooms of their own and know no tyres, so records stay comparable.
