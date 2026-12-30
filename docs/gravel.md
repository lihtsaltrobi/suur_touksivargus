# Unpaved roads (B2265)

Most of the small roads in the country are not paved. The data gives each way a class (`public/road-surface.js`: compacted, gravel, dirt, grass) and a width (7 m a public gravel road, 5.5 m a village street, 4 m a forest track or a farm drive). `public/gravel-rules.js` says what lies where on them. It goes by the place alone, with dice of whole numbers that a graphics card works out exactly as JavaScript does, so nothing is sent and the picture, the tyres, the springs and every player's page agree on each hole.

## What it looks like

`public/winter.js` paints it in the road's own shader, with no meshes, textures or draws of its own:

- **Wheel tracks** 1.5 m apart, pressed smooth and pale: one pair down the middle of a road up to 6.4 m, a pair each way on a wider one. They wander a little.
- **Loose stones** beside the tracks, grass on the crown of a narrow road and in from the edges: hardly any on a kept road, most on a forest track.
- **The edge** wanders up to 0.55 m in from the mapped width: there the road is left out and the ground under it shows.
- **Potholes** (at most one in 4 × 4 m, in bad stretches of about 46 m) and **washboard** (ripples 0.8 m apart on compacted and gravel roads, in stretches of about 60 m).
- **Rain**: the holes and the lowest places of the tracks fill with standing water, which mirrors the sky (`gPool` in `public/wet.js`), and dirt turns to mud. **Winter**: snow, driven hard and brownish in the tracks.
- In a junction and on a yard there is no lane to measure in: only the ground itself. Paths up to 3 m wide have no tracks.

## How it drives

`footingAt()` in `public/rides.js` asks for the grip, how loose the rear is and the pace; on any other ground it answers what it did before, and `car()` in `public/motion.js` then runs as before to the last bit (`tests/gravel.test.mjs`).

| stop from 80 km/h, the ordinary car | metres | g |
|---|---|---|
| asphalt | 24.6 | 1.02 |
| compacted, in the tracks / beside them | 36.8 / 45.2 | 0.68 / 0.56 |
| gravel, in the tracks / beside them | 39.6 / 51.2 | 0.64 / 0.49 |
| gravel with full washboard, in the tracks | 55.1 | 0.46 |

In a bend it holds 0.64 g in the tracks and 0.47 beside them (1.15 on asphalt); a corner of 18 m radius is taken at 38 and 33 km/h (51). The tail steps out to 11–13° (8° on asphalt) and takes 0.7 s to come back (0.5).

Real ones: a passenger car on a gravel road braked at 0.48 g on average, a drag sled gave 0.52, and the paper cites 0.4 to 0.8 for gravel ([Experimental skid analysis of a vehicle on a gravel road, SATC](https://www.satc.org.za/archive19/assets/3b_09.pdf)). It needed 1.165 times as long with ABS; the game leaves that out. The game's asphalt is grippier than most real roads (1.02 g), so the ratio to it is a little harsher than the real one.

- **Washboard** makes the wheels hop: up to 38% of the grip goes, from 10 km/h on and most from 50. Real ripples are 0.3 to 1 m apart ([Washboarding](https://en.wikipedia.org/wiki/Washboarding)).
- **Off-roaders** win back a part of what is lost (SUV 16%, quad 45%, tractor 60%), sports cars lose more. Lorries were limited by their brakes and lose less.
- **Small wheels** go slower: a scooter keeps 72% of its top speed in the tracks and half of it beside them, a skateboard 40% and 25%, a bicycle 86% and 72%. The stones push the bars aside, by the place.
- **The body** rocks over holes and ripples on every page alike (`bumps()` in `public/lean.js`); the view and a controller shake (`roughOn`).

## Dust, stones, glass

Dry, a pale cloud hangs behind the wheels for some two seconds (`haze` in `public/puffs-rules.js`), out of the one pool of 280 puffs, 45% of it on a slow device; in the rain mud flies instead. Stones tick against the floor, more on the loose ones, and a hole knocks (`public/suspension.js`).

Whoever follows another car closely and fast on gravel may get a stone in the windscreen: at most 1.2% a second (`chip`). It cracks as in a crash (`public/glass-rules.js`), so others see it and the repair mends it.

## Checking it

`node dev/handling-bench.mjs --ground gravel [--track 0..1] [--wash 0..1] [--wet 0..1] [--snow]` measures the vehicles there. `node dev/gravel-check.mjs --url URL [--film]` lets one player drive and another look on: how alike the car rocks on both pages, the dust on each, and driving with a controller and by touch.
