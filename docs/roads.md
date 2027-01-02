# How the roads bend (B2425)

OpenStreetMap draws a highway's bend as straight pieces of 20 to 100 m with a corner of 3 to 12 degrees at each node; a real one turns evenly. Every car road of 5 m or more is therefore drawn as the smooth curve through its map nodes. One rule, without a list of places, in one pure file: `curve()` in `public/curve-rules.js`.

## The rule

1. **One direction at each node.** The turn of a node is shared between the pieces before and after it so that the whole line bends the least. Between two nodes runs an even arc; where only one end has to turn, it does so near that end. A long straight stays one.
2. **Shared nodes stay.** Where another way (a street, a path, the next piece of the same road) has the node too, it does not move: junctions, tiles and ways meet where they did. Any other node may give way by half a metre, for the archives are no truer than that.
3. **Short pieces.** No two pieces turn more than 2 degrees; in bends tighter than about 75 m more, as long as a piece leaves the curve by no more than 1 cm.
4. **Real corners stay.** A turn over 35 degrees is a corner, unless the road turns on alike on both sides of it, as in a roundabout. `rounded()` in `public/smooth-rules.js` still takes the edge off those.
5. **Over a way's end** the road goes on into the way that runs on most nearly straight (`pairs()` in `server/curves.mjs`, as `bends()` in `public/road-bends.js` pairs them). Where a road forks neither branch does, unless one runs straight on or is the same road by name and width; a slip road leaves as it is mapped.
6. **Bridges, passages and tunnels** stay as mapped, for decks and portals stand there; the road beside them bends up to them. So does the middle of Tallinn (1.1 km), which is measured place by place.
7. Where the curve's edge would run into a house, or ground shaped for a stair, that the map's line passes, the road keeps closer to the map's line (`give`).

## Who uses it

`server/curves.mjs` bends on the server, when a tile is asked for; no file holds curves. What a way does depends on the map round it alone, not on the tile that asks, so two tiles send the same numbers.

| what | how |
| --- | --- |
| a tile's streets (`laidWays()` in `server/geo.mjs`), those past it (`reach`, `beyond`) | bent after the map's own tables (one way, lanes, widths) have found them where they are mapped |
| the height lines of `highways.json.gz`, `road-smooth.json.gz`, `grades.json` | `bend()`: each point goes with the place of the road it lies on and keeps its height |
| default decks, ramps and cuts, platforms, bridge levels | made from `roadWays()`, the bent ways |
| the ways for a trip (`/roads`, `/walks`) | bent, thinned to 15 cm |
| the far country (`public/far-make-rules.js`) | bends the lines of `far.bin` itself, to 30 cm |

Anything new that needs a street as it is drawn asks `roadWays(i,j)`; `archiveWays(i,j)` is the map's own line, for tools and for looking things up by their nodes.

On the page nothing knows of curves but the pavement: at a turn of up to 12 degrees the pieces are cut to one another (`mitres()` in `public/road-bends.js`), so asphalt, lines, kerbs and shoulders run on without a joint, and the dashes are counted along the whole stretch (`dashes()` in `public/street-job-rules.js`).

A bend is now many pieces of 3 to 10 m, so nothing may count along a street by its straight pieces alone. `bendsOn(line,k)` tells whether the line only bends on at a node; the cars' starts, the places beside the street and the boards go by it.

## One road laid once (B2448)

The archives cut the same road differently: `cities.bin` and `belt.bin` keep a way whole, `rural.bin` in pieces of 100 m, and the country's map (`country.json.gz`) has the highways in lines of its own. Where two of them met, a tile got the road twice, up to some metres apart. The asphalt then grew and shrank by metres, and the page took the two for a fork and left out the middle line. `server/spare-road.mjs` leaves out what another road already lies along: `rest()` in `server/far-streets.mjs` for the streets of the tiles around, `uncovered()` in `server/geo.mjs` for the country's map.

A drive or a track (under 5 m) that runs along under a highway's edge no longer ends the highway's middle line (`streets.js`).

`node dev/road-lines.mjs --tiles 200` lays tiles as the page does and walks along their highways: 40 km had 86 steps of the asphalt's width and 12 gaps of the middle line, and now has none. `node dev/road-census.mjs` counts over all of Estonia's ways where the width, the middle line or the surface changes.

Not bent: the coaches' and buses' own lines (`coach.json`, `transit.json.gz`, to the metre), the big map, the middle level's files of Tallinn (made anew they will be), national roads past the archives only by their own nodes.

`node --test tests/curve-rules.test.mjs tests/road-curves.test.mjs`: the rule, and the tiles of fifteen places all over Estonia.
