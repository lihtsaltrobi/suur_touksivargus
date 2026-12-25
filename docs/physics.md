# Physics: walls (B956)

What happens when something runs into a wall. The rules are in `public/wall-hit-rules.js` and have no game state; `physics.js` `drive()` uses them for vehicles and `movement.js` for the player on foot. The tyres, gears and weight of a car are in `motion.js` (B767), two vehicles that meet are in `collide-rules.js` (B1147), and what gives way is in `mass-rules.js` (B1546).

## A car

Each of the car's circles (nose, middle, tail) that touches a wall gets an impulse there: along the wall's normal, so that the speed into the wall is taken away and a little of it comes back (30% at walking pace, 9% at 50 km/h, nothing when it only leans), and along the wall, the rub of the sheet metal (at most 0.3 of the first). Off the centre the impulse also turns the car, so the nose is thrown off the wall and the tail comes round. The rest of the frame goes on from there, and the tyre model catches the slide. For 0.15 s after a touch (`p.touch`) the tyres slide also at walking pace, or a car that leans on a wall could never come round.

The blow (dents, sound, glass, police) is the speed into the wall where it was touched, so a first hit dents as it did before. Against a vehicle that cannot be shoved (another player's car, a bus) only the difference counts when that one drives on ahead.

## A scooter, a bicycle, a motorbike

They have no sideways slide. Up to 65° from along the wall, the wall turns the wheel at 9 rad/s and the ride loses speed by how far it is turned. More squarely it springs back. A blow over 6 m/s throws the rider off as before (B1536).

## On foot

What stands in the way takes only the part of the step that goes into it. The step used to be tried along the map's x and then its z. That works for a house square on the map; at one turned to it the player stood still from half of the directions.

## Where the method comes from

Impulses with restitution and Coulomb friction: Chris Hecker, "Rigid Body Dynamics, part 3: Collision Response" (Game Developer, 1997), and the idea of Box2D-Lite (Erin Catto, GDC 2006, MIT licence). No code was copied.

## Checking it

`tests/wall-hit.test.mjs` drives vehicles and a walker at walls by a fixed simulation: at every angle, at 14 to 144 frames a second, at pieces of a house front side by side, in corners, and against thin walls at top speed.

`node dev/physics-check.mjs --url http://127.0.0.1:PORT [--before URL]` does seven such moves in the running game at a real house wall, picture by picture, and prints how far each went along the wall, the most the heading turned in one frame and the wear. `--film` also makes a video, two servers side by side.
