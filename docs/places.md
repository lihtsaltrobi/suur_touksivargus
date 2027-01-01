# Town and country

What stands and walks beside a road depends on the kind of place it runs through (B2264, B2266). One file answers for everybody: `public/place-rules.js`. Ask it; do not write a condition of your own.

| Kind | Where | People, of a town's | Pavement, kerb, benches, bins | Adverts | Lamps | Zebra the map does not have | Rental scooters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| town | the whole of Tallinn, Tartu, Narva, Kohtla-Järve and Pärnu; other towns where houses stand | all, half at a small town's edge | yes | yes | yes | at most 50 km/h | yes |
| small town | an alevik or alev where houses stand; a village with as much floor as a suburb of blocks | 0.2 to 0.7 | yes | yes | yes | at most 50 km/h | no |
| village | five houses or more within 150 m | 0.09 to 0.3 | gravel shoulder | no | every other one along a highway | no | no |
| open | all the rest | 0.01 | gravel shoulder | a big board now and then beside a main highway (põhimaantee) | where highways meet | no | no |

* On gravel there are 0.4 times the people, and never an advert or a zebra, in a town too. A mapped crossing always stays. The sign, the lights, the people who wait and the cars that stop all come from the list of zebras, so they go with it.
* In a village and a small town pairs of people talk in the yards (`yards()` in `public/chats-rules.js`), before a house on the side of the road. Rain, snow and the night send them home like everybody else.
* A bridge keeps its walks. A small traffic island keeps its kerb.

## Where the kind comes from

`tools/pack-settled.mjs` works it out for every hectare of Estonia, from the settlement's name (`server/areas.json.gz`) and the houses of the map archives, into `server/settled.bin.gz`. Run it again after a new map. `server/settled.mjs` lays it on the ways of a tile as they go out:

* `way.rural`: `[[from, to, kind, share of people], …]` in metres along the line. A town's street has none, so nothing about it changes.
* `way.road`: 0 on a main highway, 1 or 2 on a secondary one; only where the way has `rural`.

Every player gets the same tile, so everybody sees the same.

## Houses (B2262)

The houses ask the same hectares. `tile.settled` has the kinds of a tile's nine hectares (`kindsOf()` in `server/settled.mjs`), `placeOf()` in `public/housing.js` reads it. The five cities of the first line (Tallinn, Tartu, Narva, Kohtla-Järve, Pärnu) have `-` there and keep the rules of a city in `public/housing-rules.js`; everywhere else `countryType()` in `public/country-house-rules.js` says what a house is.

What makes each place recognisable, from photographs:

* **Farm**: a long, low dwelling of one storey under a roof as high as its walls, of grey eternit. Boards in ochre, red, brown or grey, or bare logs; white window frames, a chimney at the ridge, a small porch. Round it unpainted sheds of upright planks, a long barn or a cowshed of white silicate brick. Two ruts for a drive, apple trees, a potato patch, a well, a birch or two.
* **Village**: the same, and plastered or silicate brick family houses of the 1960s to 1980s; hedges and fences by the road.
* **Small town**: family houses under pitched roofs, garages, and old blocks of flats of two to five storeys in silicate brick, grey plaster or panel. Hardly anything new.

How a house gets its height and roof:

1. From the Land Board's building model (LoD2), which also says what a building is (`etak`: a home, an outbuilding, a foundation, a ruin). `server/land.mjs` takes the eaves of low sheds and shallow roofs too outside the cities; the tables are `lod2_v4`.
2. About one house in nine outside the cities (94 907 of 869 076) is not in the model. `server/house-guess.mjs` guesses from its outline and address: a small one is a shed 2.2 m to the eaves, a middle one a home. Before, 84 262 of them stood 6.4 m high whatever they were.
3. B1803: the building register's year, storeys and use belong in `known()` of `server/house-guess.mjs`; what it returns goes before the guess.

The roofs are in `public/country-roof-rules.js`: two slopes of corrugated sheet with eaves and gables, or one slope over a shed. A plan with a porch or an annexe has the roof over its largest rectangle. A block that says its own `style` (the farm's cowshed, `farm-yard-rules.js`) keeps it.

## Yards (B2262)

`public/country-yard-rules.js` plans the yard of each home outside the cities from where it stands: a drive to a place beside the house, a hedge or fence, a potato patch, a glasshouse, firewood, a well, apple trees and a few big ones. `public/country-yard-job.js` lays them with the streets in the tile worker (`public/country-yard.js` gathers on the page what they keep off): the drives, hedges and fences go into the tile's road mesh, the trees into its woods, so a yard has no mesh of its own. A yard keeps off roads, houses, doors, water, tracks and whatever a feature keeps clear (`clearings.js`). A home whose drive would cross the edge of its tile gets none.

`node dev/houses-check.mjs` draws ten farms and five small towns by a fixed seed (`--places`), counts the types per kind of place (`--count`), compares every house of Tallinn, Tartu and Pärnu with another checkout (`--cities`) and measures the building time (`--build`). `tests/country-houses.test.mjs` holds the rules.

### Cars in the yards (B2434)

`yardOf()` gives the places for cars with the drive (`cars`: x, z, heading): one beside the house, a second beside it or behind it on a long drive. Where there is room some homes have a roof on posts or a garage with its door up. In the big cities only the one-family houses (`yard-cars-rules.js family()`) get a drive and a car, nothing else of a yard; a front garden's fence has a gap there (`streets.js driveNear`).

`public/yard-cars-rules.js` says which home has a car and what kind: as mixed as the traffic of the place, and by an old farmhouse every other one is a countryside car, one kind to a tile. `public/yard-cars.js` puts them on the tile as parked cars (`parked-cars.js`): they turn real beside the player, and come and go with the hour (`parked-hours-rules.js`, use `yard`). `tests/yard-cars.test.mjs` walks real squares of nine towns: no car in a wall, on a street, in a tree, a fence or another car.

## Checking

`node dev/country-check.mjs --url http://127.0.0.1:PORT` counts people, adverts, furniture and zebras in the running game at places drawn by a fixed seed. Give `--url` twice to compare two versions; `--places` only lists them. `tests/country.test.mjs` holds the rules.
