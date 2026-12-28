// B1138, B1139: the bodies of cars near by lean out of a bend, dip under braking and squat when they speed up,
// the player's own, other players' and the traffic's alike. B1117: the faster you drive, the wider you see.
// Nothing is sent: every screen works it out from how the car moves. Rules: lean-rules.js.
import {T} from './art.js'
import {skiing} from './ski.js'
import {soft,fresh,feel,swing,heave,shape,lift,widen,settled,wrote} from './lean-rules.js'
import {drivenNear} from './lamps.js'
import {G,onFrame,testApi,p,w,camera} from './game.js'

const near=70,states=new Map(),calm=matchMedia('(prefers-reduced-motion:reduce)')
// The parts of a car hang in a group of their own, so its place, name tag and shot box stay as they were.
function body(o){
  const car=o.userData.shell?o:o.children.find(c=>c.userData.shell)
  if(!car)return null
  let lean=car.userData.lean
  if(!lean){lean=car.userData.lean=new T.Group();lean.matrixAutoUpdate=false;lean.add(...car.children);car.add(lean)}
  return lean
}
// After the traffic and the players (470) have moved and before the camera (500).
onFrame(472,dt=>{
  const city=!w.game&&p.room==='city',wide=city&&p.ride&&!calm.matches?widen((p.speed||0)*(skiing(p.ride)?1.7:1)):0 // B1887: a skier feels speed sooner
  G.rush=(G.rush||0)+(wide-(G.rush||0))*(1-Math.exp(-dt*2.2))
  if(G.rush<.01)G.rush=0
  if(!city){states.clear();return}
  for(const v of drivenNear()){
    if(!soft[v.type]||v.pos.distanceTo(camera.position)>near)continue
    const a=v.o.rotation.y;let s=states.get(v.id)
    if(!s||s.o!==v.o){const old=s;s=Object.assign(fresh(v.pos.x,v.pos.z,a),old&&{roll:old.roll,pitch:old.pitch,v:old.v,lat:old.lat,long:old.long,x:old.x,z:old.z,a:old.a,y:old.y,vy:old.vy,h:old.h,dh:old.dh},{o:v.o});states.set(v.id,s)}
    swing(feel(s,v.pos.x,v.pos.z,a,dt),v.type,dt);heave(s,v.pos.y,dt,soft[v.type]);s.frame=G.elapsed // B1141
    if(settled(s))continue // B1982
    const lean=body(v.o)
    if(!lean)continue
    wrote(s)
    const [a1,a2,a3,b1,b2,b3,c1,c2,c3]=shape(s)
    lean.matrix.set(a1,a2,a3,0,b1,b2,b3,lift(s),c1,c2,c3,0,0,0,0,1);lean.matrixWorldNeedsUpdate=true
  }
  for(const [id,s] of states)if(s.frame!==G.elapsed){
    // Out of sight the body goes back to level, so nothing stays frozen aslant.
    const lean=body(s.o);if(lean){lean.matrix.identity();lean.matrixWorldNeedsUpdate=true}
    states.delete(id)
  }
})
testApi({lean:{of:id=>{const s=states.get(id);return s&&{roll:s.roll,pitch:s.pitch,lat:s.lat,long:s.long,h:s.h}},get count(){return states.size},get wide(){return G.rush}}})
