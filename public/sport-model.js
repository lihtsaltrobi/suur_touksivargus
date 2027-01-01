// B1619: the car bodies made in Blender: the sports car (tools/blender/orkaan.py writes models/sportcar.glb) and
// B1616: the ride-hailing hatch and estate (tools/blender/hatch.py, both in models/hatch.glb), B1819: the ordinary car (car.py) and the family saloon
// and the estate of its smaller sister (saloon.py, models/saloon.glb, models/wagon.glb), the traffic's estate and tall SUV (estate.py, models/estate.glb, models/suv.glb), its crossover and its coupe
// (crossover.py, coupe.py). Those that may turn up anywhere are loaded once when the game starts, before the first car is built (the
// modules that build cars wait for it), B2127: the others when they are needed (below). A body holds named pieces facing
// -z like every car model here: the body in parts by what they are (paint, glass, head and tail lamps, trim), one wheel,
// and two plainer bodies for afar and the parked cars (lod1_*, lod2_*). In a file of several bodies each part's name
// starts with its body's (Hatch_paint, Hatch_lod1_paint) and the wheel is shared. vehicles-art.js, car-lite.js and
// parked-cars.js colour them and bake them like the hand-built models, so such a car is still one mesh and one draw.
// B1820: the panel van (tools/blender/van.py, models/van.glb) is one body with a pack of pieces for each that wears
// one (courier_*, ambulance_*, police_*), the police estate (patrol.py, models/patrol.glb) likewise (police_*, lod1mupo_*).
// The lorries (lorry.py, models/lorry.glb) are put together from packs by trucks-art.js; the tractor, its
// implements and the bulldozer (machines.py, models/machines.glb) by farm-machines-art.js and trucks-art.js.
// B1822: the kick scooters and the bicycles (cycles.py, models/cycles.glb) by blenderCycle in vehicles-art.js.
// When a file cannot be had, the hand-built model stands in (blender.<body> is null).
import * as T from './kit/shaded.js'
import {readGlb} from './kit/glb.js'
import {cars} from './car-types.js'
import {PLAIN,GLASS,HEAD,TAIL,PAINT,METAL} from './car-shine-rules.js'
import {glassOf} from './car-lamps-rules.js'
import {begin,finish} from './build-steps.js'

// B2127: the cars and their files are rows of car-types.js. The start waits for the two that are everywhere, the ordinary car and the taxi's
// saloon; the others, which not every place has, come when they are needed: see need below.
const files={...Object.fromEntries(cars.filter(c=>c.early).map(c=>[c.file,[c.type]])),'hatch.glb':['Hatch','Touring'],'van.glb':['Van'],'patrol.glb':['Patrol'],'lorry.glb':['Lorry'],'machines.glb':['Machine'],'cycles.glb':['Cycle']}
const some=Object.fromEntries(cars.filter(c=>!c.early).map(c=>[c.type,c.file]))
export async function bytes(file){
  const url=new URL('./models/'+file,import.meta.url)
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises');const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  const r=await fetch(url);if(!r.ok)throw Error('http '+r.status);return r.arrayBuffer()
}
// B2127: the parts of a file, {name: geometry}. What tools/blender writes for the cars (corners and their order, nothing turned or moved) is
// read where it lies in the file, in half a millisecond and without a copy; anything else by three.js's loader.
export function plainParts(buffer){
  const head=new DataView(buffer);if(head.getUint32(0,true)!==0x46546c67)return null
  const long=head.getUint32(12,true),q=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,long))),from=28+long,parts=new Map()
  const list=(i,type,kind,Of,n)=>{
    const a=q.accessors[i],v=a&&q.bufferViews[a.bufferView];if(!v||a.type!==type||a.componentType!==kind||a.sparse||a.normalized||v.byteStride||v.buffer)return null
    return new Of(buffer,from+(v.byteOffset||0)+(a.byteOffset||0),a.count*n)
  }
  for(const o of q.nodes){
    const m=q.meshes[o.mesh]?.primitives
    if(!m||m.length!==1||(m[0].mode??4)!==4||Object.keys(m[0].attributes).join()!=='POSITION'||o.children||o.matrix||o.translation||o.rotation||o.scale||!/^\w+$/.test(o.name)||parts.has(o.name))return null
    const at=list(m[0].attributes.POSITION,'VEC3',5126,Float32Array,3),order=list(m[0].indices,'SCALAR',5123,Uint16Array,1);if(!at||!order)return null
    parts.set(o.name,new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(at,3)).setIndex(new T.BufferAttribute(order,1)))
  }
  return parts
}
export async function loaderParts(buffer){
  const scene=readGlb(buffer),parts=new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(m=>{if(m.isMesh){const g=m.geometry.clone().applyMatrix4(m.matrixWorld);g.deleteAttribute('normal');parts.set(m.name,g)}})
  return parts
}
// The bodies of a file, {body: Map(part → geometry in the frame of the car)}, null for one that is not there.
export async function load(file,names=files[file]||Object.keys(some).filter(n=>some[n]===file)){
  const bodies=Object.fromEntries(names.map(n=>[n,null]))
  try{
    const buffer=await bytes(file);if(!files[file])counts.bytes+=buffer.byteLength
    const parts=plainParts(buffer)||await loaderParts(buffer)
    for(const body of names){
      const own=names.length<2?parts:new Map([...parts].filter(([n])=>n.startsWith(body+'_')||n.startsWith('wheel_')).map(([n,g])=>[n.startsWith('wheel_')?n:n.slice(body.length+1),g]))
      if(own.has('paint')&&own.has('wheel_tyre'))bodies[body]=Object.assign(own,{type:body})
    }
  }catch(e){
    console.warn('A Blender car ('+file+') did not load, the hand-built one stands in:',e?.message||e)
  }
  return bodies
}
// What each part is: its colour (paint: the car's own) and its kind for the shared car material (car-shine.js).
// B1884: the great limousine's bonnet is of a second colour: silver, or what `seconds` has for its paint.
export const seconds={0x5a1626:0xf0e4c8,0xc3c9cf:0x202328} // B2132: the cell of the silver two-seater is dark
export const looks={
  paint:[null,null],glass:[0x214065,GLASS],head:[0xfff9e9,HEAD],tail:[0xff3638,TAIL],black:[0x202838,PLAIN],
  chrome:[0xdce9f6,METAL],bolt:[0xb4bcc4,METAL],white:[0xfff9e9,PLAIN],amber:[0xffad29,PLAIN],well:[0x16171a,PLAIN],
  red:[0xd5262b,PLAIN],blue:[0x1a5fb4,PLAIN],neon:[0xdcf01e,PLAIN],beacon:[0x3d8bff,PLAIN],seam:[0x8b939d,PLAIN],navy:[0x1c2850,PLAIN],sky:[0x4ea4e0,PLAIN], // B1820: the van's, the police's
  cloth:[0x77715a,PLAIN],gold:[0xc29a3e,PLAIN], // B2132: a canvas top, the wheels of the rally saloon
  bark:[0x6d4a30,PLAIN],bark2:[0x8a6444,PLAIN],wood:[0xe0b27a,PLAIN],maize:[0xe8c33a,PLAIN], // the logs, the rims of the tractor
  sign:[0xfff9e9,PLAIN,1.8], // B1822: a word that stays white in the shade (its red below 2: car-shine.js keeps the kind above that)
  second:[0xaeb7bf,PAINT],
  tyre:[0x202838,PLAIN],rim:[0xdce9f6,PLAIN],hub:[0x444253,PLAIN]
}
const materials=new Map()
const material=(hex,gain=1)=>{const k=hex+'x'+gain;if(!materials.has(k)){const m=new T.MeshStandardMaterial({color:hex});m.color.multiplyScalar(gain);materials.set(k,m)}return materials.get(k)}
// Adds the parts named prefix + what (lod1_paint …) to o as meshes ready for lenses() and bakedGeometry(); paint is the
// car's colour (or the stand-in colour of the parked cars), glass the window colour when it differs.
export function addParts(o,parts,prefix,paint,glass){
  for(const [name,geo] of parts){
    if(!name.startsWith(prefix))continue
    const what=name.slice(prefix.length)
    if(prefix===''&&/_/.test(what))continue
    const look=looks[what];if(!look)continue
    const m=new T.Mesh(geo,material(what==='paint'?paint:what==='glass'&&glass!=null?glass:what==='second'?seconds[paint]??look[0]:look[0],look[2]))
    if(look[1]!==null)m.userData.kind=look[1]
    const lens=parts.type&&glassOf(parts.type,what,prefix.startsWith('lod'));if(lens)m.userData.lens=lens // B2410
    o.add(m)
  }
  return o
}
export const blender=Object.assign({},...await Promise.all(Object.keys(files).map(f=>load(f))))
// B2127: the cars some places have. One is fetched when something near the player has it, or will (need: car-models.js, the tile's
// build, a car being made), and let go when it has not been for long. Until it is in, blender[type] is null and the hand-built one stands in
// (vehicles-art.js puts the real body on it then). whenIn(type, come, go): come() is called each time its file is there (at once if it is; or
// if it could not be had), to make the shared meshes of the far and the parked cars (far-cars.js, parked-cars.js); it may do that in
// steps (a generator) and answer with them, for prepare. go() when it is let go. The rest of the game sees the type as in only when all that is made.
const kinds=new Map(),users=[],queue=[],landed=[]
const add=type=>{kinds.set(type,{type,in:false,asked:false,at:-Infinity,since:0,body:null,waits:[]});blender[type]=null}
for(const type in some)add(type)
export const late=[...kinds.keys()]
export const isIn=type=>kinds.get(type)?.in??true
export const isSome=type=>kinds.has(type)
export function whenIn(type,come,go=()=>{}){
  if(!kinds.has(type))return void run(come())
  users.push({type,come,go});if(isIn(type))run(come())
}
const run=job=>job?.next?finish(job):job
// Once: what waits for the real body of a type that is not in yet.
export const onceIn=(type,fn)=>kinds.get(type).waits.push(fn)
// Asks for a type; soon: somebody waits for it. Whether it is in.
let hurry=false
export function need(type,soon=false,now=performance.now()){
  const q=kinds.get(type);if(!q)return true
  q.at=now;if(q.in)return true
  if(soon)hurry=true
  if(!q.asked){q.asked=true;queue.push(q)}
  return false
}
export const counts={came:0,went:0,most:0,bytes:0} // bytes: of the files fetched for them
// What prepares the new meshes for their first picture: list → ready() or null (car-models.js).
let prepare=null
export const preparing=fn=>{prepare=fn}
let flying=0,job=null
async function fetching(q){
  flying++
  try{q.body=(await load(some[q.type],[q.type]))[q.type]}finally{flying--;landed.push(q)}
}
function* settling(q){
  blender[q.type]=q.body;q.body=null
  const made=[]
  for(const u of users)if(u.type===q.type){
    const job=u.come(),mesh=job?.next?yield* job:job
    if(mesh)made.push(mesh)
    yield
  }
  const ready=made.length&&!hurry?prepare?.(made):null
  while(ready&&!ready())yield 'wait'
  q.in=true;q.since=performance.now();counts.came++;counts.most=Math.max(counts.most,late.filter(isIn).length)
  while(q.waits.length){const job=q.waits.shift()();if(job?.next)yield* job;yield}
}
// How many are asked for and not in yet (tests).
export const coming=()=>queue.length+flying+landed.length+(job?1:0)
// Some work on those that are on their way, up to ms: one after another, and all at once only when a tile waits for them.
export function bring(ms=1){
  const until=performance.now()+ms
  if(!queue.length&&!flying&&!landed.length&&!job)hurry=false
  while(queue.length&&flying+landed.length+(job?1:0)<(hurry?6:1))fetching(queue.shift())
  while(job||landed.length){
    job??=settling(landed.shift());begin()
    const {done,value}=job.next()
    if(done)job=null
    if(value==='wait'||performance.now()>=until)break
  }
}
// Whoever keeps something of its own for a type (its stickers' places, bent copies) forgets it with the type.
const goers=[]
export const onGone=fn=>{goers.push(fn)}
export function letGo(type){
  const q=kinds.get(type);if(!q?.in)return false
  for(const u of users)if(u.type===type)u.go()
  for(const go of goers)go(type)
  blender[type]=null;q.in=q.asked=false;counts.went++;return true
}
// The types that are in: [{type, at: when it was asked for last}].
export const present=()=>[...kinds.values()].filter(q=>q.in)
// A type with a file of its own that the list above does not have (tests).
export function newCar(type,file){some[type]=file;add(type);late.push(type)}
// The node tests want them all.
if(new URL(import.meta.url).protocol==='file:')await Promise.all(late.map(async type=>{blender[type]=(await load(some[type],[type]))[type];kinds.get(type).in=true}))
