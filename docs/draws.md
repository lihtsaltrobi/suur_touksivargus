# Draws: what a new thing may cost

Every mesh that is drawn by itself costs the processor time in every picture, and once more in every shadow map. A trolley of crates was
fifteen draws; five of them at the harbour were as many as the rest of the city. So all things follow one rule.

**A thing that moves costs at most 16 draws of its own** (`LIMIT` in `public/draw-cost.js`). The tour (`node dev/tour.mjs --quick`, before every merge) counts at each stop and
fails with „liiga palju joonistusi”, the thing's name and the branch where most of them are.

## What costs nothing

- **Loose simple pieces.** `box`, `orb`, `cyl` and `spire` of `public/prims-art.js` in a plain colour. With WebGPU `public/loose-pieces.js` gathers all of them that are in the
  picture into one draw for each shape, also in the shadow maps. They may move, change colour, be hidden or taken away at any time; nothing has to be marked.
- **Still things of a tile.** `batch()` gathers them when the tile is built.

## What costs a draw each

- A mesh with a geometry or a material of its own (`new T.Mesh`, `piece()`, `lit()`, signs, glass, `material.clone()`).
- With WebGL also the loose pieces: `gathered.js` handles them there one by one. Whoever makes something of many pieces that keeps its shape still calls `bake(o,key)`: one draw, on phones too.

## When the tour says too many

1. Does it keep its shape? `bake(o,key)` with the same key for all alike.
2. Many alike (wheels, bottles, birds)? One `InstancedMesh`.
3. Own geometry only for a box, a ball, a post or a cone? Use the shared ones.
4. Raise the limit only for something the player sees once and alone, and say why in the commit.

By hand: in a `?test` page `(await import('./draw-cost.js')).costs((await import('./game.js')).scene,test.w.p)` lists the things round the player, the dearest first.
