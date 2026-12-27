// B1504: people one browser draws for itself (the shady types of shady.js) that shots, blows and cars hit like
// the passers-by of the tiles. Each entry: {actor (an Object3D standing on its feet), name, hit(kind, from)};
// kind 'shot', 'blow', 'car' or 'blast' (B1583: a grenade, from its burst point). weapons-play.js, melee.js and rides.js look here after the tile walkers.
// B1920: a module does not add its people here itself any more but calls folk(actor,{name}) (folk.js), which does.
export const locals=new Set()
// Who can be hit now. B1982: near x, z only, for one who asks in every frame: whoever is known to be over r metres away (folk.js
// away) is not asked whether they are shown, which goes up through all they hang in. Others further off may still be in it.
// Whoever is over WIDE metres away is asked again a fifth of a second later only, or once x, z are STEP metres further: there
// are some two hundred of them in the centre and as a rule none is near.
const WIDE=40,STEP=8,KEEP=200
let close=[],count=-1,sx=NaN,sz=NaN,looked=-1e9
export function standing(x,z,r){
  const out=[]
  let from=locals
  if(r&&r<=WIDE-2*STEP){
    const now=performance.now()
    if(count!==locals.size||now-looked>=KEEP||!(Math.abs(x-sx)<STEP&&Math.abs(z-sz)<STEP)){
      count=locals.size;looked=now;sx=x;sz=z;close.length=0
      for(const o of locals)if(!o.away?.(x,z,WIDE))close.push(o)
    }
    from=close
  }
  for(const o of from)if(!o.down&&!(r&&o.away?.(x,z,r))&&(from===locals||locals.has(o))&&o.actor.visible)out.push(o)
  return out
}
// B1920: children are never hit: the schoolchildren among the passers-by (daypart.js role 'kid') are left out wherever
// a shot, a blow, a car or a blast looks for people.
export const grown=o=>o.shown!=='kid'
