// tuum-join.js (B2302, docs/tuum-maailm.md): the core joins the small things of a tile into a few meshes (tuum/src/join.rs), off the game's thread
// where it can. The page only writes down where each part is; the numbers that come back are those batching() of prims-art.js makes, to the last
// bit, and so are the meshes, their order and what each thing knows of its parts. city.js and facade-kits.js use it where the core is on.
import {T,batching,shapeOf,gathered,seedIn,mergeSigns,street} from './prims-art.js'
import {bytes,looks,dropsOf,furniture,joined} from './street-model.js'
import {THINGS} from './grime-rules.js'
import {most as usual} from './batch-rules.js'
import {late} from './build-steps.js'
import {fromNative,fromWasm,tiles} from './tuum.js'

// As in join.rs: f64 and u32 of a part, f64 of the rules, u32 of a mesh, f64 of its bounds, u32 of a part's stretches, f64 of a part of a wall.
const ROW=21,MARK=4,RULES=21,MESH=14,BOUNDS=8,STRETCH=11,KIT=27,NONE=2**32-1
const MODEL=1,APART=2,CASTS=1,GLASS=2,PINNED=4,LIT=4 // LIT: the lit box's number in prims-art.js
const LISTS=[Float64Array,Uint32Array,Float64Array,Uint32Array,Float64Array,Uint32Array,Uint32Array,Uint32Array]
// left: the times the page did it after all. off: whether the page does it from now on, to compare.
export const stats={jobs:0,parts:0,left:0,get off(){return !tiles.on},set off(v){tiles.on=!v}}
// A core that failed is not asked again: a panic in WebAssembly leaves its memory as it was in the middle of something. Told once.
const broken=new WeakSet();let told=false
function failed(core,e){
  stats.left++;if(!(e instanceof Refused))broken.add(core)
  if(!told){told=true;console.warn('tuum-join: the core left a tile to the page:',e)}
}
class Refused extends Error{} // its numbers do not fit together: only this job is not for the core

// The core for this work, on the page or in a tile worker. In WebAssembly one of its own: the page's holds the places of what moves
// (tuum-scene.js), whose windows would all have to be made again whenever a tile needs more memory.
let asked=null
export const joiner=()=>asked||=(async()=>{
  try{
    if(globalThis.__tuum)return usable(fromNative(globalThis.__tuum))
    if(typeof WebAssembly!=='object')return null
    const r=await fetch(new URL('./tuum/tuum.wasm',import.meta.url));if(!r.ok)return null
    return usable(await fromWasm(await r.arrayBuffer()))
  }catch(e){console.warn('tuum-join:',e.message||e);return null}
})()
export const usable=core=>core?.calls.join_new?core:null

// The shapes the core knows, each told of once: {at, of: shape -> its number}.
const books=new WeakMap()
const bookOf=core=>{let b=books.get(core);if(!b)books.set(core,b={at:core.calls.join_new(),of:new Map()});return b}
const count=l=>l?l.length:0
function tell(core,key,{pos,way,index,areas=null,feet=null,cast=0,castFaces=0,flags=0}){
  const book=bookOf(core),had=book.of.get(key)
  if(had!==undefined)return had
  const n=pos.length/3,faces=index?index.length:n,size=8+n*6+faces+count(areas)+count(feet),{calls}=core,at=calls.tuum_room(size)
  const words=core.words(at,size),floats=core.floats(at,size)
  words.set([n,faces,cast,castFaces,count(areas)/2,count(feet),flags,0])
  floats.set(pos,8);floats.set(way,8+n*3)
  let k=8+n*6
  if(index)words.set(index,k);else for(let i=0;i<n;i++)words[k+i]=i
  k+=faces
  if(areas){words.set(areas,k);k+=areas.length}
  if(feet)words.set(feet,k)
  const number=calls.join_shape(book.at,at,size)>>>0 // WebAssembly's numbers come back signed
  calls.tuum_free(at,size)
  if(number===NONE)throw Error('the core does not take a shape')
  book.of.set(key,number);return number
}
const plainOf=(core,geo,flags)=>tell(core,geo,{pos:geo.attributes.position.array,way:geo.attributes.normal.array,index:geo.index?.array,flags})
const modelOf=(core,m)=>tell(core,m,{pos:m.pos,way:m.way,index:m.index,areas:m.area.flatMap(a=>[a.from,a.count]),feet:m.feet,cast:m.cast,castFaces:m.castFaces,flags:MODEL})
const word=([r,g,b,a])=>(r|g<<8|b<<16|a<<24)>>>0
const tones=new WeakMap() // of a model in its own colours
const tonesOf=({m,colours})=>{
  const had=!colours&&tones.get(m)
  if(had)return had
  const l=m.area.map(({name})=>word(bytes(colours?.[name]??looks[name],name==='glow'?0:name==='bolt'?128:255)))
  if(!colours)tones.set(m,l)
  return l
}

// A job in the core. Its lists are looked at where they lie: WebAssembly's memory moves when it grows, and a window on where it was is empty then.
// What is dropped half way (a tile given up) is given back when nobody holds it any more.
const lost=new FinalizationRegistry(({calls,at})=>calls.join_free(at))
class Job{
  constructor(core,kind,rows,marks,more){this.core=core;this.at=core.calls.join_job(kind,rows,marks,more);this.seen=[];stats.jobs++;lost.register(this,{calls:core.calls,at:this.at},this)}
  list(k){
    const had=this.seen[k];if(had?.length)return had
    const {core:{calls,row},at}=this,n=calls.join_size(at,k)
    return this.seen[k]=n?row(LISTS[k],calls.join_at(at,k),n):new LISTS[k](0)
  }
  // A list of its own out of the numbers that came back.
  take(Kind,from,n){const l=this.list(7);return new Kind(l.buffer,l.byteOffset+from*4,n).slice()}
  // Whether it is done: false where its numbers do not fit together. apart: on a thread of the core's own (machine code only).
  *run(apart){
    const {core:{calls},at}=this;this.seen=[]
    calls.join_go(bookOf(this.core).at,at,apart?1:0)
    let state;while(!(state=calls.join_ready(at)))yield 'wait'
    this.seen=[];return state===1
  }
  free(){lost.unregister(this);this.core.calls.join_free(this.at);this.seen=[]}
}

// The parts of g in the order batching() meets them: {list, seeds, shapes: how many of each}, or null where there is a room's furniture among them.
function* partsOf(g){
  const list=[],seeds=[],shapes=[0,0,0,0,0];let kit=false,models=0,seed,known=false,top=null
  const see=o=>{
    const u=o.userData,s=u.street
    if(!s){
      if(u.kit)kit=true
      if(!o.isMesh||o.isInstancedMesh)return
      const k=shapeOf(o.geometry);if(k<0)return
      if(!u.glass)shapes[k]++
    }else models++
    if(!known){seed=seedIn(top,g);known=true}
    list.push(o);seeds.push(seed)
  }
  top=g;see(g)
  for(const o of g.children){if(late())yield;top=o;known=false;o.traverse(see)}
  return kit?null:{list,seeds,shapes,models}
}
// Part i into the core's lists.
function lay(o,i,seed,ground,q){
  const {rows,marks}=q,e=o.matrixWorld.elements,u=o.userData,s=u.street,k=i*ROW,m=i*MARK
  for(let c=0;c<16;c++)rows[k+c]=e[c]
  rows[k+19]=ground?ground(e[12],e[14]):0;rows[k+20]=seed
  let flags=(o.castShadow?CASTS:0)|(u.thing&&!u.thing.meshes?PINNED:0)
  marks[m+3]=NONE
  if(s){
    const at=q.numbers.get(s)
    marks[m]=at.shape;marks[m+2]=at.tones;if(at.drops>=0)marks[m+3]=at.drops
  }else{
    const {color}=o.material,shape=shapeOf(o.geometry)
    rows[k+16]=shape===LIT?color.r+2*(u.lit||0):color.r;rows[k+17]=color.g;rows[k+18]=color.b
    if(u.glass)flags|=GLASS
    marks[m]=q.shapes[shape]
    // The tone it would have in the models' mesh; asked only of what may go there.
    if(u.glass||q.along[shape]){let t=q.known.get(color);if(t===undefined)q.known.set(color,t=word(bytes(color.getHex())));marks[m+2]=t}
  }
  marks[m+1]=flags
}
// The steps of batching() with the core. Where it cannot (a room's furniture, numbers that do not fit), batching() does all of it.
export function* joining(core,g,cell=0,ground=null,most=usual,{apart=core.kind==='native'}={}){
  if(broken.has(core))return yield* batching(g,cell,ground,most)
  g.updateWorldMatrix(true,false)
  for(const o of g.children){if(late())yield;o.updateWorldMatrix(false,true)}
  const inv=g.matrixWorld.clone().invert(),found=yield* partsOf(g)
  if(!found){stats.left++;return yield* batching(g,cell,ground,most)}
  const {list}=found
  if(list.length){
    // Until its meshes are made nothing of the tile has changed, so whatever fails before that, the page can still do all of it.
    let made=null
    try{
      const job=yield* written(core,found,inv,cell,ground,most)
      if(!(yield* job.run(apart))){job.free();throw new Refused('its numbers do not fit together')}
      made=yield* meshesOf(job)
    }catch(e){failed(core,e)}
    if(!made)return yield* batching(g,cell,ground,most)
    stats.parts+=list.length
    yield* hang(made,g,list)
  }
  if(late())yield
  mergeSigns(g,cell,inv)
}
function* written(core,{list,seeds,shapes,models},inv,cell,ground,most){
  // The models' own lists: their tones behind the parts' marks, their drops behind the rules.
  const numbers=new Map(),tail=[],drops=[]
  if(models)for(const o of list){
    const s=o.userData.street;if(!s||numbers.has(s))continue
    if(late())yield
    const down=s.foot?dropsOf(s):s.drops||null
    numbers.set(s,{shape:modelOf(core,s.m),tones:list.length*MARK+tail.length,drops:down?drops.length:-1})
    tail.push(...tonesOf(s));if(down)drops.push(...down)
  }
  const simple=[],along=[]
  for(const o of list){const k=o.userData.street?-1:shapeOf(o.geometry);if(k>=0&&simple[k]===undefined){simple[k]=plainOf(core,o.geometry,k===LIT?APART:0);along[k]=models>0&&k!==LIT&&shapes[k]*o.geometry.attributes.position.count<=street.fold}}
  const job=new Job(core,0,list.length*ROW,list.length*MARK+tail.length,RULES+drops.length),known=new Map()
  job.list(1).set(tail,list.length*MARK)
  const more=job.list(2);more.set(inv.elements);more.set([cell,most,street.fold,ground?1:0,ground?THINGS:0],16);more.set(drops,RULES)
  const some=(from,to)=>{const q={rows:job.list(0),marks:job.list(1),numbers,shapes:simple,along,known};for(let i=from;i<to;i++)lay(list[i],i,seeds[i],ground,q)}
  for(let i=0;i<list.length;i+=16){if(late())yield;some(i,Math.min(list.length,i+16))}
  return job
}
// What came back as meshes, with the part of the list each of theirs is.
function* meshesOf(job){
  const meshes=job.list(3).slice(),bounds=job.list(4).slice(),order=job.list(5).slice(),stretches=job.list(6).slice()
  const made=[]
  for(let k=0;k<meshes.length/MESH;k++){
    if(late())yield
    const [kind,shape,n,casting,first,parts,open,clear,a,b,c,d,e,f]=meshes.subarray(k*MESH,k*MESH+MESH),own=bounds.subarray(k*BOUNDS,k*BOUNDS+BOUNDS),ball=[...own.subarray(4)]
    if(kind===1){
      const faces=casting+open+clear,geo=new T.BufferGeometry()
      geo.setIndex(new T.BufferAttribute(job.take(n>65535?Uint32Array:Uint16Array,f,faces),1))
      geo.setAttribute('position',new T.BufferAttribute(job.take(Float32Array,a,n*3),3));geo.setAttribute('normal',new T.BufferAttribute(job.take(Int8Array,b,n*4),4,true))
      if(late())yield
      geo.setAttribute('color',new T.BufferAttribute(job.take(Uint8Array,c,n*4),4,true));geo.setAttribute('grime',new T.BufferAttribute(job.take(Float32Array,d,n*2),2))
      geo.setAttribute('variety',new T.BufferAttribute(job.take(Float32Array,e,n),1))
      geo.boundingSphere=new T.Sphere(new T.Vector3(ball[0],ball[1],ball[2]),ball[3])
      made.push({kind,geo,first,parts,q:{x:own[0],y:own[1],z:own[2],cast:casting,open,clear}})
    }else made.push({kind,first,parts,q:{shape:numberOf(job.core,shape),casting,matrix:job.take(Float32Array,a,n*16),colour:job.take(Float32Array,b,n*3),foot:c===NONE?null:job.take(Float32Array,c,n*2),seeds:d===NONE?null:job.take(Float32Array,d,n),ball}})
  }
  job.free()
  for(const m of made){
    if(late())yield
    if(m.kind===1)Object.assign(m,furniture(m.geo,m.q));else m.mesh=gathered(m.q)
  }
  return {made,order,stretches}
}
// The meshes into g, the parts out of it.
function* hang({made,order,stretches},g,list){
  for(const {kind,mesh,glass,first,parts,q} of made){
    if(kind===1){
      const solid=q.cast+q.open
      for(let i=0;i<parts;i++){if(late())yield;joined(list[order[first+i]],platesOf(stretches,i),mesh,glass,solid)}
      g.add(mesh);if(glass)g.add(glass)
    }else{
      for(let i=0;i<parts;i++){
        if(late())yield
        const o=list[order[first+i]]
        o.userData.thing?.parts.push({mesh,i}) // B1384: to find a lamp post again when a car hits it
        o.removeFromParent()
      }
      g.add(mesh)
    }
  }
}
// The number prims-art.js has for a shape of the core's.
const numberOf=(core,number)=>{for(const [key,k] of bookOf(core).of)if(k===number)return shapeOf(key)}
function platesOf(l,i){
  const [one,from,n,at,faces,two,from2,n2,at2,faces2,glass]=l.subarray(i*STRETCH,i*STRETCH+STRETCH),out=[]
  if(one)out.push({from,count:n,faces:[at,faces]})
  if(two)out.push({from:from2,count:n2,faces:[at2,faces2],glass:!!glass})
  return out
}

// The parts of a tile's walls (facade-kits.js meshes()): cells as facade-kit-parts.js has them, shapes: the two shapes, keep: the spots kept
// free. Answers for each mesh {key, kind, count, matrix, colour, scale, dirt, seeds, far, ball, most: how far its scale reaches to each side}, or null where the core cannot.
export function* wallLists(core,cells,shapes,keep=[],how){
  if(broken.has(core))return null
  try{return yield* wallParts(core,cells,shapes,keep,how)}catch(e){failed(core,e);return null}
}
function* wallParts(core,cells,shapes,keep,{apart=core.kind==='native'}={}){
  const lists=[]
  for(const [key,two] of cells)two.forEach((l,kind)=>{if(l?.length)lists.push({key,kind,l})})
  if(!lists.length)return []
  let size=0;for(const {l} of lists)size+=l.length
  const job=new Job(core,1,size,lists.length*2,keep.length*3)
  // The shapes first: a new one may make the core's memory grow, and the window on the job's list would be empty before it is written.
  const marks=lists.flatMap(({kind,l})=>[plainOf(core,shapes[kind],0),l.length/KIT])
  job.list(1).set(marks)
  job.list(2).set(keep.flatMap(k=>[k[0],k[1],k[2]===undefined?0:k[2]]))
  let at=0
  for(const {l} of lists){if(late())yield;job.list(0).set(l.a.subarray(0,l.length),at);at+=l.length}
  if(!(yield* job.run(apart))){job.free();throw new Refused('its numbers do not fit together')}
  const meshes=job.list(3).slice(),bounds=job.list(4).slice(),out=[]
  for(let k=0;k<meshes.length/MESH;k++){
    if(late())yield
    const q=meshes.subarray(k*MESH,k*MESH+MESH),n=q[2],b=bounds.subarray(k*BOUNDS,k*BOUNDS+BOUNDS),take=(i,size)=>job.take(Float32Array,q[8+i],n*size),{key,kind}=lists[q[4]]
    out.push({key,kind,count:n,matrix:take(0,16),colour:take(1,3),scale:take(2,3),dirt:take(3,2),seeds:take(4,1),far:take(5,1),ball:[...b.subarray(4)],most:[...b.subarray(0,3)]})
  }
  job.free();return out
}
