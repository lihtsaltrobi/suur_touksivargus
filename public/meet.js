// B2331: a parked car that is shoved, one that turns over and a bin that comes flying meet the player on foot as a driven car does: a nudge, a
// push, or down (movement.js receiveContact). Who drives at the player is told by the driver's own page, and the traffic that drives is
// movement.js contacts(): neither is asked here. The page of the one who is hit says so, as with the traffic.
import {G,w,p,net,down,onFrame,testApi} from './game.js'
import {bodies,nudge} from './things.js'
import {things} from './thing-rules.js'
import {masses} from './mass-rules.js'
import {solid} from './shapes.js'
import {blow,slides} from './meet-rules.js'
import {receiveContact} from './movement.js'

const were=new Map(),last={n:0,kind:'',strength:0}
let turn=0
// How fast what `ref` names goes, from where it was in the frame before; null the first time, or when it was put elsewhere.
const v=[0,0]
function speedOf(ref,x,z,dt){
  let o=were.get(ref);const known=o&&o.turn===turn-1
  if(!o)were.set(ref,o={x,z,turn:0})
  v[0]=(x-o.x)/dt;v[1]=(z-o.z)/dt;o.x=x;o.z=z;o.turn=turn
  return known&&Math.hypot(v[0],v[1])<45
}
const hit=(o,kind)=>{last.n++;last.kind=kind;last.strength=o.strength;receiveContact({id:net.id,at:net.now(),x:p.x,z:p.z,...o})}
onFrame(206.5,dt=>{
  if(!(dt>0))return
  turn++
  const on=!w.game&&p.room==='city'&&!p.ride&&!p.seat&&!p.swimming&&!G.passenger&&!G.boat&&!G.heli&&!G.filming&&!down()
  if(!on){if(were.size)were.clear();return}
  let worst=null,what=''
  for(const b of G.footCars||[]){
    if(b.slot||Math.abs(b.x-p.x)>9||Math.abs(b.z-p.z)>9||typeof b.ref==='string'&&!b.ref.startsWith('ride:'))continue
    if(!speedOf(b.ref,b.x,b.z,dt)||Math.hypot(v[0],v[1])<.8||G.push||!b.type)continue
    if(typeof b.ref==='string'?G.rolled.has(b.ref.slice(5)):!b.lies&&!slides(b.a,v[0],v[1]))continue
    const o=blow(b,v[0],v[1],masses[b.type]?.kg||1200,p.x,p.z,p.y);if(o&&!(worst?.strength>=o.strength)){worst=o;what=b.type}
  }
  for(const b of bodies){
    const at=b.g.position;if(b.rest||b.held||Math.abs(at.x-p.x)>6||Math.abs(at.z-p.z)>6)continue
    if(!speedOf(b,at.x,at.z,dt)||G.push)continue
    const kg=things[b.q.kind].kg/b.count,r=Math.min(...b.form.half)*2,o=blow({...solid(at.x,at.z,r,r,at.y+b.form.half[1]),base:at.y-b.form.half[1]},v[0],v[1],kg,p.x,p.z,p.y)
    if(!o)continue
    if(!(worst?.strength>=o.strength)){worst=o;what=b.q.kind}
    nudge(b,Math.atan2(v[0],v[1]),Math.hypot(v[0],v[1])*.25,.1) // it bounces back off him
  }
  if(worst)hit(worst,what)
  if(turn%600===0)for(const [k,o] of were)if(o.turn<turn-1)were.delete(k)
})
testApi({meet:{last}})
