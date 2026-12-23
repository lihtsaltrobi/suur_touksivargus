// B1297: sparks (sparks-rules.js) where the player's vehicle hits or scrapes a wall, a lamp post or another vehicle
// (physics.js lastHit), and where other players' vehicles do (the sparks event). One instanced mesh of thin streaks
// in added light, so they show by day and shine at night; the oldest are reused first.
import {T} from './art.js'
import {lastHit,enclosed} from './physics.js'
import {burst,refill,launch,step,heat,streak,told,gap,most} from './sparks-rules.js'
import {crashBits} from './glass-shards.js'
import {dust,plastic} from './crash-bits-rules.js'
import {puff} from './puffs.js'
import {today} from './weather.js'
import {defaultPaint} from './vehicles-art.js'
import {onSetup,onFrame,onEvent,testApi,G,p,w,net,scene,camera} from './game.js'

const pool=240,live=[],o=new T.Object3D(),c=new T.Color(),ahead=new T.Vector3(0,0,1),way=new T.Vector3()
let mesh=null,seen=0,store=most,sent=-1,warm=true
export const sparks={live,thrown:0,told:0,spray:(h,n)=>spray(h,n)}
function spray(h,n){
  for(let i=0;i<n;i++){if(live.length>=pool)live.shift();live.push(launch(h,Math.random))}
  sparks.thrown+=n
}
// B1717: a hard hit also knocks bits off the vehicle and dust out of everything.
function wreckage(h,q){
  crashBits(h,q?.ride,enclosed(q?.ride)?q.color??defaultPaint:plastic)
  const d=dust(h.normal,today.snow?0:today.rain)
  if(d)for(let i=0;i<d[0];i++)puff('grit',h.x,h.floor+.2,h.z,h.nx*(.6+Math.random()*1.4)-h.nz*(Math.random()-.5)*3,h.nz*(.6+Math.random()*1.4)+h.nx*(Math.random()-.5)*3,d[1])
}
onSetup(()=>{
  mesh=new T.InstancedMesh(new T.BoxGeometry(.04,.04,1),new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}),pool)
  mesh.name='sparks';mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,c.setRGB(1,1,1));mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
})
onFrame(507,dt=>{
  if(!mesh)return
  store=refill(store,dt)
  if(lastHit.n!==seen){
    seen=lastHit.n
    const n=p.ride&&!w.game?Math.min(Math.floor(store),burst(lastHit,p.ride)):0
    if(n>0){
      store-=n
      const h={...lastHit,y:p.y+(enclosed(p.ride)?.45:.3),floor:p.y+.02}
      spray(h,n);wreckage(h,p)
      if(n>=told&&(G.elapsed??0)-sent>=gap){
        sent=G.elapsed??0;sparks.told++
        const r=v=>+v.toFixed(2)
        net.emit({sparks:{x:r(h.x),y:r(h.y),z:r(h.z),floor:r(h.floor),nx:r(h.nx),nz:r(h.nz),ux:r(h.ux),uz:r(h.uz),normal:r(h.normal),along:r(h.along),n}})
      }
    }
  }
  let k=0
  for(let i=0;i<live.length;i++){
    const s=live[i]
    if(!step(s,dt))continue
    live[k++]=s
  }
  live.length=k
  // Thicker further away, so a spark across the street is still more than a dot.
  const eye=camera?.position
  for(let i=0;i<k;i++){
    const s=live[i],speed=Math.hypot(s.vx,s.vy,s.vz),length=streak(speed),thick=eye?Math.max(1,Math.hypot(s.x-eye.x,s.y-eye.y,s.z-eye.z)/8):1
    way.set(s.vx,s.vy,s.vz).divideScalar(speed||1)
    o.quaternion.setFromUnitVectors(ahead,way)
    o.position.set(s.x-way.x*length/2,s.y-way.y*length/2,s.z-way.z*length/2);o.scale.set(thick,thick,length);o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,c.setRGB(...heat(s.age/s.life)))
  }
  mesh.count=k;mesh.visible=k>0
  // One invisible spark on the first frame, so the shader is built while the town loads, not at the first crash.
  if(warm&&!k){warm=false;o.position.set(0,-1e4,0);o.scale.set(0,0,0);o.updateMatrix();mesh.setMatrixAt(0,o.matrix);mesh.count=1;mesh.visible=true;k=1}
  if(k){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
})
// Another player's sparks, as they report them.
onEvent(115,e=>{
  const s=e.sparks
  if(!s||w.game||![s.x,s.y,s.z,s.floor,s.nx,s.nz,s.ux,s.uz,s.normal,s.along,s.n].every(Number.isFinite))return
  if(Math.hypot(s.x-p.x,s.z-p.z)<150){
    spray(s,Math.max(0,Math.min(most,Math.round(s.n))))
    const who=w.others.filter(q=>q.ride&&Math.hypot(q.x-s.x,q.z-s.z)<9).sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z))[0]
    wreckage({...s,normal:Math.min(40,Math.max(0,s.normal))},who)
  }
})
testApi({sparks})
