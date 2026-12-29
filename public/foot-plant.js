// B1098 (M013): every figure on foot near the camera stands with each foot on its own ground (foot-plant-rules.js):
// the players after sync.js has posed them, the walkers of the street after road-art.js has. Nothing is sent: every
// screen works it out from the ground.
import {G,onFrame,p,w,net,town,camera,floor,testApi,playerOf} from './game.js'
import {close as nearby} from './near-ones.js' // B1982
import {footAt,plant,upright,stepAt,easing} from './foot-plant-rules.js'
import {fallen} from './bodies.js'
import {treadAt} from './linnahall-rules.js'
import {treadAt as stepBelow} from './vabaduse-rules.js' // B2067
import {treadAt as viruStep} from './viru-gate-rules.js' // B2142

const near=40
let mine=null,off=false
const eased=new WeakMap() // B2078: each figure's drop and when it was set; after a gap it starts anew
// Bends the legs of a posed figure at x,z (yaw a) for its ground; returns the drop to let it down by, or 0.
// matched (B1090): a run bends the knee further than any other standing pose.
function stand(o,j,x,y,z,a,matched){
  if(!j?.legs||!matched&&!upright(j.legs,j.shins))return null
  const c=Math.cos(a),s=Math.sin(a),g=floor(x,z,y+.6)
  // B1101: on a stair the foot stands on its tread, not on the walk line over the treads' edges.
  const under=(u,v)=>stepAt(town.current(u,v)?.grades,u,v,g)??floor(u,v,y+.6)
  const tread=(u,v)=>treadAt(u,v,g,!!town.current(u,v)?.grid)??stepBelow(u,v,g)??viruStep(u,v,g)??under(u,v) // B2001
  const rise=j.legs.map((l,i)=>{const f=footAt(i?1:-1,l.rotation.x,j.shins[i].rotation.x,l.rotation.z);return tread(x+f.x*c+f.z*s,z-f.x*s+f.z*c)-g})
  if(!rise.every(Number.isFinite))return null
  const now=performance.now(),e=eased.get(o),on=e&&now-e.at<300,put=plant(rise,on?e.drop:0,on?easing(now-e.at):1)
  if(e){e.drop=put?.drop||0;e.at=now}else eased.set(o,{drop:put?.drop||0,at:now})
  if(!put)return null
  put.bend.forEach((t,i)=>{if(t){j.legs[i].rotation.x+=t;j.shins[i].rotation.x-=2*t}})
  return {...put,rise,ground:g}
}
const airborne=q=>q===p?G.air>0||G.grounded===false:!!q.jump&&!q.landed
const busy=q=>!q||q.ride||q.seat||q.bench||q.stand||q.swimming||q.climb||q.hang||q.mantle||q.dead>0||fallen(q,net.now())
// After the figures are posed and lean (470-473), before the camera (500).
onFrame(474,()=>{
  mine=null
  if(off||w.game||p.room!=='city')return
  for(const [id,o] of G.actors){
    const q=playerOf(id)
    if(!o.body||busy(q)||airborne(q)||o.body.position.y!==0)continue
    if(o.position.distanceTo(camera.position)>near)continue
    const r=stand(o,o.body.userData.joints,o.position.x,o.position.y,o.position.z,o.rotation.y+(o.match?.on?o.body.rotation.y:0),o.match?.on)
    if(r){o.body.position.y=-r.drop;if(id==='me')mine=r}
  }
  for(const rec of nearby().walkers){
    const o=rec.actor
    if(!o?.visible||rec.mount||o.position.distanceTo(camera.position)>near)continue
    const r=stand(o,o.userData.joints,o.position.x,o.position.y,o.position.z,o.rotation.y)
    if(r)o.position.y=r.ground+.08-r.drop // set, not added: road-art.js puts it at the ground +0.08
  }
})
testApi({footPlant:{get mine(){return mine},set off(v){off=!!v}}})
