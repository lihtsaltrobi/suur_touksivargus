// B1783: the bent copies of the cars' baked bodies (dent-rules.js says where each point goes). One is made for a body in
// one paint and one set of dents, and shared by every such car; it is drawn like the whole one, with the same material
// in the same one draw. A mesh that shows one holds it (userData.dent) until prims-art.js dispose() lets go of it.
import {T} from './prims-art.js'
import {bend,crooked,measure} from './dent-rules.js'
import {bentBody} from './dent-shape-rules.js'
import {dents} from './tile-pool.js'
import {begin,finish} from './build-steps.js'

const made=new Map(),sizes=new WeakMap(),named=new Map()
export const most=48 // copies kept
export const kept=()=>made
export const knownSize=geo=>sizes.get(geo)
// as: that of the body it was cut from (car-doors.js).
export function sizeOf(geo,as){
  if(as)sizes.set(geo,as)
  if(!sizes.has(geo))sizes.set(geo,measure(geo.attributes.position.array,geo.attributes.color.array,geo.userData.pieces))
  return sizes.get(geo)
}
const spot=new T.Vector3(),turn=new T.Quaternion(),lean=new T.Euler(),m4=new T.Matrix4(),back=new T.Matrix4(),p=[0,0,0]
// What dent-shape-rules.js bentBody() needs of a geometry of its own corners (no index).
function jobOf(geo,size,crush,burnt){
  const names=['position',...Object.keys(geo.attributes).filter(n=>n!=='position')],askew=crooked(crush),pieces=geo.userData.pieces||[]
  const moves=pieces.map(q=>{
    const e=q.matrix.elements
    spot.set(e[12],e[13],e[14]);m4.identity()
    if(q.kind==='wheel'){
      if(!askew||!q.front||Math.sign(spot.x)!==askew[0])return null
      turn.setFromEuler(lean.set(0,askew[1],askew[2]));m4.makeRotationFromQuaternion(turn).setPosition(spot).multiply(back.makeTranslation(-spot.x,-spot.y,-spot.z))
    }else{bend(spot.x,spot.y,spot.z,size,crush,p);m4.makeTranslation(p[0]-spot.x,p[1]-spot.y,p[2]-spot.z)}
    return m4.toArray()
  })
  return {names,sizes:names.map(n=>geo.attributes[n].itemSize),arrays:names.map(n=>geo.attributes[n].array),pieces:pieces.map(q=>({from:q.from,count:q.count})),moves,size,crush,burnt}
}
// The bent copy of a geometry, or itself when nothing of it moves. burnt: a wreck's.
function geometryOf(geo,{names,sizes,moves},out){
  if(out.same)return geo
  const made=new T.BufferGeometry(),pieces=geo.userData.pieces||[]
  out.arrays.forEach((a,i)=>made.setAttribute(names[i]||'normal',new T.BufferAttribute(a,sizes[i]||3)))
  made.userData={...geo.userData,...pieces.length&&{pieces:pieces.map((q,i)=>({...q,from:out.from[i],...moves[i]&&{matrix:m4.fromArray(moves[i]).clone().multiply(q.matrix)}}))}};delete made.userData.lite
  return made
}
function* shape(geo,size,crush,burnt){const job=jobOf(geo,size,crush,burnt);return geometryOf(geo,job,yield* bentBody(job))}
export {shape as bentShape}
// The same from a tile worker; 'wait' while it is at it.
function* sent(geo,size,crush,burnt){
  const job=jobOf(geo,size,crush,burnt),work=yield* dents(job)
  while(!work.done&&performance.now()<work.late)yield 'wait'
  return geometryOf(geo,job,work.data||(yield* bentBody(job)))
}
// B1732: a copy that is asked for is made at once, or, once the game runs bending() each frame, in steps: meanwhile the
// car shows the dents it had (stand: a copy of the same body with none it will not have), or none.
const jobs=[]
let gradual=false
function copy(geo,size,crush,burnt){
  const key=geo.id+':'+crush+(burnt?'w':'')
  let q=made.get(key)
  if(q)made.delete(key)
  else if(!gradual)q={base:geo,geometry:finish(shape(geo,size,crush,burnt)),users:0,crush,burnt}
  else{
    let stand=null
    for(const o of made.values())if(o.base===geo&&!o.job&&!o.burnt&&o.crush.every((v,i)=>v<=crush[i]))stand=o
    if(stand)stand.users++
    q={base:geo,geometry:stand?stand.geometry:geo,users:0,crush,burnt,key,stand,job:sent(geo,size,crush,burnt),wait:[]}
    jobs.push(q)
  }
  made.set(key,q) // the last one used is the last of the list
  if(made.size>most)for(const [k,o] of made){
    if(made.size<=most)break
    if(o.users||o===q)continue
    made.delete(k)
    if(o.job)leave(o) // nobody waits for it any more
    else if(o.geometry!==o.base)o.geometry.dispose()
  }
  return q
}
function leave(q){q.job=null;if(q.stand)q.stand.users--;q.stand=null;q.wait=[];const i=jobs.indexOf(q);if(i>=0)jobs.splice(i,1)}
// The copies in the making, some ms a frame (parts.js), the first asked for first.
export function bending(ms){
  gradual=true
  const end=performance.now()+ms
  // B1982: one a worker is at is only asked after, once a picture.
  for(let at=0;at<jobs.length&&performance.now()<end;){
    const q=jobs[at];begin();const {done,value}=q.job.next();if(!done){if(value==='wait')at++;continue}
    const {wait}=q;q.geometry=value;leave(q)
    for(const {m,o} of wait)if(m.userData.dent===q){
      m.userData.ajar?.away();put(m,value)
      if(o)o.userData.bent=(o.userData.bent||0)+1
    }
  }
  return jobs.length
}
// B2127: the copies of a body that is let go and that nobody wears.
export function forgetBent(type){for(const [k,q] of made)if(!q.users&&q.base.userData.body===type){made.delete(k);if(q.job)leave(q);else if(q.geometry!==q.base)q.geometry.dispose()}}
export const atOnce=()=>{gradual=false} // for tests
export function release(m){const q=m.userData.dent;if(q){q.users--;delete m.userData.dent}}
// Shows the mesh with these dents (null: whole again). parts.js keeps the whole shape of one it has taken apart in
// userData.whole; it does that again when o.userData.bent changes.
// o: the vehicle whose body it is.
function put(m,geo){if(m.userData.whole?.isBufferGeometry)m.userData.whole=geo;else m.geometry=geo}
function show(m,size,crush,burnt,o=null){
  m.userData.ajar?.away() // B2449: its open doors are cut anew
  const apart=m.userData.whole?.isBufferGeometry,geo=m.userData.dent?.base||(apart?m.userData.whole:m.geometry)
  release(m)
  let now=geo
  if(crush){const q=copy(geo,size,crush,burnt);q.users++;m.userData.dent=q;now=q.geometry;if(q.job)q.wait.push({m,o})}
  put(m,now)
}
const bodyOf=o=>{let body=null;o.traverse(m=>{if(!body&&m.isMesh&&!m.userData.leaf&&(m.userData.dent||m.geometry.attributes.color&&(m.geometry.userData.pieces||m.userData.whole?.isBufferGeometry)))body=m});return body}
// The dents of a vehicle just made (vehicles-art.js), name: its body's. Answers whether it has a body to bend.
export function dent(o,name,crush,burnt=false){
  const m=bodyOf(o);if(!m)return false
  m.userData.ajar?.away()
  const size=sizeOf(m.userData.dent?.base||(m.userData.whole?.isBufferGeometry?m.userData.whole:m.geometry));if(name)named.set(name,size)
  show(m,size,crush,burnt,o)
  o.userData.dents=crush?{size,crush,burnt}:null;o.userData.bent=(o.userData.bent||0)+1
  return true
}
// B2127: another body for a vehicle that stood in with was's (the real one has come), bent as it was. False: it has another by now.
export function changeBody(o,m,was,geo){
  m.userData.ajar?.away()
  const apart=m.userData.whole?.isBufferGeometry,q=o.userData.dents
  if((m.userData.dent?.base||(apart?m.userData.whole:m.geometry))!==was)return false
  release(m);put(m,geo);m.userData.model=geo;o.userData.bent=(o.userData.bent||0)+1
  if(q)show(m,q.size=sizeOf(geo),q.crush,q.burnt,o)
  return true
}
// What lies on the body and moves with it (a wordmark on the doors, a taxi's checks): each mesh in the body's own frame.
const still=o=>o.position.lengthSq()===0
export function dentTrim(o){ // after dent()
  const q=o.userData.dents,trims=[]
  if(q)o.traverse(m=>{if(m.isMesh&&!m.userData.rolls&&!m.userData.dent&&!m.geometry.index&&still(m)&&still(m.parent))trims.push(m)})
  for(const m of trims)show(m,q.size,q.crush,q.burnt)
  return o
}
// The dents of an actor: its own, or those of the vehicle it holds.
export function dentsOf(o){
  if(o.userData.dents)return o.userData.dents
  for(const c of o.children)if(c.userData.dents)return c.userData.dents
  return null
}
// Whole again, the body and what lies on it.
export function undent(o){bodyOf(o)?.userData.ajar?.away();o.traverse(m=>{if(m.userData.dent)show(m,null,null)});o.userData.dents=null;o.userData.bent=(o.userData.bent||0)+1}
// The leaf of a door that opens (acts.js), built shut in the car's frame root, bent like the flank it lies on; name: the
// body's. Its shapes are its own from then on.
export function dentLeaf(root,name,crush){
  const size=named.get(name);if(!size||!crush||!crush[2]&&!crush[3])return
  root.updateWorldMatrix(true,true);back.copy(root.matrixWorld).invert()
  root.traverse(m=>{
    if(!m.isMesh)return
    const to=new T.Matrix4().multiplyMatrices(back,m.matrixWorld),flat=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(to)
    flat.userData={}
    const bent=finish(shape(flat,size,crush,false));if(bent===flat)return
    m.geometry=bent.applyMatrix4(to.invert());m.userData.tileGeometry=true
  })
}
