// B1122 (M040): a tree, pole, sign, shelter or parked car between the camera and the player turns see-through and back
// (see-through-rules.js). A few rays go from the camera to the player's head, chest and hips (in a vehicle its roof and
// middle); what they meet fades. Local only: nothing is sent over the network.
// A thing of its own (a group, a car) gets a see-through copy of each of its materials. One copy of a part batched with
// many others (an instance) is put away while a see-through stand-in of that one copy is drawn in its place.
import {BELOW} from './traffic-turns.js'
import {T} from './art.js'
import {G,onFrame,p,w,net,camera,copter,renderer,scene,town,outside,testApi} from './game.js'
import {isWebGPU} from './renderer-rules.js'
import {touched} from './freeze.js'
import {drawable,readied} from './precompile.js'
import {copied} from './fade-art.js'
import {together} from './seats.js'
import {enclosed} from './physics.js'
import {bulk} from './trucks-rules.js'
import {meets as crosses,plain} from './ray-mesh.js'
import {aims,looks,blocks,touches,sizeOf,wideOf,clear,step,opacity,wanted,due,margin,cap,partReach} from './see-through-rules.js'

const rc=new T.Raycaster(),hits=[],probe=new T.Mesh(),m=new T.Matrix4(),world=new T.Matrix4(),box=new T.Box3(),ball=new T.Sphere(),inv=new T.Matrix4()
const heights=[],rays=Array.from({length:3},()=>({x:0,y:0,z:0,ex:0,ey:0,ez:0,way:new T.Vector3(),far:0}))
const eye=new T.Vector3()
const MEASURE=1
let off=false,fresh=0,rayCount=0,spread=0,far=0,kind='',budget=0,pass=0,clock=0,wait=0,me=null,crewed=new Set(),looked=0,tested=0
// Faded things: a mesh of its own with its see-through material, or one instance with its stand-in. ready (B1837): the
// program of its see-through material is still being made; until then the thing is drawn as it was.
const entries=Array.from({length:160},()=>({on:false,inst:false,src:null,i:0,unit:null,orig:null,mat:null,ghost:null,local:new T.Matrix4(),k:0,seenAt:0,missed:0,ver:-1,ready:null}))
const ghosts=new T.Group();ghosts.name='see-through'
const stand=[],spare=new WeakMap(),bounds=new WeakMap(),instBounds=new WeakMap(),checked=new WeakMap(),containers=new WeakSet()
const stack=[],starting=[]
// A see-through copy of a material, reused once its thing is clear again.
function copyOf(mat){
  const free=spare.get(mat)
  if(free?.length)return free.pop()
  let c
  try{c=copied(mat)}catch{return null}
  c.onBeforeCompile=mat.onBeforeCompile;c.customProgramCacheKey=mat.customProgramCacheKey
  c.transparent=true;c.userData.seeThrough=mat;c.userData.base=mat.opacity
  return c
}
function giveBack(c){
  const mat=c.userData.seeThrough
  if(!spare.has(mat))spare.set(mat,[])
  spare.get(mat).push(c)
}
const fadeable=o=>o.isMesh&&!o.isInstancedMesh&&(!o.isSkinnedMesh||o.userData.figure||o.userData.rolls)&&o.visible&&!Array.isArray(o.material)&&o.material&&!o.material.isShaderMaterial&&!(o.material.transparent&&o.material.opacity<.6)
const shown=o=>{for(let q=o;q;q=q.parent)if(q===outside)return q.visible;return true}
const attached=o=>{for(let q=o;q;q=q.parent)if(q===scene)return true;return false}
// The rays of this look: from the camera to points over the player (or the ride).
function aim(){
  const at=me.position,list=aims(kind,kind&&enclosed(kind)?bulk(kind):0,heights)
  eye.copy(camera.position);rayCount=0
  for(const h of list){
    const r=rays[rayCount],x=at.x-eye.x,y=at.y+h-eye.y,z=at.z-eye.z,l=Math.hypot(x,y,z)
    if(l<.3)continue
    r.way.set(x/l,y/l,z/l);r.far=l-margin(kind)
    r.ex=eye.x+r.way.x*r.far;r.ey=eye.y+r.way.y*r.far;r.ez=eye.z+r.way.z*r.far
    if(r.far>0)rayCount++
  }
  spread=far=0
  for(let j=0;j<rayCount;j++)far=Math.max(far,rays[j].far)
  for(let j=1;j<rayCount;j++)spread=Math.max(spread,Math.hypot(rays[j].ex-rays[0].ex,rays[j].ey-rays[0].ey,rays[j].ez-rays[0].ez))
}
// B1837: the rays run from one eye to points of one player: what is `spread` clear of the first is clear of them all.
const near=s=>{
  if(rayCount>1&&!touches(eye.x,eye.y,eye.z,rays[0].ex,rays[0].ey,rays[0].ez,s.center.x,s.center.y,s.center.z,s.radius+spread))return false
  for(let j=0;j<rayCount;j++){const r=rays[j];if(touches(eye.x,eye.y,eye.z,r.ex,r.ey,r.ez,s.center.x,s.center.y,s.center.z,s.radius))return true}
  return false
}
const back=new T.Matrix4(),inTheWay=t=>blocks(t,goal,kind)
let goal=0
// The exact test of one mesh shape at a world matrix: does a ray meet it before the player?
function meets(geometry,material,matrix){
  budget--;tested++
  if(plain(geometry,material)){
    back.copy(matrix).invert()
    for(let j=0;j<rayCount;j++){goal=rays[j].far+margin(kind);if(crosses(geometry,material.side,back.elements,eye,rays[j].way,inTheWay))return true}
    return false
  }
  probe.geometry=geometry;probe.material=material;probe.matrixWorld.copy(matrix)
  for(let j=0;j<rayCount;j++){
    const r=rays[j];rc.set(eye,r.way);rc.near=0;rc.far=r.far+margin(kind)
    hits.length=0;probe.raycast(rc,hits)
    for(const h of hits)if(blocks(h.distance,r.far+margin(kind),kind))return true
  }
  return false
}
// A thing's sphere, kept in its own frame (it may drive about) and put into the world here.
function sphereOf(o){
  let b=bounds.get(o)
  if(!b||b.n!==o.children.length){
    // A first sight costs a walk through the whole thing: MEASURE ms of them per look, the rest at the next ones. B1674: by
    // the clock, not 60 of them: on coming to a new square those took up to 11 ms of one picture.
    if(performance.now()>fresh)return false
    // B1730: a figure is left out before it is measured: every point of its skin took 24 ms. B1739: not a welded one
    // (a player, an officer), which knows its limbs' boxes.
    let skinned=false;o.traverse(q=>{if(q.isSkinnedMesh&&!q.userData.figure&&!q.userData.rolls||q.userData.walker)skinned=true})
    if(!skinned)box.setFromObject(o)
    b={n:o.children.length,skip:skinned||box.isEmpty(),x:0,y:0,z:0,r:0,wide:Infinity}
    if(!b.skip){
      box.getBoundingSphere(ball);inv.copy(o.matrixWorld).invert();ball.center.applyMatrix4(inv)
      b.x=ball.center.x;b.y=ball.center.y;b.z=ball.center.z;b.r=ball.radius/(o.matrixWorld.getMaxScaleOnAxis()||1)
      b.wide=wideOf(Math.hypot(b.x,b.y,b.z)+b.r,o.matrixWorld.getMaxScaleOnAxis())
    }
    bounds.set(o,b)
  }
  if(b.skip)return false
  ball.center.set(b.x,b.y,b.z).applyMatrix4(o.matrixWorld);ball.radius=b.r*o.matrixWorld.getMaxScaleOnAxis()
  return true
}
// Each instance's sphere in the world, worked out again only when the instances change.
function instSpheres(mesh){
  let c=instBounds.get(mesh)
  const v=mesh.instanceMatrix.version
  if(c&&c.v===v&&c.n===mesh.count&&c.at===mesh.matrixWorld.elements[12]+mesh.matrixWorld.elements[14])return c
  if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
  const g=mesh.geometry.boundingSphere,n=mesh.count
  if(!c||c.s.length<n*4)c={s:new Float32Array(Math.max(4,n*4)),v:0,n:0,at:0,x:0,y:0,z:0,r:0}
  box.makeEmpty()
  for(let i=0;i<n;i++){
    mesh.getMatrixAt(i,m);world.multiplyMatrices(mesh.matrixWorld,m)
    ball.center.copy(g.center).applyMatrix4(world);const r=g.radius*world.getMaxScaleOnAxis()
    c.s[i*4]=ball.center.x;c.s[i*4+1]=ball.center.y;c.s[i*4+2]=ball.center.z;c.s[i*4+3]=r
    if(r>0&&r<=partReach){box.expandByPoint(ball.center)}
  }
  if(box.isEmpty())c.r=-1
  else{box.getBoundingSphere(ball);c.x=ball.center.x;c.y=ball.center.y;c.z=ball.center.z;c.r=ball.radius+partReach}
  c.v=v;c.n=n;c.at=mesh.matrixWorld.elements[12]+mesh.matrixWorld.elements[14]
  instBounds.set(mesh,c)
  return c
}
function instances(mesh){
  if(!mesh.visible||!mesh.count||mesh.userData.distant||mesh.material?.transparent)return
  const c=instSpheres(mesh)
  if(c.r<0)return
  ball.center.set(c.x,c.y,c.z);ball.radius=c.r
  if(!near(ball))return
  for(let i=0;i<c.n&&budget>0;i++){
    const r=c.s[i*4+3]
    if(!(r>0)||r>partReach)continue
    ball.center.set(c.s[i*4],c.s[i*4+1],c.s[i*4+2]);ball.radius=r
    if(!near(ball))continue
    mesh.getMatrixAt(i,m);world.multiplyMatrices(mesh.matrixWorld,m)
    if(meets(mesh.geometry,mesh.material,world))fadeInstance(mesh,i,m)
  }
}
// B1739: a welded figure is tested limb by limb, each where its joint has it.
function limbsMeet(o){
  ball.copy(o.boundingSphere).applyMatrix4(o.matrixWorld)
  if(!near(ball))return false
  const g=o.geometry
  try{
    for(const {bone,from,count} of g.userData.limbs){g.setDrawRange(from,count);if(meets(g,o.material,o.skeleton.bones[bone].matrixWorld))return true}
  }finally{g.setDrawRange(0,Infinity)}
  return false
}
// Does any ray meet a mesh of this thing?
function unitMeets(o){
  checked.set(o,pass)
  stack.length=0;stack.push(o)
  while(stack.length&&budget>0){
    const q=stack.pop()
    if(!q.visible)continue
    for(const k of q.children)stack.push(k)
    if(!q.isMesh||q.isInstancedMesh||!q.geometry)continue
    if(q.userData.figure){if(limbsMeet(q)){stack.length=0;return true}continue}
    if(!q.geometry.boundingSphere)q.geometry.computeBoundingSphere()
    ball.copy(q.geometry.boundingSphere).applyMatrix4(q.matrixWorld)
    if(near(ball)&&meets(q.geometry,q.material,q.matrixWorld)){stack.length=0;return true}
  }
  stack.length=0
  return false
}
// B1982: whether a thing measured before is too far off for any ray by its place alone: nearly all of some 400, twenty times a second.
function beyond(o){
  const b=bounds.get(o)
  if(!b||b.n!==o.children.length)return false
  if(b.skip)return true
  const e=o.matrixWorld.elements
  return clear(e[12]-eye.x,e[13]-eye.y,e[14]-eye.z,b.wide,far)
}
function unit(o,depth){
  if(!o.visible)return
  if(o.isInstancedMesh){if(!o.userData.building)instances(o);return}
  if(beyond(o))return
  if(o===me||crewed.size&&crewed.has(o)||o===ghosts||o.userData.building||o.userData.aboard||o.isLight||o.isPoints||o.isLine||o.isSprite||!o.isMesh&&containers.has(o))return
  if(!sphereOf(o)||!near(ball)||checked.get(o)===pass)return // B1982: what is out of the way, nearly all of them, is not looked up in checked
  if(sizeOf(ball.radius)==='open'){
    if(depth<2&&!o.isMesh)for(const k of o.children)if(budget>0)unit(k,depth+1)
    return
  }
  if(unitMeets(o))fadeUnit(o)
}
function free(){for(const e of entries)if(!e.on)return e;return null}
function find(src,i){for(const e of entries)if(e.on&&e.src===src&&(!e.inst||e.i===i))return e;return null}
function fadeUnit(o){
  stack.length=0;stack.push(o);let n=0
  while(stack.length&&n<40){
    const q=stack.pop()
    for(const k of q.children)stack.push(k)
    if(!fadeable(q))continue
    const had=find(q,0)
    if(had){had.missed=0;had.seenAt=clock;n++;continue}
    const e=free(),c=e&&copyOf(q.material)
    if(!c)break
    Object.assign(e,{on:true,inst:false,src:q,i:0,unit:o,orig:q.material,mat:c,ghost:null,k:0,seenAt:clock,missed:0})
    c.opacity=c.userData.base;starting.push(e);n++
  }
  stack.length=0
}
// A stand-in for one instance: drawn see-through where the instance was, while the instance itself is put away.
// B1982: one with a colour of its own (tinted) never stands for one without: a colour is part of the program, and under WebGPU the
// material it had before could be asked for once more (gpu-patient.js), with no colour there to read: 'GLSL unknown name vColor'.
const kinds=[0,0]
function ghostFor(tinted){
  for(const g of stand)if(!g.userData.busy&&g.userData.tinted===tinted)return g
  if(kinds[+tinted]>=cap)return null
  kinds[+tinted]++
  const g=new T.InstancedMesh(probe.geometry,probe.material,1)
  g.userData.tinted=tinted;if(tinted)g.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3),3)
  g.matrixAutoUpdate=false;g.frustumCulled=false;g.visible=false
  stand.push(g);ghosts.add(g)
  return g
}
const color=new T.Color()
function hide(mesh,i,local){
  const a=mesh.instanceMatrix.array,o=i*16
  for(let j=0;j<16;j++)a[o+j]=j<12?0:local.elements[j]
  a[o+15]=1
  mesh.instanceMatrix.needsUpdate=true
}
function fadeInstance(mesh,i,local){
  const had=find(mesh,i)
  if(had){had.missed=0;had.seenAt=clock;return}
  const e=free(),g=e&&ghostFor(!!mesh.instanceColor),c=g&&copyOf(mesh.material)
  if(!c)return
  g.userData.busy=true;g.geometry=mesh.geometry;g.material=c
  g.matrix.copy(mesh.matrixWorld);g.matrixWorldNeedsUpdate=true;touched(g);g.setMatrixAt(0,local);g.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor){mesh.getColorAt(i,color);g.setColorAt(0,color);g.instanceColor.needsUpdate=true}
  g.castShadow=mesh.castShadow;g.receiveShadow=mesh.receiveShadow;g.customDepthMaterial=mesh.customDepthMaterial
  Object.assign(e,{on:true,inst:true,src:mesh,i,unit:null,orig:mesh.material,mat:c,ghost:g,k:0,seenAt:clock,missed:0})
  e.local.copy(local);c.opacity=c.userData.base
  starting.push(e)
}
// B1837: the things this look added: their see-through programs are made in the background, and each turns when ready.
function start(){
  if(!starting.length)return
  const pairs=starting.map(e=>[e.ghost||e.src,e.mat]),ready=isWebGPU(renderer)?readied(pairs):drawable(pairs)
  for(const e of starting)if(ready)e.ready=ready;else turn(e)
  starting.length=0
}
function turn(e){
  e.ready=null
  if(!e.inst){e.src.material=e.mat;return}
  e.ghost.visible=true;hide(e.src,e.i,e.local);e.ver=e.src.instanceMatrix.version
}
// Whether a thing that waits is still what it was: its material, or its instance in the same place of the list.
const same=e=>e.inst?e.src.material===e.orig&&[0,12,13,14].every(j=>e.src.instanceMatrix.array[e.i*16+j]===e.local.elements[j]):e.src.material===e.orig
// Another module may have moved the instances about (grove.js sorts trees by distance): find ours again.
function still(e){
  const mesh=e.src,a=mesh.instanceMatrix.array
  if(mesh.instanceMatrix.version===e.ver)return true
  const l=e.local.elements,at=i=>a[i*16]===0&&a[i*16+5]===0&&a[i*16+10]===0&&a[i*16+12]===l[12]&&a[i*16+13]===l[13]&&a[i*16+14]===l[14]
  if(!at(e.i)){
    let found=-1
    for(let i=0,n=a.length/16;i<n;i++)if(at(i)){found=i;break}
    if(found<0)return false
    e.i=found
  }
  e.ver=mesh.instanceMatrix.version
  return true
}
function drop(e,restore){
  if(e.inst){
    if(restore&&!e.ready&&attached(e.src)&&still(e)){e.src.setMatrixAt(e.i,e.local);e.src.instanceMatrix.needsUpdate=true}
    e.ghost.userData.busy=false;e.ghost.visible=false;e.ghost.material=probe.material
  }else if(e.src.material===e.mat&&restore)e.src.material=e.orig
  giveBack(e.mat)
  e.on=false;e.src=e.unit=e.orig=e.mat=e.ghost=e.ready=null
}
// One look along the rays: what is in the way now.
function look(){
  pass++;looked++;budget=cap
  for(const e of entries)if(e.on)e.missed++
  me=G.actors?.get('me')
  kind=p.ride||p.seat?.type||''
  // B1792: the car one rides along in is its driver's, and the others in it are no obstacle either: its roof, always
  // between the camera and a passenger, blinked see-through.
  crewed.clear()
  if(kind)for(const q of w?.others||[])if(together(q,p,net.id)){const o=G.actors.get(q.id);if(o)crewed.add(o)}
  if(p.seat?.roll){const o=G.rolled.get(p.seat.with)?.o;if(o)crewed.add(o)} // B1809: its driver jumped out
  // G.atTable (B2184): the camera looks at the billiard table one plays at, not at one's figure.
  if(off||!me||!looks({near:!me.visible||!!G.atTable,passenger:!!G.passenger,drone:copter.flying,bino:!!G.bino}))return
  aim()
  if(!rayCount)return
  // What is already faded is looked at first, and always, so it does not blink when there is much to test.
  budget=Infinity
  for(const e of entries){
    if(!e.on||!shown(e.src))continue
    if(e.inst){
      if(e.ready?!same(e):!still(e))continue
      world.multiplyMatrices(e.src.matrixWorld,e.local)
      if(meets(e.src.geometry,e.orig,world)){e.missed=0;e.seenAt=clock}
    }else if(checked.get(e.unit)!==pass&&unitMeets(e.unit))fadeUnit(e.unit)
  }
  budget=cap;fresh=performance.now()+MEASURE
  // B1941: in a room the city is put away, though its tiles still lie round the same coordinates: a hidden hoarding
  // of theirs must not get a stand-in in the room.
  if(town?.tiles&&outside.visible){
    for(const t of town.tiles.values()){
      if(t.g)containers.add(t.g)
      if(t.dynamic)containers.add(t.dynamic)
    }
    for(const t of town.tiles.values()){
      if(!t.g?.visible||Math.abs(t.x-eye.x)>170||Math.abs(t.z-eye.z)>170)continue
      for(const o of t.g.children)if(budget>0)unit(o,0)
      if(t.dynamic)for(const o of t.dynamic.children)if(budget>0&&!(o.position.y<BELOW))unit(o,0) // B1674: not who is off the map
    }
    if(town.root)for(const o of town.root.children)if(budget>0)unit(o,0)
  }
  for(const o of scene.children)if(budget>0&&o!==town?.root&&o.name!=='umbrella'&&(o.isGroup||o.type==='Object3D'))unit(o,0)
}
onFrame(600,dt=>{
  if(!ghosts.parent)scene.add(ghosts)
  clock+=dt
  if(due(wait,dt)){wait=0;look();start()}else wait+=dt
  for(const e of entries){
    if(!e.on)continue
    if(e.ready){
      if(!attached(e.src)||!same(e)||!wanted(clock-e.seenAt,e.missed)){drop(e,false);continue}
      if(!e.ready())continue
      turn(e)
    }
    if(!attached(e.src)||(e.inst?!still(e):e.src.material!==e.mat)){drop(e,false);continue}
    const want=wanted(clock-e.seenAt,e.missed)
    e.k=step(e.k,want,dt)
    if(!want&&e.k===0){drop(e,true);continue}
    e.mat.opacity=e.mat.userData.base*opacity(e.k)
    if(e.inst){e.ghost.matrix.copy(e.src.matrixWorld);e.ghost.matrixWorldNeedsUpdate=true;touched(e.ghost)}
  }
},{turn:true})
testApi({seeThrough:{
  get faded(){return entries.filter(e=>e.on).map(e=>({inst:e.inst,i:e.i,what:e.unit?.name||e.src.name||e.src.type,opacity:+e.mat.opacity.toFixed(3),k:+e.k.toFixed(3)}))},
  get looks(){return looked},set off(v){off=!!v},get off(){return off},
  raw:()=>entries.filter(e=>e.on).map(e=>({src:e.src,i:e.i,inst:e.inst,orig:e.orig})),get tested(){return tested},
  rays:()=>rays.slice(0,rayCount).map(r=>({far:r.far,x:r.ex,y:r.ey,z:r.ez}))
}})
