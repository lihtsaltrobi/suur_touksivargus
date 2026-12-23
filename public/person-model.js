// B1823: the people made in Blender (tools/blender/people.py, models/people.glb). A trial: one figure, the man in the hoodie,
// the cargo trousers and the trainers with the short hair, and only where it is asked for: ?newfolk in the address or
// localStorage newfolk=1. Without that the file is not even fetched; without the file everybody is built as before.
// person-art.js hangs the pieces on its joints as ordinary meshes, so weld.js joins them like the hand-built ones.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'
import {piece} from './prims-art.js'

export const wanted=(search,stored)=>new URLSearchParams(search||'').has('newfolk')||stored==='1'
// Each colour of the file: which of the figure's colours (or a fixed one) and how much of it (red, green and blue
// apart where the shade is warmer).
export const shades={
  skin:['skin',1],skind:['skin',[.84,.7,.57]],skine:['skin',[.9,.7,.53]],mouth:['skin',[.22,.11,.09]],
  hair:['hair',1],hairm:['hair',.74],hairs:['hair',.54],hairu:['hair',.38],hairb:['hair',.42],
  coat:['coat',1],coatd:['coat',.74],low:['low',1],lowl:['low',1.22],lowh:['low',1.4],lowd:['low',.7],shoe:['shoe',1],shoed:['shoe',.72],
  white:[0xfffaf4,1],whited:[0xe9e4e0,1],eye:[0xffffff,1],lid:[0x221c1e,1],iris:[0x232952,1],pupil:[0x12142a,1]
}
const sided=['arm','fore','hand','thigh','shin','shoe','iris','pupil'],drawn=['face','lids','iris','pupil']
const colour=new T.Color(),part=new T.Color()
const tone=(look,name)=>{const [c,k]=shades[name];return colour.set(typeof c==='string'?look[c]:c).multiply(part.setRGB(...k.length?k:[k,k,k])).getHex()}
// The other side's piece: x turned round, and with it the way the corners run.
function mirror(geo){
  const g=geo.clone().scale(-1,1,1),i=g.index.array
  for(let k=0;k<i.length;k+=3)[i[k],i[k+1]]=[i[k+1],i[k]]
  return g
}
// The dark outline of a whole piece: every corner 6 mm out, as weld.js does, along the mean of the faces that
// meet in it. (weld.js grows a part about its own middle, which only suits a ball or a box.)
const edge=.006
function grown(parts){
  const at=new Map(),index=[],points=[],v=[0,1,2].map(()=>new T.Vector3()),n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  for(const g of parts){
    const p=g.attributes.position,i=g.index.array
    for(let k=0;k<i.length;k+=3){
      v.forEach((q,j)=>q.fromBufferAttribute(p,i[k+j]));n.subVectors(v[1],v[0]).cross(a.subVectors(v[2],v[0])).normalize()
      v.forEach((q,j)=>{
        const key=q.toArray().map(x=>Math.round(x*2e4)).join()
        if(!at.has(key)){at.set(key,points.length);points.push({q:q.clone(),n:new T.Vector3()})}
        const o=points[at.get(key)];index.push(at.get(key))
        o.n.addScaledVector(n,a.subVectors(v[(j+1)%3],q).angleTo(b.subVectors(v[(j+2)%3],q)))
      })
    }
  }
  const geo=new T.BufferGeometry();geo.setIndex(index)
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(({q,n})=>q.addScaledVector(n.normalize(),edge).toArray()),3))
  geo.computeVertexNormals();return geo
}
async function bytes(){
  const url=new URL('./models/people.glb',import.meta.url)
  // The node tests read the file itself.
  if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises');const b=await readFile(url);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);return r.arrayBuffer()
}
// {pieces: Map(name → [his left or the only one, the mirrored one], each {parts:[[colour, geometry]], edge}), at}, null without the file.
export async function load(read=bytes){
  try{
    const {scene}=await new GLTFLoader().parseAsync(await read(),''),pieces=new Map(),at={}
    scene.updateMatrixWorld(true)
    scene.traverse(o=>{
      const [name,what]=o.name.split('_')
      if(name==='at')at[what]=new T.Vector3().setFromMatrixPosition(o.matrixWorld)
      if(!o.isMesh||!shades[what])return
      const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);geo.computeVertexNormals();geo.computeBoundingBox()
      if(!pieces.has(name))pieces.set(name,[{parts:[]}]);pieces.get(name)[0].parts.push([what,geo])
    })
    for(const [name,list] of pieces){
      if(sided.includes(name))list.push({parts:list[0].parts.map(([what,geo])=>{const g=mirror(geo);g.computeVertexNormals();g.computeBoundingBox();return [what,g]})})
      if(!drawn.includes(name))for(const p of list)p.edge=grown(p.parts.filter(q=>q[0]!=='skine').map(q=>q[1])) // without the hollow of the ear
    }
    if(!pieces.has('head')||!at.eye)throw Error('no head in it')
    return {pieces,at}
  }catch(e){
    console.warn('The people made in Blender did not load, the hand-built ones stand in:',e?.message||e);return null
  }
}
let folk=null
export const use=made=>{const old=folk;folk=made;return old} // the tests
let stored=null
if(typeof document!=='undefined')try{stored=localStorage.getItem('newfolk')}catch{} // the server loads this file too, and Node warns about its localStorage
if(wanted(globalThis.location?.search,stored))folk=await load()

// The file covers exactly these clothes and this hair; null for anybody else.
export const folkFor=({woman,style,kit,top,bottom,feet,scarf})=>
  folk&&!woman&&!style&&!kit&&!top&&!bottom&&!feet&&!scarf?folk:null
// The meshes of a piece, hung on g. side: 0 his left, 1 his right. bend: a change of the shape (the torso's weight), its name
// is the key it is kept under.
const bent=new Map()
export function hang(g,made,name,look,side=0,bend){
  const list=made.pieces.get(name),p=list[side]||list[0]
  return p.parts.map(([what,geo],i)=>{
    const m=piece(g,bend?.key?bentOf(geo,name+what,bend):geo,tone(look,what))
    m.userData.edge=i||!p.edge?null:bend?.key?bentOf(p.edge,name+'edge',bend):p.edge
    return m
  })
}
function bentOf(geo,name,{key,fn}){
  key=name+key
  if(!bent.has(key)){
    const g=geo.clone(),p=g.attributes.position,v=new T.Vector3()
    for(let i=0;i<p.count;i++){fn(v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z)}
    g.computeVertexNormals();g.computeBoundingBox();bent.set(key,g)
  }
  return bent.get(key)
}
// Where an iris stands (side 0: his left eye) for a look x to the side and y up, -1 to 1: it slides along the eye, which lies
// turned a little outwards.
export function gaze({at:{eye,look}},side,x,y,m){
  const d=side?-1:1,out=(look.z-eye.z)/(look.x-eye.x)
  m.position.set(d*eye.x+x*.0075,eye.y+y*.005,eye.z+d*x*.0075*out)
}
