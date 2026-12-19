// B1619: the sports car made in Blender (tools/blender/sportcar.py writes models/sportcar.glb). Loaded once when the
// game starts, before the first car is built (the modules that build cars wait for it). It holds named pieces facing -z
// like every car model here: the body in parts by what they are (paint, glass, head and tail lamps, trim), one wheel,
// and two plainer bodies for the parked cars (lod1_*, lod2_*). vehicles-art.js and parked-cars.js colour them and bake
// them like the hand-built models, so a sports car is still one mesh and one draw. When the file cannot be had, the
// hand-built model stands in (blender.sport is null).
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {PLAIN,GLASS,HEAD,TAIL} from './car-shine-rules.js'

const url=new URL('./models/sportcar.glb',import.meta.url)
async function bytes(){
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises');const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  const r=await fetch(url);if(!r.ok)throw Error('http '+r.status);return r.arrayBuffer()
}
// Each part's geometry by its name, in the frame of the car.
export async function load(){
  try{
    const {scene}=await new GLTFLoader().parseAsync(await bytes(),'')
    scene.updateMatrixWorld(true)
    const parts=new Map()
    scene.traverse(m=>{if(m.isMesh){const g=m.geometry.clone().applyMatrix4(m.matrixWorld);g.deleteAttribute('normal');parts.set(m.name,g)}})
    return parts.has('paint')&&parts.has('wheel_tyre')?parts:null
  }catch(e){
    console.warn('B1619: the Blender sports car did not load, the hand-built one stands in:',e?.message||e)
    return null
  }
}
// What each part is: its colour (paint: the car's own) and its kind for the shared car material (car-shine.js).
export const looks={
  paint:[null,null],glass:[0x214065,GLASS],head:[0xfff9e9,HEAD],tail:[0xff3638,TAIL],black:[0x202838,PLAIN],
  chrome:[0xdce9f6,PLAIN],white:[0xfff9e9,PLAIN],amber:[0xffad29,PLAIN],well:[0x16171a,PLAIN],
  tyre:[0x202838,PLAIN],rim:[0xdce9f6,PLAIN],hub:[0x444253,PLAIN]
}
const materials=new Map()
const material=hex=>{if(!materials.has(hex))materials.set(hex,new T.MeshStandardMaterial({color:hex}));return materials.get(hex)}
// Adds the parts named prefix + what (lod1_paint …) to o as meshes ready for lenses() and bakedGeometry(); paint is the
// car's colour (or the stand-in colour of the parked cars), glass the window colour when it differs.
export function addParts(o,parts,prefix,paint,glass){
  for(const [name,geo] of parts){
    if(!name.startsWith(prefix))continue
    const what=name.slice(prefix.length)
    if(prefix===''&&/_/.test(what))continue
    const look=looks[what];if(!look)continue
    const m=new T.Mesh(geo,material(what==='paint'?paint:what==='glass'&&glass!=null?glass:look[0]))
    if(look[1]!==null)m.userData.kind=look[1]
    o.add(m)
  }
  return o
}
export const blender={sport:await load()}
