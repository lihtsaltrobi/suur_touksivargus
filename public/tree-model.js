// B1825: the trees made in Blender (tools/blender/trees.py, models/trees.glb), for grove.js: every kind in leaf and, but for
// the conifers, bare, each near and far. Read once at the start, before the first wood is built. Without the file every
// shape is null and grove.js builds its trees by hand as before.
import * as T from './vendor/three.module.min.js'
import {GLTFLoader} from './vendor/GLTFLoader.js'

// 'oak', 'oak_far', 'oak_bare', 'oak_bare_far' → {wood, crown, berries}, each {at, tone}: the corners of its triangles, three
// numbers a corner, and their colours. A crown's is a tone, half of it in the file.
let shapes=new Map()
export async function load(url=new URL('./models/trees.glb',import.meta.url)){
  try{
    let data
    // The node tests read the file itself.
    if(url.protocol==='file:'){const {readFile}=await import('node:fs/promises'),b=await readFile(url);data=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
    else{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('http '+r.status);data=await r.arrayBuffer()}
    const {scene}=await new GLTFLoader().parseAsync(data,''),found=new Map()
    scene.updateMatrixWorld(true)
    scene.traverse(m=>{
      if(!m.isMesh)return
      const name=m.name.toLowerCase().split('_'),part=name.pop(),key=name.join('_')
      const g=m.geometry.clone().applyMatrix4(m.matrixWorld).toNonIndexed(),{position:p,color:c}=g.attributes
      const tone=new Float32Array(p.count*3)
      for(let i=0;i<p.count;i++){tone[i*3]=c.getX(i);tone[i*3+1]=c.getY(i);tone[i*3+2]=c.getZ(i)}
      if(!found.has(key))found.set(key,{})
      found.get(key)[part]={at:p.array,tone}
    })
    shapes=found
  }catch(e){shapes=new Map();console.warn('The Blender trees did not load, the hand-built ones stand in:',e?.message||e)}
}
await load()
export const treeParts=(kind,bare=false,far=false)=>shapes.get(kind+(bare?'_bare':'')+(far?'_far':''))||null
