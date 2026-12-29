// B1264: what makes the rings and wakes on the water (ring-rules.js): everybody who swims or falls in, the boats, a
// vehicle that sinks, and whoever calls ring() (city-fishing.js the float). From what every player's page knows of the
// others anyway: nothing is sent. The numbers go into uniforms the water's and the puddles' shaders share.
import {RINGS,WAKES,RING,ringUniforms,slotFor,ageOf,beat,strengthOf} from './ring-rules.js'
import {tide} from './sea.js'
import {boats} from './boat-rules.js'
import {today} from './weather.js'
import {G,onFrame,testApi,p,w,net,camera} from './game.js'

const rings=ringUniforms.waterRings.value,wakes=ringUniforms.waterWakes.value,REACH=70
const near=(x,z)=>Math.abs(x-camera.position.x)<REACH&&Math.abs(z-camera.position.z)<REACH
let last=-1
// A ring at (x, z) on the water, of strength 0..1.
export function ring(x,z,strength=1){
  if(!camera||!near(x,z))return
  const i=slotFor(rings,tide.value)*4
  rings[i]=x;rings[i+1]=z;rings[i+2]=tide.value;rings[i+3]=strength;last=tide.value
}
// How each player moved since the frame before: x, z, the smoothed way (m/s), whether in the water, the next ring's time.
const known=new Map(),sunk=new Set()
let wakeN=0,looked=0
function wake(x,z,vx,vz){
  if(wakeN>=WAKES)return
  const i=wakeN++*4
  wakes[i]=x;wakes[i+1]=z;wakes[i+2]=vx;wakes[i+3]=vz
}
function one(id,q,dt){
  const wet=!!q.swimming,boat=q.boat&&!(q.sub?.d>2.5)&&boats[q.boat]
  let s=known.get(id)
  if(!wet&&!boat){if(s)s.wet=false;return}
  if(!s)known.set(id,s={x:q.x,z:q.z,vx:0,vz:0,wet:true,next:0})
  if(dt>0){
    const k=Math.min(1,dt*4),vx=(q.x-s.x)/dt,vz=(q.z-s.z)/dt
    // A jump of more than a boat can make is a new place, not a way.
    if(vx*vx+vz*vz<60*60){s.vx+=(vx-s.vx)*k;s.vz+=(vz-s.vz)*k}else s.vx=s.vz=0
  }
  s.x=q.x;s.z=q.z
  if(!near(q.x,q.z)){s.wet=true;return}
  const v=Math.hypot(s.vx,s.vz)
  if(wet&&!s.wet){ring(q.x,q.z,1);s.next=G.elapsed+.5} // fell or walked in
  s.wet=true
  if(v>1.6){const f=(boat?boat.length*.45:.4)/v;wake(q.x+s.vx*f,q.z+s.vz*f,s.vx*(boat?1:.8),s.vz*(boat?1:.8))}
  if((!boat||v<4)&&G.elapsed>=s.next){s.next=G.elapsed+beat(v);ring(q.x,q.z,boat?.25+.08*v:strengthOf(v))}
}
onFrame(508,dt=>{
  const city=!w.game&&p.room==='city'
  wakeN=0;ringUniforms.waterRain.value=city&&!today.snow?today.rain:0
  if(city){
    one('me',p,dt)
    for(const q of w.others)if(q.room==='city')one(q.id,q,dt)
    if(G.elapsed-looked>.3){
      looked=G.elapsed
      if(known.size>40)known.clear()
      // A car that went in: a great ring where it sinks.
      for(const [id,o] of G.parked){
        const v=net.state['ride:'+id]
        if(!v?.sank)sunk.delete(id)
        else if(!sunk.has(id)){sunk.add(id);if(net.now()-v.sank<3000)ring(o.position.x,o.position.z,1)}
      }
    }
  }
  ringUniforms.wakeCount.value=wakeN
  ringUniforms.ringCount.value=city&&last>=0&&ageOf(tide.value,last)<RING.life?RINGS:0
})
testApi({rings:{ring,uniforms:ringUniforms,known}})
