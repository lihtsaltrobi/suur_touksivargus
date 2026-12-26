// B1504: people one browser draws for itself (the shady types of shady.js) that shots, blows and cars hit like
// the passers-by of the tiles. Each entry: {actor (an Object3D standing on its feet), name, hit(kind, from)};
// kind 'shot', 'blow', 'car' or 'blast' (B1583: a grenade, from its burst point). weapons-play.js, melee.js and rides.js look here after the tile walkers.
// B1920: a module does not add its people here itself any more but calls folk(actor,{name}) (folk.js), which does.
export const locals=new Set()
// Who can be hit now. B1982: near x, z only, for one who asks in every frame: whoever is known to be over r metres away (folk.js
// away) is not asked whether they are shown, which goes up through all they hang in. Others further off may still be in it.
export function standing(x,z,r){
  const out=[]
  for(const o of locals)if(!o.down&&!(r&&o.away?.(x,z,r))&&o.actor.visible)out.push(o)
  return out
}
// B1920: children are never hit: the schoolchildren among the passers-by (daypart.js role 'kid') are left out wherever
// a shot, a blow, a car or a blast looks for people.
export const grown=o=>o.shown!=='kid'
