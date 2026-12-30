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

## Checking

`node dev/country-check.mjs --url http://127.0.0.1:PORT` counts people, adverts, furniture and zebras in the running game at places drawn by a fixed seed. Give `--url` twice to compare two versions; `--places` only lists them. `tests/country.test.mjs` holds the rules.
