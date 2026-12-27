// B1181 (M113): what this player did to passers-by (grudge-rules.js): melee.js and rides.js tell of a hit, startle.js of a
// fright by one's own shot. Near one who remembers it, the walker runs a few steps off (startle.js run, road-art.js)
// and says so in a bubble.
import {remember as keep,recall,shies,line,near} from './grudge-rules.js'
import {bubble} from './valka.js'
import {G,onFrame,p,town,w,testApi,seldom} from './game.js'

const book=new Map()
export const remember=(id,what)=>{shying();return keep(book,id,what,G.elapsed)}
// B1185: whether walker id holds something against this player now (eyes.js looks away then).
export const grudgeOf=id=>book.has(id)?recall(book,id,G.elapsed):null
let next=0
const shying=onFrame(474,()=>{
  if(!book.size)return seldom
  if(G.elapsed<next||w.game)return
  next=G.elapsed+.25
  for(const t of town.tiles.values())for(const o of t.walkers){
    const e=book.has(o.id)&&recall(book,o.id,G.elapsed)
    if(!e||!o.actor.visible||o.talking||G.reactions.has(o.id)||o.fright?.held)continue // B1179: one held up has its hands full
    const v=o.actor.position,d=Math.hypot(v.x-p.x,v.z-p.z)
    if(!shies(e,d,G.elapsed))continue
    e.armed=false;e.met=G.elapsed
    if(!o.fright)o.fright={x:p.x,z:p.z} // a short run away from the player
    bubble(o.actor,line(e.what,o.id,G.elapsed))
  }
})
testApi({grudge:{remember,book,near}})
