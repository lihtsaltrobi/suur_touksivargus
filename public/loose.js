// B1289 (M233): coat tails, skirts and dresses lag, swing on and settle, and stir in the wind (loose-rules.js; person-art.js
// drape() hangs them by it). B1290 (M234): so do a ponytail, long hair, braids, earrings and the bag (loose-art.js).
// Only on the ten figures nearest to the camera, worked out on each screen from how they move there; anybody else's
// cloth follows the legs alone, as it did. Not for those who asked for less motion.
import {kinds,most,near,portion,motion,follow,swing,draught,rest} from './loose-rules.js'
import {loosely} from './person-art.js'
import {air,blow} from './wind-rules.js'
import {G,onFrame,testApi,camera,scene,p} from './game.js'

const calm=matchMedia('(prefers-reduced-motion:reduce)'),chosen=[],found=[],wind=[0,0]
let next=0
const shown=o=>{if(!o.children.length)return false;while(o.parent){if(!o.visible)return false;o=o.parent}return o===scene}
function drop(o){const l=o.userData.loose;l.on=false;l.move=l.turns=null;l.strands.show(false);for(const k in kinds)if(l[k])rest(l[k])}
// Four times a second, once a second for one who rides (B1982): who is near enough. One that is no longer hangs straight at once, far off.
// B1982: a part of them each frame (portion), a dozen frames for all: hundreds of figures in one frame made that one longer.
let going=null
function choose(){
  if(!going){going=loosely.values();found.length=0}
  for(let n=portion(loosely.size);n>0;n--){
    const {value:ref,done}=going.next()
    if(done){going=null;next=G.elapsed+(p.ride?1:.25);settle();return}
    const o=ref.deref()
    if(!o){loosely.delete(ref);continue}
    const e=o.matrixWorld.elements,d=Math.hypot(e[12]-camera.position.x,e[13]-camera.position.y,e[14]-camera.position.z)
    o.userData.loose.d=d
    if(d<near&&!calm.matches&&shown(o))found.push(o)
  }
}
function settle(){
  found.sort((a,b)=>a.userData.loose.d-b.userData.loose.d);if(found.length>most)found.length=most
  for(const o of chosen)if(!found.includes(o))drop(o)
  chosen.length=0;for(const o of found){const l=o.userData.loose;if(!l.on){l.on=true;l.move??=motion();l.turns??=motion();l.move.fresh=l.turns.fresh=true;l.seed??=Math.random()*50}chosen.push(o)}
}
// After everybody stands where they do this frame, and the heads are turned (eyes.js 511).
onFrame(511.6,dt=>{
  if(going||G.elapsed>=next)choose()
  if(!chosen.length||!(dt>0))return
  const open=p.room==='city'&&!G.indoor?Math.min(1.6,G.wind||0):0
  for(const o of chosen){
    const l=o.userData.loose
    o.updateWorldMatrix(true,false)
    const e=o.matrixWorld.elements,x=e[12],z=e[14],yaw=Math.atan2(e[8],e[10])
    const {body,head}=o.userData.joints
    // The hair goes with the head, which turns on its own.
    const goes=follow(l.move,x,z,yaw,dt),turns=follow(l.turns,x,z,yaw+body.rotation.y+(head?.rotation.y||0),dt)
    l.strands.show(true)
    if(!goes||!turns){for(const k in kinds)if(l[k])rest(l[k]);continue}
    draught(wind,air,open,open?blow(x,z):0,yaw,G.elapsed,l.seed)
    for(const k in kinds)if(l[k])swing(l[k],kinds[k],k==='hair'?l.turns:l.move,wind[0],wind[1],dt)
  }
})
testApi({loose:{get chosen(){return chosen.length},of:o=>o.userData.loose}})
