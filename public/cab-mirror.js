// B2114: what one sees in the two mirrors of a lorry's cab (cab.js): a small second picture backwards from each side, one side a picture
// at most and each some twelve times a second (cab-rules.js nextMirror). It is no other camera on the city: what stands behind one is put
// away while the city is drawn (unseen.js), and choosing it all a second time would cost as much as the first. A scene of its own borrows
// what matters instead: the lights, the sky, the near still things of the tiles (the largest as they are seen, a list that is made anew a
// tile at a time), the trailer, one's own lorry and a few cars. It is drawn after the city's picture, with that picture's own programs
// (the same lights, fog and kind of target), so nothing new has to be made for it; what has no program yet is left out (own/frame.js).
// Only with our own renderer: under WebGL, on the lowest graphics and out of the cab the glass shows the plain sky.
import {T} from './art.js'
import {MIRROR,nextMirror,inSight,lorries} from './cab-rules.js'
import {shared,panes} from './cab-paint.js'
import {beside} from './bloom.js'
import {lightsIn} from './light-list.js'
import {level} from './quality.js'
import {away} from './put-away.js'
import {trailerArt} from './haul.js'
import {G,p,town,scene,camera,renderer,onDrawn,testApi} from './game.js'

const second=new T.Scene();second.name='mirrors';second.matrixWorldAutoUpdate=false;second.beside=true
const fog=new T.Fog(0,45,MIRROR.reach+25);second.background=new T.Color()
const lens=new T.PerspectiveCamera(40,MIRROR.wide/MIRROR.high,.25,MIRROR.reach+40);lens.layers.enable(1);lens.rotation.order='YXZ'
const pictures=[null,null],when=[-9,-9],lamps=[],lists=new Map(),picked=[],own=[],stats={drawn:0,draws:0,things:0,cars:0,off:''}
let sky=null,turn=0,cars=[],carsAt=-9
// The still things of one tile with their balls: [thing, x, y, z, radius] in a row.
const ball=new T.Sphere()
function note(t){
  const out=[],walk=o=>{
    if(!o.visible&&o!==t.g)return
    const s=o.isMesh&&o.frustumCulled&&!Array.isArray(o.material)?o.isInstancedMesh?o.count?o.boundingSphere:null:o.geometry.boundingSphere:null
    if(s&&s.radius>.25&&o.material.visible!==false){ball.copy(s).applyMatrix4(o.matrixWorld);out.push(o,ball.center.x,ball.center.y,ball.center.z,ball.radius)}
    for(const c of away.get(o)||o.children)walk(c)
  }
  walk(t.g);return out
}
const SIDE=320
function tiles(){
  const near=[];for(const t of town.tiles.values())if(t.g?.visible&&Math.abs(t.x-p.x)<SIDE&&Math.abs(t.z-p.z)<SIDE)near.push(t)
  for(const t of lists.keys())if(!near.includes(t))lists.delete(t)
  if(!near.length)return
  // One at a time; a new one at once, if it is the one we stand on.
  const fresh=near.find(t=>!lists.has(t)),t=fresh||near[turn++%near.length],l=lists.get(t)
  if(!l||G.elapsed-l.at>1.6)lists.set(t,{at:G.elapsed,all:note(t)})
}
const at=new T.Vector3(),way=new T.Vector3()
// What is worth drawing from here: of all in front of the lens the largest as they are seen.
function pick(){
  picked.length=0;const {x,y,z}=lens.position
  for(const {all} of lists.values())for(let i=0;i<all.length;i+=5){
    const a=all[i+1]-x,b=all[i+2]-y,c=all[i+3]-z,r=all[i+4],d=Math.sqrt(a*a+b*b+c*c)
    if(d-r>MIRROR.reach||a*way.x+b*way.y+c*way.z<-r)continue
    const size=r/Math.max(1,d-r*.7);if(size>.018)picked.push({o:all[i],size})
  }
  if(picked.length>MIRROR.things){picked.sort((a,b)=>b.size-a.size);picked.length=MIRROR.things}
}
function traffic(){
  if(G.elapsed-carsAt<.3)return;carsAt=G.elapsed;cars=[];const s=Math.sin(p.a),c=Math.cos(p.a)
  const add=o=>{if(!o||!o.visible)return;const x=o.position.x-p.x,z=o.position.z-p.z,back=x*s+z*c,d=Math.hypot(x,z);if(back>-4&&d<75)cars.push({o,d})}
  for(const q of town.about.cars)add(q.actor)
  for(const [id,o] of G.actors)if(id!=='me')add(o)
  for(const v of town.transit.live)for(let i=1;i<(v.parts?.length||0);i++)add(v.parts[i])
  cars.sort((a,b)=>a.d-b.d);cars.length=Math.min(cars.length,MIRROR.cars)
}
function draw(i){
  const me=G.actors.get('me'),l=lorries[p.ride];if(!me||!l)return
  const into=pictures[i]=beside(pictures[i],MIRROR.wide,MIRROR.high);if(!into)return
  const side=i?1:-1;at.set(side*1.52,l.y+1.42,l.z+.15).applyMatrix4(me.matrixWorld)
  lens.position.copy(at);lens.quaternion.setFromRotationMatrix(me.matrixWorld).multiply(turned[i]);lens.updateMatrixWorld();lens.getWorldDirection(way)
  tiles();pick();traffic()
  sky??=scene.children.find(o=>o.geometry?.parameters?.radius===1090)
  const list=second.children;list.length=own.length=0
  for(const q of lightsIn(scene,lamps))list.push(q)
  for(const q of picked)list.push(q.o)
  list.push(me);const tow=trailerArt();if(tow){tow.updateMatrixWorld(true);list.push(tow)}
  for(const q of cars){q.o.updateMatrixWorld(true);list.push(q.o)}
  fog.color.copy(scene.fog.color);second.background.copy(scene.fog.color);second.fog=fog
  second.environment=scene.environment;second.environmentIntensity=scene.environmentIntensity;second.userData=scene.userData
  // A still thing's own children are in the list by themselves.
  for(const q of picked)if(q.o.children.length){own.push(q.o,q.o.children);q.o.children=NONE}
  const before=renderer.getRenderTarget(),clear=renderer.autoClear,info=renderer.info.render,had={...info}
  try{renderer.setRenderTarget(into);renderer.autoClear=true;renderer.render(second,lens);stats.draws=info.drawCalls!==undefined?info.drawCalls-(had.drawCalls||0):info.calls-had.calls}
  catch(e){stats.off=String(e?.message||e);console.warn('The mirrors are off:',e)}
  finally{
    for(let k=0;k<own.length;k+=2)own[k].children=own[k+1]
    renderer.setRenderTarget(before);renderer.autoClear=clear;Object.assign(info,had);list.length=0
  }
  stats.drawn++;stats.things=picked.length;stats.cars=cars.length
  const u=panes.uniforms;(i?u.rightGlass:u.leftGlass).value=into.texture;shared.pictures.value[i?'y':'x']=1
}
const NONE=[]
// Back, a little outwards and down.
const turned=[-1,1].map(side=>new T.Quaternion().setFromEuler(new T.Euler(-.13,Math.PI+side*.075,0,'YXZ')))
function off(){
  if(!pictures[0]&&!pictures[1])return
  shared.pictures.value.set(0,0);const u=panes.uniforms;u.leftGlass.value=u.rightGlass.value=u.panel.value
  for(let i=0;i<2;i++){pictures[i]?.depthTexture?.dispose();pictures[i]?.dispose();pictures[i]=null;when[i]=-9}
  lists.clear();cars=[];picked.length=0
}
export const able=()=>!!renderer.isOwnRenderer&&level()<4&&!stats.off
let idle=0
onDrawn(300,()=>{
  if(!G.cab?.on||!able()){if(idle<200&&++idle===200||!able())off();return}
  idle=0
  const half=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect)
  const i=nextMirror(when,G.elapsed,{moving:Math.abs(p.speed||0)>.05,seen:inSight(G.vehicleLook||0,half)});if(i>=0)draw(i)
})
testApi({mirrors:{stats,able,pictures,when,second,lens}})
