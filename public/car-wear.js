// B2188: the car one drives keeps the look it had when it was taken: it goes by its id (car-wear-rules.js). The others hear of it with
// one's place (server/msg/position.mjs), as they are not told the car's id. sync.js puts it on the actor (car-shine.js noteWorn).
import {wornOf} from './car-wear-rules.js'
import {G,p,onFrame} from './game.js'

let id='',type='',color,mine=0
onFrame(210,()=>{
  if(!p.ride){if(p.old)delete p.old;id='';return}
  if(G.rideId!==id||p.ride!==type||p.color!==color){id=G.rideId;type=p.ride;color=p.color;mine=p.cab||p.patrol||p.mupo?0:wornOf(id,type,color)}
  if(mine)p.old=mine;else if(p.old)delete p.old
})
