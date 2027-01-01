# Solids: nobody walks through a thing

What is drawn as solid at body height (0.5–1.5 m over the ground) must stop who walks into it. Drawing and stopping are two lists: a mesh alone
stops nobody.

Traffic steers round or brakes for what stands in the street: [driving.md](driving.md).

## Making it solid

- **A thing of a tile:** `t.solids.push(solid(x,z,w,d,top,a))` (`public/shapes.js`) for walls and buildings, `t.props.push(post(x,z,r,top))` or `slab(x,z,w,d,top,a)`
  (`public/props-rules.js`) for street furniture. `top` is a height in the world, not above the ground. What hangs over people gets `base`.
- **A bridge's railing:** `t.railings.push(railing(x0,z0,x1,z1,w,top,base))` (`public/props-rules.js`), as `rails()` in `public/bridge-strip.js` does where it draws one.
  They are a list of their own because trees, posts, walkers and cars keep away from `t.solids`, whatever its height, and would do so under and beside the bridge.
  Only the player and what the player drives meets them.
- **What holds a bridge up:** `t.railings.push(...pier(x,z,ux,uz,w,d,top,base))`; `box(…,{stops:true})` of `public/bridge-strip.js` draws a pier and lays it, `end()` where a
  filled ramp ends under the deck, and the city model's piers come from `support()` in `public/bridge-support.js`. In the railings' list for the same reason.
- **A thing that comes and goes:** `setExtras(key,[…])` (`public/props-rules.js`), an empty list when it is gone.
- **On a railway platform:** `platformSolids()` in `public/platform-art.js` and `stands()` in `public/rail.js`. Draw and stop from the same list, as `railsOf()` does, so
  the two cannot part.

## What checks it

The tour (`node dev/tour.mjs --quick`, before every merge) looks round the player at each stop with `throughs()` of `public/walk-through.js` and fails with
„läbikõnnitav asi”, what it is, where and how wide. Under a bridge it looks from the ground there as well as from the deck. Floors, things that hang above 0.95 m, people, glass and leaves do not count.

At any place by hand: `node dev/walk-through.mjs --at x,z --url http://127.0.0.1:3000`.

## When it fails

1. Is it solid in the picture? Add its solid next to where it is drawn.
2. Does it give way (cloth, reeds, a rope)? `mesh.userData.soft=true`; of a mesh of many things only some, `userData.softTones=[[r,g,b],…]`, the colours of their corners. The plough's snow banks give way by themselves.
