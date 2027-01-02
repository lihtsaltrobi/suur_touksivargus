// B1325: tells the step sounds what the player walks on. B1294: feet leave prints in the snow off the road,
// the player's own, other players' and those of the people walking about. Rules: surface-rules.js.
import {T} from './art.js'
import {ground} from './sound.js'
import {under,prints,leaves} from './surface-rules.js'
import {surfaceAt as madeOf,roadAt,loose,hardAt} from './road-surface.js'
import {beside} from './streets.js'
import {trackAt,washAt} from './gravel-rules.js'
import {onYard} from './fuel-yard-rules.js'
import {stoneAt} from './stone-ground-rules.js'
import {icy} from './sea.js'
import {lies,snowy} from './ice-rules.js' // B2379
import {onLane} from './ice-road-rules.js'
import {hikeUnder} from './hike-ground.js'
import {texture} from './lamps.js'
import {now} from './season.js'
import {below,look,found} from './vabaduse-rules.js' // B2067
import {today} from './weather.js'
import {G,onFrame,onSetup,testApi,p,w,town,scene,camera,playerOf} from './game.js'
import {close as nearby} from './near-ones.js' // B1982

const near=45,walkers=new Map(),clock={value:0},m4=new T.Matrix4(),up=new T.Vector3(),side=new T.Vector3(),ahead=new T.Vector3()
let mesh=null,born=null,next=0,laid=0
const tileAt=(x,z)=>{for(const t of town.tiles.values())if(Math.abs(t.x-x)<=150&&Math.abs(t.z-z)<=150)return t}
// B1411: the road class under (x,z) (road-surface.js): a street with its pavements, or a path no wider than it
// is; null off them. The office plaza is asphalt, a petrol station's yard too (B1774).
// B1276: and the stone ground between the houses of an old town, cobbles like its streets.
// B2379: and the ploughed ways of the road over the sea ice.
export const stony=(x,z)=>stoneAt(tileAt(x,z)?.stone,x,z)||ploughed(x,z)
const ploughed=(x,z)=>!!lies(x,z)&&onLane(x,z)
export function paving(x,z){
  if(Math.hypot(x,z)<36)return 'asphalt'
  if(look(x,z)&&found.open)return 'paving_stones'
  const t=tileAt(x,z)
  return onYard(t?.yards,x,z)?'asphalt':madeOf(t?.ways,x,z)??(stoneAt(t?.stone,x,z)?'sett':null)
}
// B2432: whether the very spot is hard: paving() takes some metres beside a street for the street, grass or not.
export function hard(x,z,inset=0){
  if(Math.hypot(x,z)<36||look(x,z)&&found.open)return true
  const t=tileAt(x,z);if(!t)return false
  return !!onYard(t.yards,x,z)||!!stoneAt(t.stone,x,z)||hardAt(t.ways,x,z,beside(t),inset)
}
// B2265: the loose road under (x,z), into out: kind (null on any other ground), m, half, dx, dz (road-surface.js roadAt), how much
// of a wheel track lies there and how much washboard (gravel-rules.js).
export function looseAt(x,z,out={}){
  const made=paving(x,z)
  if(!loose(made)||roadAt(tileAt(x,z)?.ways,x,z,out).kind!==made){out.kind=null;return out}
  out.track=trackAt(out.m,out.half,x,z);out.wash=washAt(made,x,z)
  return out
}
export function surfaceAt(x,y,z){
  if(w.game||p.room!=='city')return under({city:false})
  const land=town.height(x,z),hike=hikeUnder(tileAt(x,z),x,y,z);if(hike)return hike // B2321
  return under({raised:y>land+.45||below(x,z,y),ice:icy(tileAt(x,z),x,z)&&(lies(x,z)?!ploughed(x,z)&&snowy(x,z)<.5:now.season==='winter'),road:paving(x,z)||false,snow:now.season==='winter',rain:today.snow?0:today.rain})
}
onSetup(()=>{
  const geo=new T.PlaneGeometry(.17,.34).rotateX(-Math.PI/2)
  born=new T.InstancedBufferAttribute(new Float32Array(prints.most).fill(-1e6),1).setUsage(T.DynamicDrawUsage);geo.setAttribute('born',born)
  // A sole and a heel; the plane's top edge is the toe.
  const sole=texture(32,64,(x,y)=>{const a=Math.hypot(x*1.25+.06*y,(y+.36)*1.75),b=Math.hypot(x*1.55,(y-.66)*3.1);return Math.max(0,Math.min(1,(1-Math.min(a,b))*5))})
  const material=new T.MeshLambertMaterial({color:0x4a5a72,map:sole,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})
  material.onBeforeCompile=s=>{
    s.uniforms.uClock=clock
    s.vertexShader='attribute float born;varying float vBorn;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBorn=born;')
    s.fragmentShader='uniform float uClock;varying float vBorn;\n'+s.fragmentShader.replace('#include <map_fragment>',
      `diffuseColor.a*=texture2D(map,vMapUv).r*.8*clamp((${(prints.keep+prints.fade).toFixed(1)}-(uClock-vBorn))/${prints.fade.toFixed(1)},0.,1.);`)
  }
  material.customProgramCacheKey=()=>'b1294'
  mesh=new T.InstancedMesh(geo,material,prints.most);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=1;mesh.name='Jalajäljed';scene.add(mesh)
})
function lay(x,z,dx,dz,foot){
  const e=.3,h=town.height
  up.set(h(x-e,z)-h(x+e,z),2*e,h(x,z-e)-h(x,z+e)).normalize()
  side.set(-dz,0,dx).normalize();const X=x+side.x*foot*.1,Z=z+side.z*foot*.1
  // The print's own axes: right, up along the ground's normal, and back (the toe points the way they go).
  ahead.set(-dx,0,-dz).addScaledVector(up,dx*up.x+dz*up.z).normalize();side.crossVectors(up,ahead)
  m4.makeBasis(side,up,ahead).setPosition(X,h(X,Z)+.022,Z)
  mesh.setMatrixAt(next,m4);born.setX(next,clock.value);next=(next+1)%prints.most;laid++
  mesh.count=Math.max(mesh.count,next||prints.most);mesh.instanceMatrix.needsUpdate=born.needsUpdate=true
}
function tread(id,o,dt,raised=0){
  const {x,y,z}=o.position;let s=walkers.get(id)
  if(!s||Math.hypot(x-s.x,z-s.z)>2.5){s={x,z,walked:0,foot:1};walkers.set(id,s)}
  s.frame=G.elapsed
  const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz);s.x=x;s.z=z
  if(d<.002)return
  s.walked+=d
  if(s.walked<prints.apart(d/dt))return
  s.walked=0;s.foot=-s.foot
  if(leaves(surfaceAt(x,y-raised,z)))lay(x,z,dx/d,dz/d,s.foot)
}
let asked=0
// After the players (470) and the traffic with its walkers.
onFrame(474,dt=>{
  clock.value=G.elapsed
  if(G.elapsed>=asked){asked=G.elapsed+.12;ground.kind=surfaceAt(p.x,p.y,p.z)}
  if(!mesh)return
  const city=!w.game&&p.room==='city'
  mesh.visible=city&&mesh.count>0
  if(!city||now.season!=='winter')return
  const cam=camera.position,close=o=>Math.abs(o.position.x-cam.x)<near&&Math.abs(o.position.z-cam.z)<near
  for(const [id,o] of G.actors){
    const q=playerOf(id)
    if(!q||q.ride||q.seat||q.bus||q.swimming||q.heli||q.boat||o.pose||!close(o)||id==='me'&&!G.grounded)continue
    tread(id,o,dt)
  }
  for(const {actor,id} of nearby().walkers)if(actor.visible&&close(actor))tread('w'+id,actor,dt,.08)
  for(const [id,s] of walkers)if(s.frame!==G.elapsed)walkers.delete(id)
})
testApi({surface:{at:surfaceAt,get kind(){return ground.kind},get prints(){return laid},get shown(){return mesh?.count}}})
