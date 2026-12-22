// B1421: the body of a measured road deck (server/grades.json kind deck): a concrete slab under the road
// with piers where traffic fits under it, and a solid wall down to the ground on the low ramps (never over a
// road passing under, B1532).
import {group,box} from './art.js'
import {deckSteps} from './piers.js'
import {terrain} from './streets.js'
import {late} from './build-steps.js'

const concrete=0x9c9a92,edge=0x7f7d77,steel=0x6f7378
export function* roadDecks(t,fitted){
  // Drawn by the tile that holds the piece, so the tiles a line reaches draw it once.
  const here=(x,z)=>Math.round(x/300)*300===t.x&&Math.round(z/300)*300===t.z
  for(const g of (t.grades||[]).filter(g=>g.kind==='deck'))for(const p of yield* deckSteps(t,g,(x,z)=>terrain(t,x,z),here)){
    if(late())yield
    const {x,z,a,top,gap,long,slab}=p,ground=top-gap
    // Tilted with the deck, so the pieces of a ramp meet without steps.
    const o=group(t.g,x,0,z,a)
    o.position.y=top;o.rotation.set(-Math.atan(p.tilt),a,0,'YXZ')
    const fill=(y,h)=>y-top+h/2 // a box's middle, from its bottom y and height h, in the tilted piece
    // Too low to pass under and no road below: a ramp on a retaining wall, filled to the ground.
    if(p.wall){box(o,concrete,0,fill(ground-.5,gap+.5),0,g.width-1,gap+.5,long);continue}
    box(o,concrete,0,-slab/2,0,g.width-1,slab,long)
    // B1539: the parapet with a steel rail on posts along its top, as on Tallinn's viaducts.
    if(!fitted?.has(g))for(const side of [-1,1]){
      const u=side*(g.width/2-.6)
      box(o,edge,u,.55,0,.3,1.1,long)
      box(o,steel,u,1.38,0,.07,.07,long+.02)
      for(const e of [-long/4,long/4])box(o,steel,u,1.24,e,.05,.28,.05)
    }
    // A pier every so often under the middle, off the roads below (piers.js).
    if(p.pier)box(o,edge,0,fill(ground-.3,gap-slab+.3),0,2.2,gap-slab+.3,1.4)
  }
}
