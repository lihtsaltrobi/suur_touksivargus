# A lift for another house

Toompuiestee 35 has the first shared lift (B1968). What is general is apart from what belongs to that house:

| File | What it has | General |
| --- | --- | --- |
| `public/lift-rules.js` | `lifts` (each lift's floors), the leg and `pose()`, the calls, `liftKeeper()` | yes |
| `public/lift.js` | `lift(id)`: `pose()`, `state`, `call(n)`, `open()`, `lit(n)`, `tick(inside)`; `ding()`, `ride()` | yes |
| `server/lift.mjs` | `places`: whether a player is in the car or by its doors | one function a lift |
| `server/msg/house-lift.mjs` | the message `{houseLift:{id,call}}` or `{id,open:true}` and its tick | yes |
| `public/office-core-rules.js` | where the car, the doors, the walls, the stairs and the panel's buttons are | the house's |
| `public/office-core-art.js`, `office-core.js` | drawing; the player's floor and walls, prompts, sounds | the house's |

## Steps

1. Add the lift to `lifts` with its floors: `{id,y,key}`; `y` only sets how long a ride takes, `key` is the number key.
2. Add its function to `places` in `server/lift.mjs`: `'in'`, `'by'` or `''` from the player's room and place.
3. On the page, each frame: `q=lift.pose()`, `y=heightOf(lift.state,q,heights)`. The car is drawn at `y`; the doors at floor `n` are open by `q.open` when `q.at===n`.
4. Whoever stands in the car has the floor `y`. While `q.moving`, set `p.y` after the walking (`onFrame` 221.4 in `office-core.js`) and the other players' figures after `sync.js` (478.6). Doors less than half open are a wall, and somebody between them is put to the nearer side.
5. Somebody in the shaft without a car there (a saved place, a restarted server) is put before the doors of the nearest floor.
6. In a house of the city the walls and the floor come through `G.indoor`; a separate room has its own `floor()` and `solids`.

## Viru keskus

`public/mall.js` still has its own lift: each player has a car alone, it has no doors, and the floor is chosen in a window. It was left as it is in B1968, because the car is an open glass shaft without doors and `mall.js` moves the player, the floor and the drawn storeys by it. To change it over:

- a `viru` entry in `lifts` with floors −1 to 3, and `places.viru` for the room `viru` and `mall-rules.js` `inLift`;
- in `mall.js` the own `world.lift` {y, to} becomes `lift('viru')`: `walls()`, `floor`, `show()` (which storeys are drawn) and `view()` read it;
- `cabin()` in `mall-art.js` gets sliding doors on its open side at every floor, a call button and a panel (now it stands on the player's own floor, whoever else is where);
- the players of the other floors are drawn at their own height already.
