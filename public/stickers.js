// B1027: stickers on the back of some private cars (stickers-rules.js): "Maksud sõidavad Lätti", the game's parties and
// more. Which car has which follows from its stable id (the traffic car's, its car park place's, the ride's), so every
// player sees the same; where each sits is found once per body on the baked model itself (the rear window low in a
// corner, the bumper or the boot). All stickers within 40 m of the camera are one instanced mesh on one small atlas
// (stickers-art.js), placed again every frame on the cars as they move: one draw call more, none when nobody is near.
// They lie a centimetre off the surface with a polygon offset, fade out from 30 m and go with the car: none on a
// wreck, on a stolen traffic car's empty place or on police, MUPO and taxis.
import {sendUsed} from './effect-view.js'
import {G,scene,camera,onFrame,onSetup,testApi,inTime,seldom} from './game.js'
import {T} from './art.js'
import {lettered} from './paper.js'
import {onGone} from './sport-model.js'
import {nearCars,listed,untilNext,bodyOf,shapeOf,bent,real,there,shown,standsAs,standingShape,standingPlace,nowhere} from './near-cars.js'
import {stickers,sizes,cells,uvOf,stickersOf,viewing,spotting,kindsOf,fadeAt,fade} from './stickers-rules.js'
import {paintStickers} from './stickers-art.js'

const most=160,lift=.012
let mesh=null,canvas=null,cell=null,shade=null
const near=[]
function build(){
  canvas=paintStickers(document.createElement('canvas'))
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  // Painted at once with whatever font there is, again when the bundled one is ready.
  lettered(()=>{paintStickers(canvas);map.needsUpdate=true})
  // Matte vinyl and paper: lit like the rest, without a gloss that would wash out the colours on the slanted glass.
  const material=new T.MeshLambertMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aCell;attribute float aFade;varying float vFade;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=mix(aCell.xy,aCell.zw,uv);vFade=aFade;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFade;')
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=vFade;')
  }
  material.customProgramCacheKey=()=>'b1027'
  const geo=new T.PlaneGeometry(1,1)
  cell=new T.InstancedBufferAttribute(new Float32Array(most*4),4);shade=new T.InstancedBufferAttribute(new Float32Array(most),1)
  cell.setUsage(T.DynamicDrawUsage);shade.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('aCell',cell);geo.setAttribute('aFade',shade)
  mesh=new T.InstancedMesh(geo,material,most);mesh.name='Kleebised'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.userData.byBox=true;mesh.receiveShadow=true;mesh.renderOrder=1
  mesh.raycast=()=>{} // shots, the camera and the debug tools look through it at the car
  scene.add(mesh)
}
onSetup(build)

// The places on one body, found once: shape 'd:' + type for the cars that drive, 'p:' + type for those that only
// stand (parked-cars.js). Each place is the matrix from the body to a sticker of that size there, or null.
// B1982: looked for in steps, STEP ms a picture for all cars together: the first car of a body to come within reach held one picture
// for 11 ms. Out there its stickers have not faded in yet.
const bodies=new Map(),STEP=1,SOON=30 // ms; m: from here on a standing car's other body is looked at too (lod-rules.js range('whole'))
let until=0
// B2127: a body whose file is not in stands in (its key in prims-art.js models ends in ~): its places are other ones. Those of a type go with it.
onGone(type=>{for(const k of ['d:','p:','w:'])for(const s of ['','~'])bodies.delete(k+type+s)})
function* bodyFor(shape,geometry){
  if(!bodies.has(shape)){
    const g=geometry();yield
    if(!bodies.has(shape))bodies.set(shape,{view:null,job:viewing(g.attributes.position.array,kindsOf(g.attributes.color.array,g.userData.pieces)),at:new Map()})
  }
  const b=bodies.get(shape)
  while(!b.view){const {done,value}=b.job.next();if(done){b.view=value;b.job=null}else yield}
  return b
}
function* placeOn(b,size,place,side){
  const key=size+place+side
  if(!b.at.has(key)){
    const [w,h]=sizes[size].metres,s=yield* spotting(b.view,w,h,place,side)
    b.at.set(key,s&&{c:s.c,w,h,m:new T.Matrix4().makeBasis(new T.Vector3(...s.r),new T.Vector3(...s.u),new T.Vector3(...s.n))
      .scale(new T.Vector3(w,h,1)).setPosition(s.c[0]+s.n[0]*lift,s.c[1]+s.n[1]*lift,s.c[2]+s.n[2]*lift)})
  }
  return b.at.get(key)
}
// The stickers of one car on its body: [{m, uv}]. One that does not fit where it wants tries the other side, then
// (a bumper sticker, or one for anywhere) the other place; never over another one.
const other={left:'right',right:'left',glass:'bumper',bumper:'glass'}
function* resolve(shape,geometry,list){
  const out=[],taken=[],body=yield* bodyFor(shape,geometry)
  for(const {sticker,place,side} of list){
    const q=stickers[sticker],tries=[[place,side],[place,other[side]]]
    if(q.place!=='glass'&&place==='bumper'||q.place==='any')tries.push([other[place],side],[other[place],other[side]])
    for(const [pl,sd] of tries){
      const at=yield* placeOn(body,q.size,pl,sd)
      if(!at||taken.some(o=>Math.abs(o.c[0]-at.c[0])<(o.w+at.w)/2+.02&&Math.abs(o.c[1]-at.c[1])<(o.h+at.h)/2+.02))continue
      taken.push(at);out.push({m:at.m,uv:uvOf(cells[sticker]),id:q.id});break
    }
  }
  return out
}
// The same as o[key], once it is all found; null: not yet. jobs: beside the cars, whose records may be copied.
const jobs=new WeakMap()
function found(o,key,shape,geometry,list){
  if(o[key])return o[key]
  let mine=jobs.get(o);if(!mine)jobs.set(o,mine={})
  const job=mine[key]??=resolve(shape,geometry,list)
  if(!until)until=performance.now()+STEP
  do{const {done,value}=job.next();if(done){mine[key]=null;return o[key]=value}}while(performance.now()<until)
  return null
}
// B1783: the places are those on the whole body; a crumpled tail (dents.js) has lost its stickers.
const bentTail=body=>bent(body)?.[1]>0
const m=new T.Matrix4()
// The cars with stickers that may come within reach in the next quarter second.
let of=-1
function gather(){
  const all=nearCars();if(listed()===of)return
  of=listed();near.length=0
  for(const n of all){
    const {car,q}=n
    if(car){if((car.b1027??=stickersOf(car.id,car.type,car)).length)near.push(n)}
    else if(q){if((q.b1027??=stickersOf(q.id,q.type)).length)near.push(n)}
    else if(n.wear<3){n.list=stickersOf(n.id,n.type,flagsOf(n.v));if(n.list.length)near.push(n)}
  }
}
// The flags of one that somebody drives are named otherwise.
const flagsOf=v=>v.ride?{taxi:v.cab,police:v.patrol,mupo:v.mupo}:v
// The sticker list of an object drawn by rides.js or sync.js, for its id: a new car there is a new object.
function onObject(e){
  const body=bodyOf(e.o)
  if(!body||bentTail(body))return null
  let had=e.o.userData.b1027
  const mark=real(shapeOf(body))
  if(had?.id!==e.id||had.body!==body||had.mark!==mark)had=e.o.userData.b1027={id:e.id,body,mark,list:null}
  return found(had,'list','d:'+e.type+mark,()=>shapeOf(body),e.list)&&had
}
function put(list,world,d){
  const a=fadeAt(d)
  for(const s of list){
    if(mesh.count>=most)return
    const i=mesh.count++
    mesh.setMatrixAt(i,m.multiplyMatrices(world,s.m))
    cell.setXYZW(i,...s.uv);shade.setX(i,a)
  }
}
onFrame(585,()=>{
  if(!mesh)return
  mesh.count=until=0
  if(nowhere()){mesh.visible=false;return seldom}
  const e=camera.matrixWorld.elements,cx=e[12],cy=e[13],cz=e[14],far=fade[1]
  gather()
  const away=(x,y,z)=>Math.hypot(x-cx,y-cy,z-cz)
  for(const n of near){
    if(n.car){
      const {car}=n,a=car.actor,d=away(a.position.x,a.position.y,a.position.z)
      if(d>=far||car.stolen||car.off||car.on===false||!shown(a))continue
      const body=bodyOf(a);if(!body||bentTail(body))continue
      // A traffic car is never wrecked; its body is the same for every paint of its style.
      const mark=real(shapeOf(body));if(car.b1027mark!==mark){car.b1027mark=mark;car.b1027on=null;jobs.delete(car)}
      const on=found(car,'b1027on','d:'+car.type+mark,()=>shapeOf(body),car.b1027);if(!on)continue
      body.updateWorldMatrix(true,false);put(on,body.matrixWorld,d)
    }else if(n.q){
      const {q}=n,d=away(q.x,q.y,q.z)
      if(d>=far)continue
      const as=standsAs(q);if(!as)continue
      let on=as==='whole'||d<SOON?found(q,'b1027whole','w:'+q.type+there(q.type),()=>standingShape(q,'whole'),q.b1027):null // (ready before it is drawn so)
      if(as!=='whole')on=found(q,'b1027on','p:'+q.type+there(q.type),()=>standingShape(q,'plain'),q.b1027)
      if(on)put(on,standingPlace(q),d)
    }else{
      const d=away(n.o.position.x,n.o.position.y,n.o.position.z)
      if(d>=far||!shown(n.o))continue
      const had=onObject(n);if(!had)continue
      had.body.updateWorldMatrix(true,false);put(had.list,had.body.matrixWorld,d)
    }
  }
  mesh.visible=mesh.count>0
  if(!near.length)return inTime(untilNext())
  if(mesh.count)sendUsed(mesh.count,mesh.instanceMatrix,cell,shade)
})
// For the checks: the stickers drawn now and the atlas.
testApi({stickers:()=>({count:mesh?.count||0,cars:near.length,at:Array.from({length:mesh?.count||0},(_,i)=>{mesh.getMatrixAt(i,m);return [m.elements[12],m.elements[13],m.elements[14]].map(v=>+v.toFixed(2))}),
  near:near.map(n=>n.car?{id:n.car.id,type:n.car.type,list:n.car.b1027.map(s=>stickers[s.sticker].id),x:n.car.actor.position.x,z:n.car.actor.position.z}:
    n.q?{id:n.q.id,type:n.q.type,list:n.q.b1027.map(s=>stickers[s.sticker].id),x:n.q.x,z:n.q.z}:{id:n.id,type:n.type,list:n.list.map(s=>stickers[s.sticker].id),x:n.o.position.x,z:n.o.position.z})}),
  stickerAtlas:()=>canvas?.toDataURL()})
