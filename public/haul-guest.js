// B2116: the elephant that travels in the trailer for the zoo (haul-art.js elevant), one of the zoo's own (zoo-art.js), a young one: it looks
// about, and sways with the trailer. Its shapes are fetched when such a trailer is near; until then the straw is there and nobody on it.
import * as zoo from './zoo-art.js'
import {others} from './haul.js'
import {onFrame,G,seldom,distance} from './game.js'

const inside=new Map()
let next=0
onFrame(474.3,()=>{
  if(G.elapsed<next)return inside.size?undefined:seldom
  next=G.elapsed+.5
  for(const [k,g] of inside)if(others.get(k)?.art?.g!==g.of){g.o.removeFromParent();inside.delete(k)}
  for(const [k,q] of others){
    if(q.load!=='elevant'||!q.art||inside.has(k))continue
    if(!zoo.loaded()){zoo.load();continue}
    const o=zoo.creature(q.art.o,'elevant',.72);o.position.set(0,1.46,5.1);inside.set(k,{o,of:q.art.g,since:G.elapsed})
  }
  // One of three ways to stand, changed every few seconds.
  for(const {o} of inside.values()){const i=Math.floor(G.elapsed/3.5)%4;if(distance(o.parent.parent.position)<90)i===3?o.userData.pose('stand',0):o.userData.pose(i===2?'show':'look',i%2)}
  return inside.size?undefined:seldom
})
