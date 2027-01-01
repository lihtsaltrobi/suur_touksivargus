// B1393: players on bicycles and boards. Rules: cycle-rules.js, bodies: cycle-art.js, riders: cycle-pose.js. The street
// folk who ride come from city.js.
import './cycle-art.js'
import './sidecar-art.js' // B2276
import {AT} from './sidecar-rules.js'
import {cycles,pose,seatedIn} from './cycle-rules.js'
import {roll,settle} from './cycle-pose.js'
import {G,p,w,net,town,onFrame,testApi,playerOf} from './game.js'

const driver=id=>id===net.id?p:playerOf(id) // the actors know one's own player as 'me'

// After sync.js (470) has placed and posed the players.
onFrame(471,()=>{
  if(w.game)return
  for(const [id,o] of G.actors){
    const q=playerOf(id),inside=q?.seat&&o.body&&!o.pose?seatedIn(q,driver):''
    // B1448: the rider of a quad bike, and whoever sits in the box of a cargo bike.
    if(inside==='Cargo')settle(o.body.userData.joints,pose('Box'))
    // B2276: the rider of a sidecar motorcycle sits beside the vehicle's middle, whoever is in the boat low in it.
    if(inside==='Sidecar'&&q.seat.at===1)settle(o.body.userData.joints,pose('Boat'))
    if(q&&o.body&&!o.pose&&q.ride==='Sidecar'){o.body.position.set(AT,0,0);settle(o.body.userData.joints,pose('Sidecar'))}
    if(q&&o.body&&!o.pose&&(q.ride==='Quad'||cycles.includes(q.ride))){o.body.position.set(0,0,0);roll(o.body,o.bike||o,q.ride,Math.abs(q.speed||0),G.elapsed)}
  }
})
testApi({cycles:{get riders(){return [...town.tiles.values()].flatMap(t=>t.walkers).filter(o=>o.mount&&o.actor.visible).map(o=>({type:o.mount.type,x:o.actor.position.x,z:o.actor.position.z,a:o.actor.rotation.y}))}}})
