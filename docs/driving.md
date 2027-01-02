# Driving: everything that drives by itself

Since B2388 a vehicle that drives by itself has a place, a heading, turned front wheels and a speed, and its place changes only by rolling. Nothing is pushed aside on
its line any more: another lane, a way round something, room for an oncoming one and the edge of the road for a siren are all *another line to steer for*.
The player's own vehicle is not part of this (docs/physics.md).

## The model (`public/drive-rules.js`)

A body is a list of eight numbers: x, z, yaw, the angle of the front wheels, the speed along the nose, and what slides (vx, vz, spin). `specOf(type)` and `busSpec(kind)`
say what a vehicle can do: wheelbase, the lock and how fast the wheels are turned, acceleration, brakes, and half its body.

- `roll(b,k,dt,steer,v,hold)` is the only thing that moves it. The rear axle goes where the rear wheels point. A bend faster than the tyres hold runs wide; `hold` is the
  grip of the road now (`grip.now` in `traffic-drive.js`, from the weather and the season).
- `steerFor` turns the wheels for a place ahead on the line (pure pursuit); the faster, the further ahead (`sight`).
- `push(b,vx,vz,w)` is a blow: what it gives along the nose rolls on, what it gives across slides until the grip has stopped it.
- `room(b,k,line,reach)` drives the body along a line on trial and says after how many metres it touches one of the boxes in `about`.
- `slip` and `spun` say how far somebody moved as no wheels could. The checks use them.

Numbers in flat lists, no objects made while driving, no game state: it can go into the Rust core (docs/physics-core.md) as it is.

## Who uses it

| What | How | Where |
| --- | --- | --- |
| Cars, vans, lorries, taxis, bin lorries of the traffic | the clock says where the car should be; near the player its body steers after that place, and the clock's place waits for the body (`waits`) | `road-art.js`, `traffic-drive.js` |
| Buses, trolleybuses | driven along their own line from the metres of the line alone (`driven(k,at).pose(m)`), so it is the same on every page | `driven-line.js`, `transit*.js` |
| Motorcades | the same | `motorcade.js` |
| Fire engines, ambulances, patrol cars going home | a whole drive worked out at once (`drivenTrip`), then read by the clock | `vehicle-trip.js`, `callout.js` |
| The patrol car and van of a chase, a traffic stop, the escort of a wide load, the ordered taxi | driven on the page that leads them, after something that moves | `chauffeur.js` |
| The waste firm's lorries, the plough firm's machines, the horse thief's tractor | on a leash behind the point their own code moves (`leash`) | `vehicle-trip.js` |

**A route given beforehand** (the cars that leave a ferry, B2387): `drivenTrip(line,v,{type,rest,from,back})` with `line` as `[[x,z,pace],…]`. It answers `{line,length,seconds,at(t,out)}`;
`at` gives x, z, a, v and the metres gone at t seconds. The same numbers come out on every page, so only the line and the time it began need to be shared.

Left as they were, because something else holds them: trams (rails), the vans of street events (straight along the kerb), cars in the business halls, bicycles and scooters,
a car pushed by hand, the sleigh, and trailers of the player.

## Hindered

`look()` gathers what stands about as boxes, and the car asks `roomOn(line)`: how far it gets. In this order it

1. brakes for the room there is, as hard as the tyres hold;
2. tries the lines beside its own (never past a queue, over the middle line only with the other lane free);
3. backs off a little when that gives it the room (`backFor`);
4. waits and hoots; after a long wait it squeezes by with less air.

A person on foot in the street beside its way is passed at walking-pace speed (`CAREFUL` in `spacing.js`).
One that goes back to its lane at speed looks at where that takes it, not only straight ahead.
A bus brakes, waits and hoots, then drives a little faster and stops shorter until it is on time again (`transit-halt.js`, `transit-late.js`).
Who takes a bus (B2443, `public/bus-take.js`) holds it in the same way with `car:2`: it stays although it has waited to its cap. From then on it is a ride, 'Bus' or 'Troll' in `motion.js`, and its departure drives no more.

No body goes into another. Who touches somebody already may go on only where it gets no deeper into him (`deeper()` in `drive-rules.js`), and whatever a driver's patience
says, he goes no faster than lets him stop before whom his own body comes to on the line he steers for. Out of a knot he backs, takes another line, or goes over to where
he gets furthest. Everybody tells the speed he really goes: an ambulance that stands and said 14 m/s was reckoned gone.

## Blows

The physics core works out the blow as before (weights from `mass-rules.js`). Below an accident the struck car is pushed (`push`), slides, and drives back to its line by itself.
Its push goes to the other pages as an event. In an accident it tumbles as before, and once cleared it drives back to its way (`car.joins`).

## Everybody sees the same

Undisturbed traffic is still a pure function of the clock. What a body does near a player depends on what stands there, which the pages know from the same sources.
A car that has been held up is told to the others as before (`shared-cars-rules.js`), and a page that follows steers its body after that word.
The word says where the body is, and `lat`, the line it steers for, so the other page's body does the same a moment later; where the leader brakes the follower brakes on till the next word (`slowing`).
A follower may pull away harder and make up more at a time than its own driver would (`told` in `drive`), or it would trail behind for good.
Side by side in Node the two bodies are 0.1–0.2 m apart half of the time and under 0.5 m nine times in ten. In two real pages in the thickest traffic of the centre it is about 0.4 m
and 1.2 m, with 85–90 % of the cars within a metre: worse than the point that was simply put there (0.1 m and 0.4 m), which is the price of a body that cannot leap.

## Holes in the street

The barriers and cones of a burst water main are things of the street (`things.js`): they fall when something hits them, for everybody. `inTheRoad` in `street-events-rules.js` tells the traffic what
is in its lane. No hole is dug in a junction (`suits`).

## Checks

- `tests/driving.test.mjs`: the model, a bus on corners, a chase through the traffic, ten minutes round a car left in the lane.
- `tests/driving-places.test.mjs`: two minutes of the traffic in the centre, Lasnamäe, on the Muuga road and in Rakvere, round fences too.
- `node dev/jam-sim.mjs --at kristiine --minutes 5 --starts 4 [--works 3] [--strict]`: how long anybody stands, who moved as no wheels could, and who was in another.
- `node dev/driving-check.mjs --url …`: the same measure in a real page with films; `--pair` compares two pages.
  `--scenes koik` watches the whole traffic with sirens sent all the time and fails when two bodies are in one another for more than 5 pictures.

Still open: where a bus's line runs about 2.1 m beside the lane of the cars (centre, 584,617) a bus rubs along a car that stands there, and `koik` fails for it.

## What it costs

One picture of a street with 25 cars (road-art.js ticks, clearing, lights; old and new by turns in Node, some tens of microseconds either way):

| | the new one takes |
| --- | --- |
| free traffic | 1.4–1.5 times the old one's time |
| a car left across the lane, queues on both sides | about twice |

Measured before every car also looked whom its own body comes to; that look has not been measured.

Rolling a body on for one picture (`drive`) costs a few path lookups; a look round with a trial drive (`look` and `roomOn`) is the dear part, so only a car that is hindered, or
goes over to another line, does it, and the next try of a line waits half a second. Cars out of the picture and over 60 m away stay points on their line, as before.
