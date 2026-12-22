// B1830: which way a figure faces, in one place. EVERY person and animal in the game (person(), pedestrian(), figure()
// and animal() of art.js) is modelled looking along its own -z: the nose, the toes and the pupils are at negative z.
// People remade in Blender (B1823) must come out the same way: facing -z in the game. So at rotation.y=0 a figure looks
// along world -z, and at rotation.y=a along (-sin a, -cos a). To look or walk along (dx,dz) it takes atan2(-dx,-dz); plain
// atan2(dx,dz) turns its BACK that way, the mistake behind everybody who ran backwards. So don't write the atan2 by hand:
//   walking:     g.rotation.y=headingOf(q.x-g.position.x,q.z-g.position.z) // before the position is set to q
//   looking at:  faceToward(g,p.x,p.z)
// Example: a figure at (0,0) that walks east (+x) has headingOf(1,0) = -π/2.
// The joints follow the same front: arms[i].rotation.x and legs[i].rotation.x > 0 lift the limb FORWARD, forearms bend
// up with x > 0, knees (shins) with x < 0, and the body leans forward with body.rotation.x < 0.
// Not for things with another front: the hens, sheep, cows and boars of Lapitalu look along +z, a sign reads from +z.
// tests/facing.test.mjs fails on a hand-written atan2 in a file that moves people; dev/facing.mjs watches them walk.

// The rotation.y of a figure that looks or moves along (dx,dz). (0-dx, not -dx: no way at all gives 0, not -π.)
export const headingOf=(dx,dz)=>Math.atan2(0-dx,0-dz)
// The rotation.y of a figure at `from` that looks at `to`, both {x,z}.
export const headingTo=(from,to)=>headingOf(to.x-from.x,to.z-from.z)
// Turns an actor to look at (x,z), in the frame its position is in (the world, or its parent group). Returns the actor.
export function faceToward(actor,x,z){actor.rotation.y=headingOf(x-actor.position.x,z-actor.position.z);return actor}
