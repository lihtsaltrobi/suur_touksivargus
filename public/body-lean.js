// B1095: after sync.js has placed the figures, each player on foot leans into the turn (body-lean-rules.js), from
// how its heading and place changed since the last frame, together with the torso's own sway at most ~9 degrees. Not in a vehicle, a seat, the water, a climb or a fall.
import {lean,ease,wrap} from './body-lean-rules.js'
import {G,onFrame,p,w,net,testApi} from './game.js'

const last=new WeakMap()
const upright=q=>!q||q.ride||q.seat||q.swimming||q.climb||q.hang||q.dead>0||q.fall&&net.now()-q.fall<1650||q.bench||q.stand
onFrame(472,dt=>{
  if(!(dt>0))return
  const others=new Map(w.others.map(q=>[q.id,q]))
  for(const [id,o] of G.actors){
    const q=id==='me'?p:others.get(id),s=last.get(o)
    // B1142: a vehicle's roll is its ground's (sync.js), so only a figure's lean is undone here.
    if(upright(q)){if(s){s.lean=0;s.a=o.rotation.y;s.x=o.position.x;s.z=o.position.z}if(o.rotation.z&&!q?.ride)o.rotation.z=0;continue}
    if(!s){last.set(o,{a:o.rotation.y,x:o.position.x,z:o.position.z,lean:0});continue}
    const turn=wrap(o.rotation.y-s.a)/dt,speed=Math.hypot(o.position.x-s.x,o.position.z-s.z)/dt
    // B1288's sway (sync.js) already bends the torso into the turn: the whole figure leans only by what that leaves.
    const want=lean(turn,speed),rest=Math.sign(want)*Math.min(Math.abs(want),Math.max(0,Math.abs(want)-Math.sign(want)*(o.sway?.roll||0)))
    s.lean=ease(s.lean,rest,dt);o.rotation.z=Math.abs(s.lean)<.002?0:s.lean
    s.a=o.rotation.y;s.x=o.position.x;s.z=o.position.z
  }
})
testApi({bodyLean:()=>+(G.actors.get('me')?.rotation.z||0).toFixed(3),torsoRoll:()=>+(G.actors.get('me')?.sway?.roll||0).toFixed(3)})
