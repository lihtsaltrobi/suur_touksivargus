// B1504: people one browser draws for itself (the shady types of shady.js) that shots, blows and cars hit like
// the passers-by of the tiles. Each entry: {actor (an Object3D standing on its feet), name, hit(kind, from)};
// kind 'shot', 'blow' or 'car'. weapons-play.js, melee.js and rides.js look here after the tile walkers.
export const locals=new Set()
export const standing=()=>[...locals].filter(o=>o.actor.visible&&!o.down)
