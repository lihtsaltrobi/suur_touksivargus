// B1619: the car bodies made in Blender: the sports car (tools/blender/orkaan.py writes models/sportcar.glb) and
// B1616: the ride-hailing hatch and estate (tools/blender/hatch.py, both in models/hatch.glb), B1819: the ordinary car (car.py) and the family saloon
// and the estate of its smaller sister (saloon.py, models/saloon.glb, models/wagon.glb), the traffic's estate and tall SUV (estate.py, models/estate.glb, models/suv.glb), its crossover and its coupe
// (crossover.py, coupe.py). Loaded once when the
// game starts, before the first car is built (the modules that build cars wait for it). A body holds named pieces facing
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
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {PLAIN,GLASS,HEAD,TAIL,PAINT,METAL} from './car-shine-rules.js'

const files={'car.glb':['Car'],'saloon.glb':['Saloon'],'wagon.glb':['Wagon'],'estate.glb':['Estate'],'suv.glb':['SUV'],'crossover.glb':['Crossover'],'coupe.glb':['Coupe'],'sportcar.glb':['Sport'],'hatch.glb':['Hatch','Touring'],'van.glb':['Van'],'patrol.glb':['Patrol'],'lorry.glb':['Lorry'],'machines.glb':['Machine'],'cycles.glb':['Cycle']}
// B1884: more cars of the traffic (tools/blender/pemm.py, laada.py, aiksamm.py, aukude.py, toidujota.py, tosla.py, hiiluks.py, fantoom.py). The start does not wait for these: see whenIn below.
const lateFiles={'pemm.glb':['Pemm'],'laada.glb':['Laada'],'aiksamm.glb':['Aiksamm'],'aukude.glb':['Aukude'],'toidujota.glb':['Toidujota'],'tosla.glb':['Tosla'],'hiiluks.glb':['Hiiluks'],'fantoom.glb':['Fantoom']}
export async function bytes(file){
  const url=new URL('./models/'+file,import.meta.url)
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises');const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  const r=await fetch(url);if(!r.ok)throw Error('http '+r.status);return r.arrayBuffer()
}
// The bodies of a file, {body: Map(part → geometry in the frame of the car)}, null for one that is not there.
export async function load(file,names=files[file]||lateFiles[file]){
  const bodies=Object.fromEntries(names.map(n=>[n,null]))
  try{
    const {scene}=await new GLTFLoader().parseAsync(await bytes(file),'')
    scene.updateMatrixWorld(true)
    const parts=new Map()
    scene.traverse(m=>{if(m.isMesh){const g=m.geometry.clone().applyMatrix4(m.matrixWorld);g.deleteAttribute('normal');parts.set(m.name,g)}})
    for(const body of names){
      const own=names.length<2?parts:new Map([...parts].filter(([n])=>n.startsWith(body+'_')||n.startsWith('wheel_')).map(([n,g])=>[n.startsWith('wheel_')?n:n.slice(body.length+1),g]))
      if(own.has('paint')&&own.has('wheel_tyre'))bodies[body]=own
    }
  }catch(e){
    console.warn('A Blender car ('+file+') did not load, the hand-built one stands in:',e?.message||e)
  }
  return bodies
}
// What each part is: its colour (paint: the car's own) and its kind for the shared car material (car-shine.js).
// B1884: the great limousine's bonnet is of a second colour: silver, or what `seconds` has for its paint.
export const seconds={0x5a1626:0xf0e4c8}
export const looks={
  paint:[null,null],glass:[0x214065,GLASS],head:[0xfff9e9,HEAD],tail:[0xff3638,TAIL],black:[0x202838,PLAIN],
  chrome:[0xdce9f6,METAL],bolt:[0xb4bcc4,METAL],white:[0xfff9e9,PLAIN],amber:[0xffad29,PLAIN],well:[0x16171a,PLAIN],
  red:[0xd5262b,PLAIN],blue:[0x1a5fb4,PLAIN],neon:[0xdcf01e,PLAIN],beacon:[0x3d8bff,PLAIN],seam:[0x8b939d,PLAIN],navy:[0x1c2850,PLAIN],sky:[0x4ea4e0,PLAIN], // B1820: the van's, the police's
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
    o.add(m)
  }
  return o
}
export const blender=Object.assign({},...await Promise.all(Object.keys(files).map(f=>load(f))))
// B1884: a late body is null until its file is in. whenIn(type, fn) calls fn at once for a body that is there (or whose file
// failed), else when it comes: the shared meshes of the far and the parked cars are made then (far-cars.js, parked-cars.js).
export const late=Object.values(lateFiles).flat()
const due=new Map(late.map(type=>[type,[]]))
for(const type of late)blender[type]=null
export const isIn=type=>!due.has(type)
export const whenIn=(type,fn)=>{if(isIn(type))fn();else due.get(type).push(fn)}
const arrive=Promise.all(Object.keys(lateFiles).map(async file=>{
  Object.assign(blender,await load(file))
  for(const type of lateFiles[file]){const list=due.get(type);due.delete(type);for(const fn of list)fn()}
}))
if(new URL(import.meta.url).protocol==='file:')await arrive // the node tests want them all
