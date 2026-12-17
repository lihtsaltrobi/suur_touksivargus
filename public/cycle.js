// B1393: players on bicycles and boards. Rules: cycle-rules.js, bodies: cycle-art.js, riders: cycle-pose.js. The street
// folk who ride come from city.js.
import './cycle-art.js'
import {cycles} from './cycle-rules.js'
import {roll} from './cycle-pose.js'
import {G,p,w,town,onFrame,testApi} from './game.js'

// After sync.js (470) has placed and posed the players.
onFrame(471,()=>{
  if(w.game)return
  for(const [id,o] of G.actors){
    const q=id==='me'?p:w.others.find(q=>q.id===id)
    if(q&&o.body&&!o.pose&&cycles.includes(q.ride)){o.body.position.set(0,0,0);roll(o.body,o.bike||o,q.ride,Math.abs(q.speed||0),G.elapsed)}
  }
})
testApi({cycles:{get riders(){return [...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>o.mount&&o.actor.visible).map(o=>({type:o.mount.type,x:o.actor.position.x,z:o.actor.position.z,a:o.actor.rotation.y}))}}})
