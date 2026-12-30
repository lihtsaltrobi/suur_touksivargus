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
| trunk, after | 14 | 85 | 2 | 27 | 1 |
| primary, before | 144 | 8184 | 56 | 123 | 345 |
| primary, after | 18 | 58 | 2 | 15 | 2 |
| secondary, before | 683 | 29710 | 268 | 297 | 1552 |
| secondary, after | 24 | 125 | 11 | 26 | 1 |

What is left is mostly in towns, at 50 km/h or less, where a deck, a side street and the map's own corners meet. A new road whose bank the laser has not seen (the ring road's viaducts) lies on a bank of the norm's own shape. Where a highway passes under a green bridge, see below. Past the Latvian border the map has roads but no ground: the road there runs down to 0 m by the norm.

`node dev/highway-drive.mjs --road "Tallinn — Tartu" --at x,z --km 2` drives a stretch in the running game.

`--lines file.json` goes along given lines both ways, by car or on foot, and tells where something held it back and the sharpest step.

## Green bridges

Earth, grass and bushes for the animals on a concrete tunnel that the highway goes through (B2284). `tools/green-bridges.mjs` finds them among all the tunnels of car roads in the map: one is a green bridge when no building, railway or paved street lies over it, and the map calls it a `wildlife_crossing` or the laser ground lies 4 m over the road along it. Of 225 tunnels in Estonia five are:

| | place | known from | height of the earth from |
| --- | --- | --- | --- |
| Kolu | Tartu mnt (18949,27667), four carriageways | wildlife_crossing | laser |
| | Tartu mnt (31516,34734) | laser | laser |
| | Tartu mnt (36359,40563) | laser | laser |
| Võõbu | Tartu mnt (45128,44501), three carriageways | wildlife_crossing | a guess: 7.5 m over the road, 1:5 down (built after the laser flight) |
| | Pärnu mnt (-12950,29386), a gravel road goes over it | laser | laser |

`server/green-bridges.json` has a line over the road from foot to foot with its heights, and the carriageways under it. In the tiles that is a deck line (`public/grades.js`, `green`): the ground keeps the road's cutting, who walks or drives on top stands on the deck, and so does the track. `public/green-bridge.js` draws the portals, the walls and the vault, the earth in the ground's own look, the bushes and the fence, and lays what stops people and cars. A lesser road through the same bridge gets its height from the laser in the same file.

```sh
python tools/extract-green.py estonia-latest.osm.pbf green.jsonl
node tools/green-bridges.mjs green.jsonl --list
```

## After a change of the map, a deck or a measured line

```sh
node tools/highway-laser.mjs          # the laser ground that is not in .debug/laser yet
node tools/smooth-highways.mjs        # server/highways.json.gz, about a minute
node tools/smooth-roads.mjs           # the other roads out of town (--tiles none: only drops what now lies along a highway)
node tools/highway-audit.mjs --online --check   # --online only the first time: it fetches the ground of about 18 300 tiles into .debug/elevation.sqlite
node tools/bridge-ground.mjs --check
```

When the audit ends with "tiles without heights", its counts are worth nothing: the holes are read as steps. Run it again with `--online`.
