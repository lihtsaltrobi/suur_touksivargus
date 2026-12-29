// B1815: the mesh of a vehicle with its doors open: its body with the doorways and the saloon cut out (doorway-rules.js)
// and the inside seen through them, all in one, so a standing vehicle is no draw more than a driving one. Made when
// doors of that kind first open and shared by all.
import * as T from './vendor/three.module.min.js'
import {cutting} from './doorway-rules.js'
import {begin,late,finish} from './build-steps.js'
import {ROOM,LIT} from './car-shine-rules.js'
import {split} from './pieces.js'

const cube=new T.BoxGeometry().toNonIndexed(),tube=new T.CylinderGeometry(.5,.5,1,6).toNonIndexed(),made=new Map()
const P=new T.Vector3(),K=new T.Color(),turn=new T.Matrix3(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
// The saloon is in the body's own shadow, so its colours are laid on brighter, tops more than undersides; the red also
// carries its kind (car-shine-rules.js ROOM: glows by its own colour from dusk on), so the saloon is lit at night. B1821:
// it had the tail lamps' kind, which since B1772 darkens what is not a lens.
export const shade=(ny,y,floor,ceil)=>.8+.3*Math.max(0,ny)-.15*Math.max(0,-ny)+.2*Math.max(0,Math.min(1,(y-floor)/(ceil-floor)))
export function opened(key,shut,plan){
  if(!made.has(key)){finish(jobs.get(key)||opening(key,shut,plan));jobs.delete(key)}
  return made.get(key)
}
// B1982: the first of a kind to open its doors held a picture up for some 25 ms. Now the shape is begun when the first
// one of its kind is made, far off, a step a picture (ahead()); whoever needs it sooner has the rest at once. A bus of the timetable
// (doorsOn, patient) that comes into view with its doors open already waits for it instead, shut, for half a second at the most:
// it is the next one made then. asked: who waits for which.
const jobs=new Map(),asked=new Map()
export const foresee=(key,shut,plan)=>{if(!made.has(key)&&!jobs.has(key))jobs.set(key,opening(key,shut,plan))}
export function ahead(){
  const key=asked.keys().next().value??jobs.keys().next().value,job=jobs.get(key)
  if(job){begin();if(job.next().done)jobs.delete(key)}
  if(asked.has(key)&&!jobs.has(key)){const all=asked.get(key);asked.delete(key);for(const show of all)show()}
}
function* opening(key,shut,plan){
  const flat=shut.index?shut.toNonIndexed():shut,{holes,parts,panes,floor,ceil,axis=0,spare}=plan(),whole=flat.attributes.position.array,colour=flat.attributes.color.array
  // B1821: the wheels go along whole and first, so that near by they are still told apart from the body (parts.js).
  const own=shut.userData.pieces||[],at=[],tint=[],rest=[[],[]],pieces=[];let done=0
  // Lots of corners at a time, in a function of its own: a loop with numbers is slow in a function that pauses.
  const some=(from,to,to0,to1)=>{for(let i=from;i<to;i++){to0.push(whole[i]);to1.push(colour[i])}},lot=6000
  const copy=function*(from,to,to0,to1){for(let i=from;i<to;i+=lot){if(late())yield;some(i,Math.min(to,i+lot),to0,to1)}}
  const body=function*(to){yield* copy(done*3,to*3,rest[0],rest[1]);done=to}
  if(late())yield
  for(const q of own){yield* body(q.from);pieces.push({...q,from:at.length/3});yield* copy(q.from*3,(q.from+q.count)*3,at,tint);done=q.from+q.count}
  yield* body(whole.length/3)
  yield
  const left=yield* cutting(rest[0],rest[1],holes,panes,axis,spare);if(late())yield;for(const v of left.at)at.push(v);for(const v of left.tint)tint.push(v)
  for(const o of parts){
    if(late())yield
    const {position,normal}=(o.s==='tube'?tube:cube).attributes
    m.compose(P.set(o.x,o.y,o.z),q.setFromEuler(e.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')),new T.Vector3(o.w,o.h,o.d));turn.getNormalMatrix(m);K.set(o.c)
    for(let i=0;i<position.count;i+=3){
      const ny=P.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize().y
      for(let j=i;j<i+3;j++){
        P.fromBufferAttribute(position,j).applyMatrix4(m);at.push(P.x,P.y,P.z)
        const k=o.glow?1.6:o.inside?shade(ny,P.y,floor,ceil)*(Math.max(K.r,K.g,K.b)>.55?.68:1):1 // pale walls would burn out under the lamps
        tint.push(Math.min(1.9,K.r*k)+(o.inside?2*ROOM:o.pane?2*LIT:0),K.g*k,K.b*k)
      }
    }
  }
  yield
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(at,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  if(pieces.length)geo.userData.pieces=pieces
  if(shut.userData.lamps)geo.userData.lamps=true
  yield
  geo.computeVertexNormals();if(late())yield;geo.computeBoundingSphere();made.set(key,geo);return geo
}
// B1821: another shape for a mesh that parts.js may have parted into its body and its wheels near by: then only the body
// changes. Before, the vehicle got a second set of wheels, which stood still, whenever its doors opened beside one.
export function reshape(mesh,geo){
  if(!mesh.userData.whole){mesh.geometry=geo;return}
  mesh.userData.whole=geo;mesh.geometry=geo.userData.pieces?split(geo,mesh.userData.dry).rest:geo
}
// The mesh takes the open shape or its own again. One mesh all the time: whoever hides it (buswalk.js) hides both.
// far: the plainer shapes for afar (transit-model.js); .distance(d) picks one, with some way between coming and going.
export const steps=[75,170],shutFrom=130
export function doorsOn(mesh,key,plan,far=[]){
  const shut=mesh.geometry;foresee(key,shut,plan)
  let open=false,lod=0,wide=true,calm=false
  const show=()=>{
    let wants=open&&wide
    if(wants&&calm&&!made.has(key)){foresee(key,shut,plan);if(!asked.has(key))asked.set(key,new Set());asked.get(key).add(show);wants=false}
    reshape(mesh,wants?opened(key,shut,plan):far[lod-1]||shut)
  }
  // patient: the shape may come some pictures later (ahead()).
  const doors=(on,patient=false)=>{calm=patient;if(on!==open){open=on;show()}}
  doors.distance=d=>{
    const was=lod,see=wide
    while(lod<far.length&&d>steps[lod]*1.06)lod++
    while(lod>0&&d<steps[lod-1])lod--
    wide=!far.length||d<shutFrom*(see?1.06:1)
    if(was!==lod||see!==wide)show()
  }
  return doors
}
