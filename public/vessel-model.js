// B1827: the ships, boats and aircraft made in Blender (tools/blender/ships.py and planes.py; models/ships.glb and
// planes.glb). ships-art.js, ferry-art.js, airport-art.js and boats.js put a thing together from here with put(), in the
// colours they have for it, and join it into one mesh as they did with their own boxes.
// Nobody waits for the files at the start: ready() asks for one when the first of its things is to be drawn, and until it
// has come (or cannot be had: then the hand-built ones are drawn) that thing is simply not there yet.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {bytes} from './sport-model.js'
import {bits} from './bit-by-bit.js'

const files={ships:'ships.glb',planes:'planes.glb'},asked={},settled=new Set(),things=new Map(),limit=20000
// The colour of what is the same on all of them; the rest (hull, side, mark, funnel …) the builder gives.
export const looks={
  pane:0x2f4354,screen:0x24323f,dark:0x1c2430,black:0x15171b,white:0xf2f3ef,steel:0x8d949c,rust:0x7c2f26,orange:0xff6a1f,
  tyre:0x17191d,wood:0xb88a5c,teak:0xc89b62,brown:0x7a4a2c,yellow:0xf2c230,ring:0xff6536,red:0xf64b34,green:0x28ca9c,line:0x3d434b,spar:0xdedede,grey:0x9aa0a8
}
// Both halves of what lies on both sides of x = 0: such an area ends in + and only its right half is in the file.
function both(pos){
  const out=new Float32Array(pos.length*2);out.set(pos)
  for(let i=0,k=pos.length;i<pos.length;i+=9)for(const c of [0,6,3]){out[k++]=-pos[i+c];out[k++]=pos[i+c+1];out[k++]=pos[i+c+2]}
  return out
}
function shape(pos){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.computeVertexNormals();return geo
}
async function read(file){
  let timer
  const late=new Promise((_,no)=>{timer=setTimeout(()=>no(Error('no answer')),limit)})
  try{
    const {scene}=await new GLTFLoader().parseAsync(await Promise.race([bytes(files[file]),late]),''),v=new T.Vector3(),found=new Map()
    scene.updateMatrixWorld(true)
    const parts=[];scene.traverse(m=>{if(m.isMesh)parts.push(m)})
    await bits(function*(pause){
    for(const m of parts){
      if(pause())yield
      const {index,attributes:{position}}=m.geometry,areas=new Map();let from=0
      for(const [area,n] of Object.entries(m.userData.areas)){
        const pos=new Float32Array(n*3);for(let i=0;i<n;i++)v.fromBufferAttribute(position,index.getX(from+i)).applyMatrix4(m.matrixWorld).toArray(pos,i*3)
        from+=n;const two=area.endsWith('+'),key=two?area.slice(0,-1):area
        areas.set(key,[...areas.get(key)||[],two?both(pos):pos])
      }
      found.set(m.name,areas)
    }
    for(const [name,areas] of found){if(pause())yield;things.set(name,new Map([...areas].map(([area,list])=>{
      const all=new Float32Array(list.reduce((n,p)=>n+p.length,0));let at=0
      for(const p of list){all.set(p,at);at+=p.length}
      return [area,shape(all)]
    })))}
    })
  }catch(e){console.warn('The models of the '+file+' did not load, the hand-built ones stand in:',e?.message||e)}
  clearTimeout(timer);settled.add(file)
}
// Fetches a file, once.
export const load=file=>asked[file]??=read(file)
// Whether things of this file can be built now, of Blender's shapes or, when those cannot be had, by hand.
export function ready(file){if(settled.has(file))return true;load(file);return false}
export const has=name=>things.has(name)
export const names=()=>[...things.keys()]
export const areas=name=>[...things.get(name).keys()]
// Tests and pictures of the hand-built ones: runs fn as if the files could not be had.
export function without(fn){const had=[...things];things.clear();try{return fn()}finally{for(const [k,v] of had)things.set(k,v)}}

const materials=new Map()
const material=hex=>{if(!materials.has(hex))materials.set(hex,new T.MeshStandardMaterial({color:hex}));return materials.get(hex)}
// Adds the thing to g, a mesh for each colour area; colours: {area: colour}. False when there is no model of it.
export function put(g,name,colours={}){
  const own=things.get(name);if(!own)return false
  for(const [area,geo] of own){
    const c=colours[area]??looks[area];if(c===undefined)throw Error('no colour for '+name+' '+area)
    g.add(new T.Mesh(geo,material(c)))
  }
  return true
}
// The lit windows of a thing: its panes a little smaller and `out` metres in front of themselves. on(i): whether pane i is lit.
export function lights(g,name,{color=0xffffff,out=.05,small=.88,on=i=>i%7!==3&&i%11!==5}={}){
  const pane=things.get(name).get('pane').attributes.position.array,at=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),mid=new T.Vector3()
  // A pane is a flat piece of two triangles.
  for(let i=0,k=0;i<pane.length;i+=18,k++){
    if(!on(k))continue
    a.fromArray(pane,i);b.fromArray(pane,i+3);c.fromArray(pane,i+6);n.copy(b).sub(a).cross(c.sub(a)).normalize().multiplyScalar(out)
    mid.set(0,0,0);for(let j=0;j<18;j+=3)mid.add(a.fromArray(pane,i+j));mid.divideScalar(6)
    for(let j=0;j<18;j+=3)at.push(...a.fromArray(pane,i+j).sub(mid).multiplyScalar(small).add(mid).add(n))
  }
  g.add(new T.Mesh(shape(new Float32Array(at)),material(color)))
}
