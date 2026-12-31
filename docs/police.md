# The police (B2122, B2123)

The police know only what somebody saw, and search a ring that lives. Rules are pure files; the page does the looking, the server keeps the level and the knowledge.

## What they know: `public/known-rules.js`

| Trait | Seen by an eye | Helps against it |
|---|---|---|
| face | near, from the front, no mask (dark glasses: nearer still) | a mask, put on before the deed |
| clothes | from afar, all round | other clothes |
| plate | near, from behind or in front | another car |
| car (make, colour) | from afar | other colour or car |
| weapon | while it is out | put it away |
| company | mates close by | part ways |

- Whoever saw it is named: patrol, witness, camera (robbery, burglary, shoplifting), victim. A witness tells only what they saw at the deed, when the call is through.
- `share` is how much of the known still fits. An eye knows one again by it, by the face from near by, and more easily when one runs. Who knows nothing takes anybody there for the one.
- `haste`: the less fits, the faster the search runs down. Changing all of it ends it.
- Server: `server/wanted.mjs` `saw()`; the page says who saw which trait, never what the trait is. Kept ten minutes, over a reload too; an arrest wipes it. The page gets `{teada}`.
- Screen: signs under the stars (`known-signs.js`), the phone's page Otsitav (`known.js`), where the mask from Alma äri goes on and off.

## The search: `public/police-sight-rules.js`

- States: `coming`, `seen`, `search`, `hidden`, `lost`. In sight nothing runs down. Within the ring time alone does not clear one who still looks the same (after `CALLOFF` seconds they give up).
- The ring (`area`) starts at the last sighting, goes on the way one went and grows, faster for a car. A new sighting, call or crime begins it anew.
- Hiding (`hideouts-rules.js`): a room, a bus, a roof, trees, a crowd, under water; only if nobody saw one go in, and then one is found from near by only.
- The place of the deed stays hot for `HOT` seconds (`police-play.js`): who comes back looking the same is known again.
- Officers go to the player in sight, else into the ring; left far behind, they go back to their car.

## What comes: `public/chase.js`

One star a patrol … three stars closed streets (`police-blocks.js`), four spikes, five a helicopter (`police-heli.js`), six all there is. Others see the officers, cars, spikes and helicopter; one's brigade or gang sees the ring on the map too (`chase-share.js`, `{tee}`).

## Checks

`tests/known.test.mjs`, `tests/police-sight.test.mjs`, `tests/wanted.test.mjs`; in the browser `node dev/escape-check.mjs --url http://127.0.0.1:PORT` plays five ways of escape and that standing still is none.
