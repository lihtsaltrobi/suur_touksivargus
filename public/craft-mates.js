// B2079: friends in the helicopters and boats (seats.js seats them as in a car): where one gets out, the camera of one who
// rides along, and the bodies of those that stand or lie somewhere, which one on foot cannot walk through (rides.js vehicleSolids).
import {solid,inside} from './shapes.js'
import {layouts,craftOf,exits,vehicleOf} from './seats.js'
import {stepFrom} from './own-place-rules.js'
import {boats,quay,berths} from './boat-rules.js'
import {craftBy} from './autod-rules.js'
import {bodiesOf} from './craft-body-rules.js'
import {mineOf} from './own-craft-state.js'
import {ground as shoreEnv} from './own-craft.js'
import {deckAt} from './boats.js'
import {eyeUnder,tiltUnder} from './boat-bridges.js' // B2383
import {parkedAt} from './heli.js'
import {G,onFrame,p,w,net,town,camera,floor,roof,distance,seldom} from './game.js'

// The ground or the roof under a point, no higher than `from`.
function surface(x,z,from){
  let y=floor(x,z)
  for(const b of G.walls)if(inside(b,x,z,0)&&!(b.base>from+.5)){const top=roof(b,x,z);if(top<=from+.5)y=Math.max(y,top)}
  return y
}
const shut=(x,z,y)=>G.walls.some(b=>!(b.base>y+1.9)&&b.h>y+.4&&inside(b,x,z,.35)&&roof(b,x,z)>y+.4)
// Out of a helicopter: dry ground beside it or a few metres off, else the water under it. Out of a boat: ashore, else over the side.
export function alight(type,v,s){
  const near=exits(v,type,s.at)
  if(craftOf(type)==='boat'){
    const q=stepFrom({type,x:v.x,z:v.z,a:v.a},v.y,shoreEnv());if(q)return {x:q.x,y:q.y,z:q.z}
    const [x,z]=near.find(([x,z])=>!shut(x,z,v.y-.6))||near[0]
    return {x,y:floor(x,z),z}
  }
  for(let r=0;r<=12;r+=3)for(let i=0;i<(r?12:near.length);i++){
    const a=i*Math.PI/6,[x,z]=r?[v.x+Math.cos(a)*(r+2),v.z+Math.sin(a)*(r+2)]:near[i],y=surface(x,z,v.y)
    if(!town.water(x,z)&&!shut(x,z,y))return {x,y:y+.05,z}
  }
  const [x,z]=near[0];return {x,y:floor(x,z),z}
}
// Why one cannot get out: a helicopter in the air.
export const may=(type,v)=>boats[type]?.sub?(G.sub.depthOf(type,v)>.6?'Pinnal saad välja':''):craftOf(type)==='heli'&&v.y-surface(v.x,v.z,v.y)>1.2?'Maandumisel saad välja':''
Object.assign(G,{alight,mayAlight:may})

// The one who rides along looks from behind the craft, as its pilot does.
onFrame(505.5,()=>{
  const type=p.seat?.type,kind=craftOf(type)
  if(!kind||w.game||G.bino)return seldom
  if(boats[type]?.sub)return G.sub.mate(type,p.seat.with) // B2092
  const o=p.seat.with&&G.actors.get(p.seat.with)?.position||p,yaw=p.a+G.vehicleLook,d=kind==='heli'?craftBy[type]?.eye||17:boats[type].length>7?15:11
  const dx=Math.sin(yaw),dz=Math.cos(yaw),x=o.x+dx*d,z=o.z+dz*d
  if(kind==='boat'){const want=3+d*Math.tan(G.pitch),h=eyeUnder(o,dx,dz,d,want);camera.position.set(x,Math.max(floor(x,z,o.y)+1.2,o.y+h),z);camera.rotation.set(h<want?tiltUnder(h,want,d):-G.pitch,yaw,0,'YXZ');return}
  camera.position.set(x,Math.max(floor(x,z)+1.2,o.y+3+d*Math.tan(G.pitch)),z);camera.rotation.set(-G.pitch,yaw,0,'YXZ')
})

// ---- What one on foot bumps into, and the decks he may stand on.
const add=(out,type,x,y,z,a,ref)=>{
  for(const [i,b] of bodiesOf(type).entries()){
    const c=Math.cos(a),s=Math.sin(a)
    out.push({...solid(x+b.x*c+b.z*s,z-b.x*s+b.z*c,b.w,b.d,y+b.top,a),base:y+b.base,stand:!!b.stand,ref,slot:i})
  }
}
const far=o=>Math.abs(o.x-p.x)>18||Math.abs(o.z-p.z)>18
function solids(){
  const out=[]
  if(w.game||p.room!=='city')return out
  for(const {x,y,z,a,type,ref} of parkedAt(far))add(out,type,x,y,z,a,ref)
  for(const v of mineOf(net.state,'boat'))if(!far(v)&&!(v.wear>=3)&&!(v.owner!=null&&(v.owner===net.id||net.players.some(q=>q.id===v.owner))))add(out,v.type,v.x,deckAt(v.x,v.z),v.z,v.a,'craft:'+v.id)
  for(const [i,m] of quay.moored.entries())if(!far(m)&&G.boat?.from!==m)add(out,m.type,m.x,deckAt(m.x,m.z),m.z,m.a,'moored:'+i)
  for(const [i,r] of berths.entries())if(!far(r.boat))add(out,r.type,r.boat.x,deckAt(r.boat.x,r.boat.z),r.boat.z,r.boat.a,'berth:'+i)
  for(const q of w.others){
    const type=!q.ride&&vehicleOf(q);if(!type||!layouts[type].craft)continue
    const o=G.actors.get(q.id);if(o&&!far(o.position))add(out,type,o.position.x,o.position.y,o.position.z,o.rotation.y,'player:'+q.id)
  }
  return out
}
G.craftSolids=solids
