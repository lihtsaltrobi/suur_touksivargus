# The heights of the highways (B2263)

Every main and secondary highway (OSM trunk, primary, secondary; 5110 km of carriageway) lies on a height profile of its own, worked out once and kept in `server/highways.json.gz` (under 1 MB). The elevation model has one height each 18.75 m, off the road as often as on it. A highway laid straight on it jumped at random: at its own speed a car left the ground about 3000 times over the network.

## The rule

One rule for every road, without a list of places:

1. **Roads, not tiles.** `tools/highways.mjs` joins the archive's streets into roads through their junctions. The biggest is laid first; a lesser road takes the bigger one's height where they meet. A tile's edge is only where the line is cut.
2. **Measured heights.** Every 5 m the laser ground (dtm-1) on the carriageway itself. In a town, where the houses stand on the game's coarse ground, that ground, unless it lies half a metre or more over the laser's. A measured deck and a railway crossed on the level give their own height. A bridge without a deck goes straight from end to end.
3. **The norm says how sharply it may bend.** `profile()` in `server/highway-profile.mjs` lays the closest smooth line that keeps to the vertical curves of the design norm at the road's speed: its limit, without one 90 km/h, on a link between two highways 60. A real hill is longer than that and stays; a step of the model is shorter and goes.
4. **Road and ground by one function.** `highways()` in `public/grades.js` lays both on the profile, the ground 15 cm under the asphalt, and eases them into the land over the shoulder. It depends on the place alone, so every player gets the same height.

A deck of the surface model (`server/viaducts.json.gz`) is evened out at the server's start (`evenTops()`): its last point often stands on a sign, and the road beyond went on up from it.

The middle of Tallinn (1.1 km round the centre) is measured place by place and is left alone.

## The limits

`server/highway-norm.mjs`, from *Tee projekteerimise normid* (minister's regulation 2015 no. 106 as changed by 2021 no. 89), tables 2.11, 2.15 and 2.16, the lowest design level:

| km/h | crest, least radius m | sag, least radius m | steepest slope |
| --- | --- | --- | --- |
| 40 | 260 | 200 | 10 % |
| 50 | 460 | 200 | 9 % |
| 60 | 1000 | 300 | 8 % |
| 70 | 1700 | 400 | 7.5 % |
| 80 | 2600 | 500 | 7 % |
| 90 | 4500 | 650 | 6.5 % |
| 100 | 8000 | 1000 | 6 % |
| 120 | 18000 | 1500 | 6 % |

A wider carriageway begins over 10 m along for each metre aside (`FLARE` in `public/street-edge-rules.js`).

## Measuring

`node tools/highway-audit.mjs` drives all of it in both lanes, with `footing()` and `hover()` as the game's car has them, and lists the places over the norm, worst first. `--check` ends with an error when a car leaves the ground on a main highway at 50 km/h or more, or when more places are over the norm than the ceilings written in the file. The whole country takes about seven minutes; `--box`, `--road` and `--every` take a part.

Places over the norm, the whole country, both lanes (5145 km):

| | height | bend | slope | width | in the air |
| --- | --- | --- | --- | --- | --- |
| trunk, before | 537 | 15384 | 161 | 152 | 1097 |
| trunk, after | 14 | 88 | 2 | 27 | 1 |
| primary, before | 144 | 8184 | 56 | 123 | 345 |
| primary, after | 20 | 59 | 2 | 15 | 3 |
| secondary, before | 683 | 29710 | 268 | 297 | 1552 |
| secondary, after | 24 | 125 | 11 | 26 | 1 |

What is left is mostly in towns, at 50 km/h or less, where a deck, a side street and the map's own corners meet; the worst is the Haabersti viaduct's end on Paldiski mnt (-5143,1927). A new road whose bank the laser has not seen (the ring road's viaducts) lies on a bank of the norm's own shape. Where a highway passes under a green bridge for animals (-12944,29400; 31542,34743; 36357,40553), the coarse model has the bridge as a hill: the road goes through it in a cutting, the bridge itself is not drawn, and a forest track over it crosses on the level. Past the Latvian border the map has roads but no ground: the road there runs down to 0 m by the norm.

`node dev/highway-drive.mjs --road "Tallinn — Tartu" --at x,z --km 2` drives a stretch in the running game.

## After a change of the map, a deck or a measured line

```sh
node tools/highway-laser.mjs          # the laser ground that is not in .debug/laser yet
node tools/smooth-highways.mjs        # server/highways.json.gz, about a minute
node tools/smooth-roads.mjs           # the other roads out of town (--tiles none: only drops what now lies along a highway)
node tools/highway-audit.mjs --check
node tools/bridge-ground.mjs --check
```
