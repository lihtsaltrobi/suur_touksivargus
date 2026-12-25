# Physics: walls (B956), flight and shoves (B1996)

What happens when something runs into a wall. The rules are in `public/wall-hit-rules.js` and have no game state; `physics.js` `drive()` uses them for vehicles and `movement.js` for the player on foot. The tyres, gears and weight of a car are in `motion.js` (B767), two vehicles that meet are in `collide-rules.js` (B1147), and what gives way is in `mass-rules.js` (B1546).

## A car

Each of the car's circles (nose, middle, tail) that touches a wall gets an impulse there: along the wall's normal, so that the speed into the wall is taken away and a little of it comes back (30% at walking pace, 9% at 50 km/h, nothing when it only leans), and along the wall, the rub of the sheet metal (at most 0.3 of the first). Off the centre the impulse also turns the car, so the nose is thrown off the wall and the tail comes round. The rest of the frame goes on from there, and the tyre model catches the slide. For 0.15 s after a touch (`p.touch`) the tyres slide also at walking pace, or a car that leans on a wall could never come round.

The blow (dents, sound, glass, police) is the speed into the wall where it was touched, so a first hit dents as it did before. Against a vehicle that cannot be shoved (a bus, a player at peace) only the difference counts when that one drives on ahead.

## A scooter, a bicycle, a motorbike

They have no sideways slide. Up to 65° from along the wall, the wall turns the wheel at 9 rad/s and the ride loses speed by how far it is turned. More squarely it springs back. A blow over 6 m/s throws the rider off as before (B1536).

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

## Where the method comes from

Impulses with restitution and Coulomb friction: Chris Hecker, "Rigid Body Dynamics, part 3: Collision Response" (Game Developer, 1997), and the idea of Box2D-Lite (Erin Catto, GDC 2006, MIT licence). No code was copied.

## Checking it

`tests/wall-hit.test.mjs` drives vehicles and a walker at walls by a fixed simulation: at every angle, at 14 to 144 frames a second, at pieces of a house front side by side, in corners, and against thin walls at top speed.

`node dev/physics-check.mjs --url http://127.0.0.1:PORT [--before URL]` does seven such moves in the running game at a real house wall, picture by picture, and prints how far each went along the wall, the most the heading turned in one frame and the wear. `--film` also makes a video, two servers side by side.

`tests/airborne.test.mjs` and `tests/shoved.test.mjs` hold the rules of B1996.

`node dev/flight-check.mjs --url URL [--before URL] [--film]` drives over the crest of Toompea tänav and off ramps it lays on a street, on a clock that goes on a picture at a time. `node dev/shove-check.mjs --url URL [--before URL] [--film]` opens two players on one server, lets one drive into the other's car and into a parked one, and prints what each page saw and how far apart the two are.
