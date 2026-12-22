// B1619: writes a car model as the game bakes it (body and wheels in one mesh, prims-art.js bakedGeometry) to an ASCII
// PLY with its real vertex colours, so Blender can render the game's model beside a new one (tools/blender/sportcar.py).
//   node tools/blender/dump-model.mjs Sport out.ply [--code] [--color 0xe01f26]
// --code: the hand-built code model, even when the Blender model is there.
import {writeFileSync} from 'node:fs'
import {T} from '../../public/art.js'
import {vehicle} from '../../public/vehicles-art.js'
import {blender} from '../../public/sport-model.js'
import '../../public/hatch-art.js'

const [type='Sport',out='model.ply']=process.argv.slice(2).filter(a=>!a.startsWith('--')&&!/^0x/.test(a))
const at=process.argv.indexOf('--color'),color=at>0?Number(process.argv[at+1]):0xe01f26
if(process.argv.includes('--code'))for(const k in blender)blender[k]=null
let mesh=null;vehicle(new T.Group(),type==='Hatch'||type==='Touring'?'Car':type,color,0,0,type).traverse(m=>{if(m.isMesh&&!mesh)mesh=m})
const geo=mesh.geometry
const p=geo.attributes.position,c=geo.attributes.color,n=p.count,lines=[]
// The kind rides in the red (red + 2 × kind) and a lamp's lens corner in the other two (lensCorners); the colour itself is linear like three's.
const srgb=v=>Math.round(255*Math.max(0,Math.min(1,v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)))
for(let i=0;i<n;i++){
  const [r,g,b]=[c.getX(i),c.getY(i),c.getZ(i)].map(v=>v-2*Math.floor(v/2))
  lines.push(`${p.getX(i).toFixed(4)} ${(-p.getZ(i)).toFixed(4)} ${p.getY(i).toFixed(4)} ${srgb(r)} ${srgb(g)} ${srgb(b)}`)
}
for(let i=0;i<n;i+=3)lines.push(`3 ${i} ${i+1} ${i+2}`)
writeFileSync(out,`ply\nformat ascii 1.0\nelement vertex ${n}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${n/3}\nproperty list uchar int vertex_indices\nend_header\n${lines.join('\n')}\n`)
console.log(type,'triangles',n/3,'->',out)
