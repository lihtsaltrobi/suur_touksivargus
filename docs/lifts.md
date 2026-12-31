# A lift for another house

Toompuiestee 35 has the first shared lift (B1968). What is general is apart from what belongs to that house:

| File | What it has | General |
| --- | --- | --- |
| `public/lift-rules.js` | `lifts` (each lift's floors), the leg and `pose()`, the calls, `liftKeeper()` | yes |
| `public/lift.js` | `lift(id)`: `pose()`, `state`, `call(n)`, `open()`, `lit(n)`, `tick(inside)`; `ding()`, `ride()` | yes |
| `server/lift.mjs` | `places`: whether a player is in the car or by its doors | one function a lift |
| `server/msg/house-lift.mjs` | the message `{houseLift:{id,call}}` or `{id,open:true}` and its tick | yes |
| `public/lift-panel.js`, `lift-play.js` | which button is looked at, how far the camera may stand; a finger on a button | yes |
| `public/lift-art.js` | the panel, buttons, lamps, leaves and the floor's number | yes |
| `public/office-core-rules.js` | where the car, the doors, the walls, the stairs and the panel's buttons are | the house's |
| `public/office-core-art.js`, `office-core.js` | drawing; the player's floor and walls, prompts, sounds | the house's |

## Steps

1. Add the lift to `lifts` with its floors: `{id,y,key}`; `y` only sets how long a ride takes, `key` is the number key.
2. Add its function to `places` in `server/lift.mjs`: `'in'`, `'by'` or `''` from the player's room and place.
3. On the page, each frame: `q=lift.pose()`, `y=heightOf(lift.state,q,heights)`. The car is drawn at `y`; the doors at floor `n` are open by `q.open` when `q.at===n`.
4. Whoever stands in the car has the floor `y`. While `q.moving`, set `p.y` after the walking (`onFrame` 221.4 in `office-core.js`) and the other players' figures after `sync.js` (478.6). Doors less than half open are a wall, and somebody between them is put to the nearer side.
5. Somebody in the shaft without a car there (a saved place, a restarted server) is put before the doors of the nearest floor.
6. In a house of the city the walls and the floor come through `G.indoor`; a separate room has its own `floor()` and `solids`.

## Two places in one room

The lift to the casino's VIP floor (B2234, `kasiino-vip`, `public/plugins/kasiino/vip-lift.js`, docs/casino.md) joins two halls that do not lie over each other. Its car is shut, so nobody sees the way: halfway each page carries its own player over by a fixed step and places the others in the car the same way (frame 478.8). `liftDesk(may)` in `server/lift.mjs` lets a lift be used only by some.

## Shopping centres

Every centre of `public/malls.js` has a shared lift (B1969), under its room's id (`keskus-viru`) and with a floor for each of its levels. Another centre needs only its data file in that list: the floors in `lift-rules.js`, `places` in `server/lift.mjs`, the panel and the doors all come from `m.levels` and `m.lift`. The casino's lift (B2084, `house` in `public/plugins/kasiino/plan.js`) is one more of the same kind, with its own metal and words (`look`, `full`, `notice`, `small`). (Viru keskus is the only centre so far, and `mall.js` itself still opens the first of the list only. Kristiine keskus is one floor.)

- `public/mall-lift-rules.js`: the opening, the panel (a row a level), which floor E means when no button is looked at (the level with most street doors; from there one up), the keys (− is the floor below the street).
- `public/mall-lift.js`: `mallLift(m,root)`, made and dropped by `mall.js` with the room: the floor and solids in the car, prompts, keys, touch, sounds, the others' figures (frame 478.7). `public/mall-lift-art.js` draws it.
- The levels' own solids have the panes beside the opening; the shut doors are one solid more (`solids(level)`).

A lift goes on after its caller has left the car, the centre or the game: where it is comes from the server's leg and the clock, not from a player.

`dev/mall-lift-check.mjs` rides it with real keys (`--part two`, `phone`, `cost`), `dev/house-lift-check.mjs` the one at Toompuiestee 35.
