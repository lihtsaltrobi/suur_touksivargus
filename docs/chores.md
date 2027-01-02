# Chores: who needs help, and how one sees it

Outside Tallinn each 300 m tile may have up to two small tasks. Nobody has a „!" over the head (B2433, rob: a need must be **seen**, not
labelled): every one of the 18 kinds is a person in a small scene that shows what is missing, and that fills with what the player brings.
The same kit is for anybody else in the game who waits for help.

| File | What is in it |
| --- | --- |
| `public/chores-rules.js` | the kinds, which tile gets which, the places, the run from taking to being paid. Pure |
| `public/chores-folk.js` | who stands there, their gestures and lines. Pure |
| `public/chores-art.js` | the things about them: `sets`, `stocks` (how full it is), `ends`, `spots`, `solids` |
| `public/chores.js` | puts them up and takes them away, E and X, the thing in the hands, the shine, the pay |
| `public/plea-rules.js`, `plea-pose.js` | the kit: gestures as joint angles, when they notice and speak. Pure |
| `public/plea-place.js` | the kit: where a person in need may stand. Pure |
| `public/plea.js` | the kit: the person with the scene, the one mesh that fills, the shine |

## What the player meets

1. **60 m**: a figure that does something: holds the back, looks for something, points, sits with the face in the hands.
2. **25 m**: turns to the player and waves.
3. **8 m**: says one of three lines in a bubble of the page (`chats-bubble.js`), then is quiet a while.
4. **E** (the touch button, A on the controller) at the giver starts; the giver says what to do and points. **X** gives up.
5. What is to be fetched lies there before anybody asks; while the task runs a ring shines under each thing. What one has is in the hands.
6. Whatever is brought is **seen** at the giver's, also when only half of it is there. Then they cheer, put the hand on the heart and bow, and say thanks.
7. Nothing changes before the player's eyes: the scene empties or goes only when it is farther than 90 m or behind the camera.

## The eighteen

| Kind | What one sees | What fills |
| --- | --- | --- |
| hay | a farmer with a fork by a half empty cart | bales on the cart |
| eggs | a hen house, hens, an empty basket on a stump | eggs in the basket |
| wood | an empty roofed rack, a cart on its side with a wheel off | rows of logs |
| apples | an apple tree with a ladder and an empty crate | the crate |
| mushrooms | an empty pan over a fire | mushrooms in the pan |
| backpack | a child on a bench, face in hands, books and papers on the ground | the blue bag beside her |
| goals | a coach with cones and an empty board, a goal and a ball | a stroke on the board for each goal |
| books | a book cupboard with three gaps | the gaps |
| exhibits | three empty plinths behind a red rope | a vase on each |
| posters | a brush, a bucket and a poster on an easel; empty notice boards about | the poster on each board |
| delivery | a cook at a steaming cart | the packet before a guest with a knife and fork |
| suitcase | a tourist on a suitcase with a map | the suitcase on the hostess's trolley |
| canister | a petrol pump with red canisters | the canister by a mower in half cut grass |
| parcel | a postwoman, her trolley with a wheel off | the parcel at the neighbour's door |
| flowers | a barrow of flowers and a bouquet | the vase of an old lady |
| bell | a bell without its rope | the rope; then it rings |
| timetable | an old man on a bench peering at a board far off | (he thanks) |
| crates | a stall with an empty counter | the crates on it |

## Where they stand

`standing()` takes the nearest spot to what the task is about that has room for the whole scene (`r` of the kind): off every street, path,
rail, pond, car park and house, off the pavement of a town's street, 16 m from the edge of a road faster than 70 km/h (5 m in a yard), with a
house near (18 m for the kinds with `yard`), its front to the nearest street and no house between. It comes from the bundled tile, so every
player finds the same place. In the game it also keeps off what the tile has been given by other modules: fences, hedges, glasshouses,
trees, posts (`t.props`). `tests/chores.test.mjs` walks real tiles for all this.

By night a lantern beside them is lit, so that they are found in the dark.

## What it costs

Two to nine draws for a whole scene with its things on the ground: the person is one, what stands there one, what was brought one, the
lantern's light one (by night), each thing to fetch one; while it runs also the shine, what is in the hands and whoever waits at the other end. Scenes are made within 220 m, one at a time in steps; beyond 60 m nothing is done for them in a picture.

## A new kind

1. A row in `kinds` (who, title, mode, n, item, pay, `r`) and in `byPlace` or `byStreet`.
2. Its person in `folk`: three lines, `go`, `thanks`, one or two gestures; `end` for a kind that is carried to somebody.
3. Its drawing in `sets` and `solids`, `stocks` with one more at each count, for a thing to fetch its model in `task-art.js`.
4. `tests/plea.test.mjs` says what was forgotten. Then look at it by day, by night and at 360×689: is it plain without a word?

## For somebody else who waits

`raising({key,x,z,a,who,look,at,does,says,set:[key,draw],solids})` in steps gives `live(dt,{asks,aim})` for each picture, `say`, `thank`,
`fill(key,draw)` and `clear()`. Of floating labels there is a list with a test: [labels.md](labels.md).
