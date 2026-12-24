// B1783: the bent copies of the cars' baked bodies (dent-rules.js says where each point goes). One is made for a body in
// one paint and one set of dents, and shared by every such car; it is drawn like the whole one, with the same material
// in the same one draw. A mesh that shows one holds it (userData.dent) until prims-art.js dispose() lets go of it.
import {T} from './prims-art.js'
import {PLAIN,PAINT,GLASS,HEAD,TAIL} from './car-shine-rules.js'
import {bend,reached,scraped,crooked,measure,folds,proud,zoneOf,flank} from './dent-rules.js'
import {begin,late,finish} from './build-steps.js'

const made=new Map(),sizes=new WeakMap(),named=new Map()
export const most=48 // copies kept
export const kept=()=>made
export function sizeOf(geo){
  if(!sizes.has(geo))sizes.set(geo,measure(geo.attributes.position.array,geo.attributes.color.array,geo.userData.pieces))
  return sizes.get(geo)
}
// A list of numbers that grows, the corners of a mesh one after the other (every attribute of one side by side).
class Corners{
  constructor(n){this.v=new Float32Array(n);this.n=0}
  room(n){if(this.n+n>this.v.length){const w=new Float32Array((this.n+n)*2);w.set(this.v.subarray(0,this.n));this.v=w}}
  add(a){this.room(a.length);this.v.set(a,this.n);this.n+=a.length}
  one(a){this.room(a.length);const v=this.v;let n=this.n;for(let i=0;i<a.length;i++)v[n++]=a[i];this.n=n}
}
const lens=red=>{const kind=Math.floor(red/2);return kind===HEAD||kind===TAIL}
// Cuts the triangles of from..to (corners of v, wide numbers each) that a hit reaches along the folds and then until no
// edge is longer than size.edge. Whether and where an edge is cut depends on its two ends alone, so the triangles on both
// sides of it are cut at the same point and nothing tears. red: where in a corner the colour is, or -1.
function* cut(v,wide,red,from,to,size,crush,out){
  const lines=folds(size,crush),sides=[0,1,2,3].filter(e=>crush[e])
  const point=(p,q,t)=>{const m=new Array(wide);for(let k=0;k<wide;k++)m[k]=between(p,q,t,k);return m}
  const between=(p,q,t,k)=>{
    const a=p[k],b=q[k]
    // A lens keeps its place in whole steps of 2 in the green and blue (lensCorners).
    if(red>=0&&(k===red+1||k===red+2)&&lens(p[red])){const i=Math.floor(a/2),j=Math.floor(b/2);return a-2*i+2*Math.round(i+(j-i)*t)}
    return a+(b-a)*t
  }
  const before=(p,q)=>p[0]!==q[0]?p[0]<q[0]:p[1]!==q[1]?p[1]<q[1]:p[2]<q[2]
  const crossing=(p,q,[a,b,c,d,e])=>{
    if(before(q,p)){const o=p;p=q;q=o}
    const i=a*p[0]+b*p[1]+c*p[2]-d,j=a*q[0]+b*q[1]+c*q[2]-d
    if(Math.abs(i)<.004||Math.abs(j)<.004||i<0===j<0)return null
    const m=point(p,q,i/(i-j))
    return reached(m[0],m[1],m[2],m[0],m[1],m[2],size,e)?m:null
  }
  const long=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2>size.edge*size.edge&&sides.some(e=>reached(p[0],p[1],p[2],q[0],q[1],q[2],size,e))
  const half=(p,q)=>long(p,q)?before(p,q)?point(p,q,.5):point(q,p,.5):null
  // The triangle in up to four, its edges cut at x (a-b), y (b-c) and z (c-a).
  const split=(a,b,c,x,y,z,to)=>{
    if(x&&y&&z)to(a,x,z),to(x,b,y),to(z,y,c),to(x,y,z)
    else if(x&&y)to(x,b,y),to(a,x,y),to(a,y,c)
    else if(y&&z)to(y,c,z),to(b,y,z),to(b,z,a)
    else if(z&&x)to(z,a,x),to(c,z,x),to(c,x,b)
    else if(x)to(a,x,c),to(x,b,c)
    else if(y)to(b,y,a),to(y,c,a)
    else to(c,z,b),to(z,a,b)
  }
  const small=(a,b,c,n)=>{
    const x=n<7&&half(a,b),y=n<7&&half(b,c),z=n<7&&half(c,a)
    if(x||y||z)split(a,b,c,x,y,z,(p,q,r)=>small(p,q,r,n+1))
    else out.one(a),out.one(b),out.one(c)
  }
  const fold=(a,b,c,n)=>{
    for(;n<lines.length;n++){
      const x=crossing(a,b,lines[n]),y=crossing(b,c,lines[n]),z=crossing(c,a,lines[n])
      if(x||y||z){split(a,b,c,x,y,z,(p,q,r)=>fold(p,q,r,n+1));return}
    }
    small(a,b,c,0)
  }
  const corner=i=>{const m=new Array(wide);for(let k=0,j=i*wide;k<wide;k++)m[k]=v[j+k];return m}
  // Most triangles here are small and lie between the folds: they stay as they are.
  const flat=new Float64Array(lines.flatMap(l=>l.slice(0,4))),far=size.edge*size.edge
  const apart=(p,q)=>(v[p]-v[q])**2+(v[p+1]-v[q+1])**2+(v[p+2]-v[q+2])**2>far
  const cuts=(a,b,c)=>{
    if(apart(a,b)||apart(b,c)||apart(c,a))return true
    for(let i=0;i<flat.length;i+=4){
      const x=flat[i],y=flat[i+1],z=flat[i+2],d=flat[i+3],p=x*v[a]+y*v[a+1]+z*v[a+2]-d,q=x*v[b]+y*v[b+1]+z*v[b+2]-d,r=x*v[c]+y*v[c+1]+z*v[c+2]-d
      if((p<-.004||q<-.004||r<-.004)&&(p>.004||q>.004||r>.004))return true
    }
    return false
  }
  let whole=from
  for(let i=from;i<to;i+=3){
    if(late())yield
    const a=i*wide,b=a+wide,c=b+wide
    if(!sides.some(e=>reached(Math.min(v[a],v[b],v[c]),Math.min(v[a+1],v[b+1],v[c+1]),Math.min(v[a+2],v[b+2],v[c+2]),Math.max(v[a],v[b],v[c]),Math.max(v[a+1],v[b+1],v[c+1]),Math.max(v[a+2],v[b+2],v[c+2]),size,e)))continue
    if(!cuts(a,b,c))continue
    out.add(v.subarray(whole*wide,a));whole=i+3
    fold(corner(i),corner(i+1),corner(i+2),0)
  }
  out.add(v.subarray(whole*wide,to*wide))
}
const metal=[.33,.34,.36],spot=new T.Vector3(),turn=new T.Quaternion(),lean=new T.Euler(),m4=new T.Matrix4(),back=new T.Matrix4()
// The bent copy of a geometry of its own corners (no index), or itself when nothing of it moves. burnt: a wreck's.
// B1732: in steps (build-steps.js), some 45 ms in all for a car.
function* shape(geo,size,crush,burnt){
  const names=['position',...Object.keys(geo.attributes).filter(n=>n!=='position')],count=geo.attributes.position.count
  const at={};let wide=0
  for(const n of names){at[n]=wide;wide+=geo.attributes[n].itemSize}
  const all=new Float32Array(count*wide),out=new Corners(count*wide*1.4|0),red=at.color??-1
  for(const n of names){if(late())yield;const {array,itemSize:k}=geo.attributes[n];for(let i=0,j=at[n],m=0;i<count;i++,j+=wide)for(let q=0;q<k;q++)all[j+q]=array[m++]}
  const pieces=geo.userData.pieces||[],kept=[],body=[]
  let next=0
  const solid=function*(to){if(to>next){const from=out.n/wide;yield* cut(all,wide,red,next,to,size,crush,out);body.push([from,out.n/wide])}}
  for(const q of pieces){
    yield* solid(q.from);next=q.from+q.count
    kept.push({...q,from:out.n/wide});out.add(all.subarray(q.from*wide,next*wide))
  }
  yield* solid(count)
  const v=out.v,total=out.n/wide,p=[0,0,0],pos=new Float32Array(total*3)
  for(let i=0;i<total;i++)for(let k=0;k<3;k++)pos[i*3+k]=v[i*wide+k]
  let moved=false
  // Some six corners share a place: where it goes is worked out once (known: place + 1 by a hash of it, moves: there).
  const known=new Int32Array(1<<16),bits=new Int32Array(pos.buffer),moves=[],from3=[]
  const place=(at,i,over)=>{
    const a=bits[i],b=bits[i+1],c=bits[i+2]
    let h=Math.imul(a^Math.imul(b,0x9e3779b1)^Math.imul(c,0x85ebca6b),0xc2b2ae35)+(over?1:0);h=(h^h>>>15)&65535
    for(;known[h];h=h+1&65535){
      const n=(known[h]-1)*4
      if(from3[n]===a&&from3[n+1]===b&&from3[n+2]===c&&from3[n+3]===over){p[0]=moves[n];p[1]=moves[n+1];p[2]=moves[n+2];return}
    }
    from3.push(a,b,c,over)
    bend(at[i],at[i+1],at[i+2],size,crush,p);if(over)proud(at[i],at[i+1],at[i+2],size,crush,p)
    if(moves.push(p[0],p[1],p[2],0)<200000)known[h]=moves.length/4
  }
  // Along the car, what the dents leave alone.
  const nose=crush[0]?size.front+zoneOf(size,false).deep:-Infinity,tail=crush[1]?size.rear-zoneOf(size,true).deep:Infinity,{mid:door,half:reach}=flank(size)
  const calm=z=>z>=nose&&z<=tail&&(!crush[2]&&!crush[3]||Math.abs(z-door)>=reach)
  for(const [from,to] of body){
    if(red>=0)for(let i=from;i<to;i+=3){
      if(i%96===0&&late())yield
      if(!burnt&&calm(pos[i*3+2]))continue
      const mid=k=>(pos[i*3+k]+pos[i*3+3+k]+pos[i*3+6+k])/3,kind=Math.floor(v[i*wide+red]/2),paint=kind===PAINT
      if(!burnt&&!paint)continue
      const x=mid(0),y=mid(1),z=mid(2),bare=paint&&scraped(x,y,z,size,crush),black=burnt&&(kind<HEAD||paint)?.3+.25*Math.abs(Math.sin(x*3.1+z*2.3+y)):1
      if(bare||black<1)for(let k=0;k<3;k++)for(let c=0;c<3;c++){
        const j=(i+k)*wide+red+c,more=c?0:2*kind,own=v[j]-more;v[j]=(bare?own+(metal[c]-own)*.75:own)*black+more
      }
    }
    for(let i=from*3;i<to*3;i+=3){
      if(i%96===0&&late())yield
      if(calm(pos[i+2]))continue
      const kind=red>=0?Math.floor(v[i/3*wide+red]/2):PLAIN
      place(pos,i,kind!==PAINT)
      if(!moved&&(Math.abs(p[0]-pos[i])>1e-6||Math.abs(p[1]-pos[i+1])>1e-6||Math.abs(p[2]-pos[i+2])>1e-6))moved=true
      pos[i]=p[0];pos[i+1]=p[1];pos[i+2]=p[2]
    }
  }
  if(!moved&&!burnt)return geo
  if(late())yield
  const askew=crooked(crush)
  kept.forEach(q=>{
    // A wheel or a wiper goes as one with the place it sits at.
    const e=q.matrix.elements
    spot.set(e[12],e[13],e[14]);m4.identity()
    if(q.kind==='wheel'){
      if(!askew||!q.front||Math.sign(spot.x)!==askew[0])return
      turn.setFromEuler(lean.set(0,askew[1],askew[2]));m4.makeRotationFromQuaternion(turn).setPosition(spot).multiply(back.makeTranslation(-spot.x,-spot.y,-spot.z))
    }else{bend(spot.x,spot.y,spot.z,size,crush,p);m4.makeTranslation(p[0]-spot.x,p[1]-spot.y,p[2]-spot.z)}
    q.matrix=m4.clone().multiply(q.matrix)
    for(let i=q.from*3;i<(q.from+q.count)*3;i+=3)spot.fromArray(pos,i).applyMatrix4(m4).toArray(pos,i)
  })
  const made=new T.BufferGeometry()
  for(const n of names){
    const k=geo.attributes[n].itemSize,to=n==='position'?pos:new Float32Array(total*k)
    if(n!=='position'&&n!=='normal')for(let i=0,j=at[n],m=0;i<total;i++,j+=wide)for(let q=0;q<k;q++)to[m++]=v[j+q]
    made.setAttribute(n,new T.BufferAttribute(to,k))
    if(late())yield
  }
  // The faces' new directions; a pane keeps its old one, by which a broken one is told (car-shine.js brokenVertex).
  made.computeVertexNormals()
  if(red>=0&&'normal' in at){const to=made.attributes.normal.array;for(let i=0;i<total;i++)if(Math.floor(v[i*wide+red]/2)===GLASS)for(let q=0;q<3;q++)to[i*3+q]=v[i*wide+at.normal+q]}
  made.userData={...geo.userData,...pieces.length&&{pieces:kept}};delete made.userData.lite
  return made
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
    q={base:geo,geometry:stand?stand.geometry:geo,users:0,crush,burnt,key,stand,job:shape(geo,size,crush,burnt),wait:[]}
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
  while(jobs.length&&performance.now()<end){
    const q=jobs[0];begin();const {done,value}=q.job.next();if(!done)continue
    const {wait}=q;q.geometry=value;leave(q)
    for(const {m,o} of wait)if(m.userData.dent===q){
      put(m,value)
      if(o)o.userData.bent=(o.userData.bent||0)+1
    }
  }
  return jobs.length
}
export const atOnce=()=>{gradual=false} // for tests
export function release(m){const q=m.userData.dent;if(q){q.users--;delete m.userData.dent}}
// Shows the mesh with these dents (null: whole again). parts.js keeps the whole shape of one it has taken apart in
// userData.whole; it does that again when o.userData.bent changes.
// o: the vehicle whose body it is.
function put(m,geo){if(m.userData.whole?.isBufferGeometry)m.userData.whole=geo;else m.geometry=geo}
function show(m,size,crush,burnt,o=null){
  const apart=m.userData.whole?.isBufferGeometry,geo=m.userData.dent?.base||(apart?m.userData.whole:m.geometry)
  release(m)
  let now=geo
  if(crush){const q=copy(geo,size,crush,burnt);q.users++;m.userData.dent=q;now=q.geometry;if(q.job)q.wait.push({m,o})}
  put(m,now)
}
const bodyOf=o=>{let body=null;o.traverse(m=>{if(!body&&m.isMesh&&(m.userData.dent||m.geometry.attributes.color&&(m.geometry.userData.pieces||m.userData.whole?.isBufferGeometry)))body=m});return body}
// The dents of a vehicle just made (vehicles-art.js), name: its body's. Answers whether it has a body to bend.
export function dent(o,name,crush,burnt=false){
  const m=bodyOf(o);if(!m)return false
  const size=sizeOf(m.userData.dent?.base||(m.userData.whole?.isBufferGeometry?m.userData.whole:m.geometry));if(name)named.set(name,size)
  show(m,size,crush,burnt,o)
  o.userData.dents=crush?{size,crush,burnt}:null;o.userData.bent=(o.userData.bent||0)+1
  return true
}
// What lies on the body and moves with it (a wordmark on the doors, a taxi's checks): each mesh in the body's own frame.
const still=o=>o.position.lengthSq()===0
export function dentTrim(o){ // after dent()
  const q=o.userData.dents,trims=[]
  if(q)o.traverse(m=>{if(m.isMesh&&!m.userData.dent&&!m.geometry.index&&still(m)&&still(m.parent))trims.push(m)})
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
export function undent(o){o.traverse(m=>{if(m.userData.dent)show(m,null,null)});o.userData.dents=null;o.userData.bent=(o.userData.bent||0)+1}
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
