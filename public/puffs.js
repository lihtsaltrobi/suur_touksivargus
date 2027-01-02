// B1295, B1296, B1263: smoke from sliding tyres, dust and snow from soft ground, water and slush from wet
// streets, and small puffs behind running feet. All of it is one instanced mesh with a fixed number of soft
// discs that are used again, so a full street costs one draw call. Rules: puffs-rules.js.
import {T} from './art.js'
import {registerEffects} from './effect-view.js'
import {wheelSpots} from './tyres.js'
import {hulls} from './thing-rules.js'
import {kinds,wheels,plume,foot,stride,sliding,jolt,knocked,step,look,far,share,fumes,pipe} from './puffs-rules.js'
import {drivenNear,simple,texture} from './lamps.js'
import {billboards} from './billboard-rules.js'
import {daylightAt} from './clock.js'
import {now} from './season.js'
import {today} from './weather.js'
import {paving} from './surface.js'
import {loose} from './road-surface.js'
import {KINDS} from './gravel-rules.js'
import {G,onFrame,onSetup,testApi,p,w,scene,camera,floor,playerOf} from './game.js'

const most=280,live=[],spare=[],paint=new T.Color(),facers=billboards()
const colours=Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,new T.Color(v.color)]))
const tones=Object.fromEntries(Object.keys(kinds).map(k=>[k,new T.Color()])) // B1982: those of the picture: by day or in the dark
// B1300: the wind the drifting kinds are born into, [x, z] in m/s, set by blaze.js each frame.
export const breeze=[0,0]
const at={}
const single={Moto:[0,.75],Bolt:[0,.6],Quad:[.46,.75]},seen=new Map(),total={}
let mesh=null,fade=null
const seenAs=new Float64Array(2),from={x:.5,z:.5,e8:.5,e10:.5} // B1982: of the one in turn
const placed=(x,z,e8,e10)=>{from.x=x;from.z=z;from.e8=e8;from.e10=e10;return from}
onSetup(()=>{
  const geo=new T.PlaneGeometry(1,1);fade=new T.InstancedBufferAttribute(new Float32Array(most),1).setUsage(T.DynamicDrawUsage);geo.setAttribute('fade',fade)
  const material=new T.MeshBasicMaterial({map:texture(64,64,(x,y)=>{const r=Math.hypot(x,y);return r>=1?0:(1-r*r)**1.5}),transparent:true,depthWrite:false})
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute float fade;varying float vFade;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvFade=fade;')
    // The texture is a soft disc: it thins the puff out towards its edge instead of colouring it.
    s.fragmentShader='varying float vFade;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.a*=texture2D(map,vMapUv).r*vFade;')
  }
  material.customProgramCacheKey=()=>'b1296'
  mesh=new T.InstancedMesh(geo,material,most);mesh.setColorAt(0,paint.set(0));mesh.count=0
  registerEffects(mesh,fade)
  mesh.frustumCulled=false;mesh.renderOrder=2;mesh.name='Suits ja tolm';scene.add(mesh)
})
export function puff(kind,x,y,z,vx,vz,scale=1){
  const k=kinds[kind],r=Math.random,loose=k.loose??1
  if(live.length>=most)spare.push(live.shift())
  const q=spare.pop()||{}
  live.push(Object.assign(q,{kind,x:x+(r()-.5)*.3*loose,y:y+.12,z:z+(r()-.5)*.3*loose,floor:y+.05,age:0,turn:r()<.5?-1:1,life:k.life*(.75+r()*.5),scale:scale*(.75+r()*.5),
    vx:vx+(r()-.5)*1.3*loose,vy:k.up*(.6+r()*.8),vz:vz+(r()-.5)*1.3*loose,wx:k.wind?breeze[0]:0,wz:k.wind?breeze[1]:0}))
  total[kind]=(total[kind]||0)+1
}
// What one thing that moves did since the last frame: its speed along and across its nose and its slowing.
function motion(id,o,dt){
  let s=seen.get(id)
  const {x,z}=o,a=Math.atan2(o.e8,o.e10)
  if(!s||Math.hypot(x-s.x,z-s.z)>6){s={x,z,along:0,side:0,slowing:0,due:0,walked:0,asked:0,road:true,loose:false};seen.set(id,s)}
  const dx=(x-s.x)/dt,dz=(z-s.z)/dt,ease=1-Math.exp(-dt*9),along=-dx*Math.sin(a)-dz*Math.cos(a),was=s.along
  s.along+=(along-s.along)*ease;s.side+=(dx*Math.cos(a)-dz*Math.sin(a)-s.side)*ease
  s.slowing+=((Math.abs(was)-Math.abs(s.along))/dt-s.slowing)*ease
  s.moved=Math.hypot(x-s.x,z-s.z);s.x=x;s.z=z;s.frame=G.elapsed
  if(G.elapsed>=s.asked){s.asked=G.elapsed+.3;const k=paving(x,z);s.road=!!k;s.loose=loose(k);s.dust=KINDS[k]?.dust??1}
  return s
}
function ride(v,d,dt,slow){
  const e=v.o.matrixWorld.elements,up=v.player&&!!G.actors.get(v.id)?.aloft,s=motion(v.id,placed(e[12],e[14],e[8],e[10]),dt)
  const skid=v.me?Math.max(p.skid||0,0):wheelSpots[v.type]&&v.player?sliding(s.side,s.along,s.slowing):0
  // The tram runs on rails and throws nothing up.
  const spot=wheelSpots[v.kind]||wheelSpots[v.type],pair=spot?[spot[0],spot[2]]:single[v.type]
  if(!pair)return
  const snow=now.season==='winter',rain=today.snow?0:today.rain
  // B1717: up or down a kerb, or down from a leap.
  const bang=knocked(jolt(s,e[13],s.along,dt,up),{snow,rain,road:s.road&&!s.loose})
  if(bang&&G.elapsed>(s.banged||0)){
    s.banged=G.elapsed+.18
    for(let i=0,n=Math.ceil(bang[1]*share(d,slow));i<n;i++){
      const side=(i%2?-1:1)*pair[0],lz=spot?spot[i%4<2?1:2]:pair[1],out=(i%2?-1:1)*(pair[0]?1.1:0)
      puff(bang[0],e[12]+e[0]*side+e[8]*lz,e[13]+e[1]*side+e[9]*lz,e[14]+e[2]*side+e[10]*lz,-e[8]*s.along*.16+e[0]*out,-e[10]*s.along*.16+e[2]*out,bang[2]*(pair[0]?1:.7))
    }
  }
  if(up||v.me&&G.onFerry)return // B1996: off the ground they throw up nothing, nor on a ferry: there is only the sea floor under it (B2320)
  const go=Math.hypot(s.along,s.side)
  at.skid=skid;at.speed=go;at.road=s.road;at.loose=s.loose;at.snow=snow;at.rain=rain;at.pull=s.slowing;at.dust=s.dust
  const list=wheels(at)
  for(const [kind,rate] of list){
    const haze=kind==='dust'&&s.loose,big=haze?plume(go):1,due=(s[kind]||0)+rate*share(d,slow)*dt*(pair[0]?2:1),n=Math.min(4,Math.floor(due));s[kind]=due-n
    for(let i=0;i<n;i++){
      const side=pair[0]?(Math.random()<.5?-1:1)*pair[0]:0,lz=pair[1]
      const x=e[12]+e[0]*side+e[8]*lz,y=e[13]+e[1]*side+e[9]*lz,z=e[14]+e[2]*side+e[10]*lz,back=kinds[kind].back
      const vx=(-e[8]*s.along+e[0]*s.side)*back,vz=(-e[10]*s.along+e[2]*s.side)*back
      puff(haze?'haze':kind,x,y,z,vx,vz,(pair[0]?1:.7)*big)
    }
  }
}
// B2188: the worn cars nearest to the camera, the first so many of near: they smoke at the pipe, on the right under the tail.
const near=Array.from({length:fumes.cars},()=>({v:null,d:0}));let old=0
function among(v,d){
  let i=old<near.length?old++:near.length
  if(i===near.length){if(near[i-1].d<=d)return;i--}
  while(i&&near[i-1].d>d){near[i].v=near[i-1].v;near[i].d=near[i-1].d;i--}
  near[i].v=v;near[i].d=d
}
function smoke(dt,slow){
  let count=0;for(const q of live)if(q.kind==='exhaust')count++
  for(let i=0;i<old;i++){
    const {v,d}=near[i],s=seen.get(v.id),e=v.o.matrixWorld.elements,[w,l]=hulls[v.type].size;near[i].v=null
    if(!s)continue
    const due=(s.exhaust||0)+pipe(s.along,s.slowing)*share(d,slow)*dt,n=Math.min(2,Math.floor(due));s.exhaust=due-n
    for(let k=0;k<n&&count<fumes.puffs;k++,count++){
      const x=w*.3,y=.14,z=l/2+.05
      puff('exhaust',e[12]+e[0]*x+e[4]*y+e[8]*z,e[13]+e[1]*x+e[5]*y+e[9]*z,e[14]+e[2]*x+e[6]*y+e[10]*z,e[8]*.9,e[10]*.9)
    }
  }
}
onFrame(506,dt=>{
  if(!mesh)return
  const city=!w.game&&p.room==='city',cam=camera.position,slow=simple()
  if(city){
    for(const v of drivenNear()){
      const d=v.pos.distanceTo(cam)
      if(d<far)ride(v,d,dt,slow)
      if(d<fumes.near&&v.o.userData.worn&&hulls[v.type])among(v,d)
    }
    if(old){smoke(dt,slow);old=0}
    const snow=now.season==='winter',rain=today.snow?0:today.rain
    for(const [id,o] of G.actors){
      const q=playerOf(id)
      if(!q||q.ride||q.seat||q.bus||q.swimming||o.pose||q.room!=='city')continue
      const d=o.position.distanceTo(cam)
      if(d>far*.6)continue
      const s=motion(o.walkedAs??='f'+id,placed(o.position.x,o.position.z,Math.sin(o.rotation.y),Math.cos(o.rotation.y)),dt)
      const ground=floor(o.position.x,o.position.z),kind=foot({sprint:Math.hypot(s.along,s.side)>4.6&&o.position.y<ground+.15,road:s.road&&!s.loose,snow,rain})
      if(!kind)continue
      s.walked+=s.moved
      if(s.walked>stride){s.walked%=stride;for(let i=0;i<(slow?1:2);i++)puff(kind,s.x,o.position.y,s.z,0,0,.42)}
    }
  }else live.length=0
  for(const [id,s] of seen)if(s.frame!==G.elapsed)seen.delete(id)
  // Dark at night, like everything the sun lights.
  const day=.2+.8*daylightAt(G.minutes);let n=0,kept=0
  // B1982: the turn to the camera and the colours once for all of them.
  if(live.length){facers.turn(camera.quaternion);for(const k in tones)tones[k].copy(colours[k]).multiplyScalar(kinds[k].glow?1:Math.max(day,kinds[k].night||0))}
  const places=mesh.instanceMatrix.array,paints=mesh.instanceColor.array
  for(const q of live){
    if(!step(q,dt)){spare.push(q);continue}
    live[kept++]=q
    look(q,seenAs);const s=seenAs[0],c=tones[q.kind]
    facers.put(places,n,q.x,q.y+s*.28,q.z,s)
    paints[n*3]=c.r;paints[n*3+1]=c.g;paints[n*3+2]=c.b;fade.array[n++]=seenAs[1]
  }
  live.length=kept;mesh.count=n;mesh.visible=n>0
  if(n)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=fade.needsUpdate=true
})
testApi({puffs:{get live(){return live.reduce((o,q)=>(o[q.kind]=(o[q.kind]||0)+1,o),{})},total,seen}})
