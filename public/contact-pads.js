// B1618: the contact pads of a tile's street things (contact-pads-rules.js) as one mesh: dark, see-through, drawn
// over the road's every layer (road-layers.js decal) and following the ground and the kerb's lift under each corner.
// One draw call a tile, however many things stand on it.
import {T} from './art.js'
import {decal} from './road-layers.js'
import {padsOf,padShape} from './contact-pads-rules.js'

const material=new T.MeshBasicMaterial({color:0x000000,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:decal})
export function contactPads(t,poles=[]){
  const pads=padsOf(t.things||[],poles)
  if(!pads.length)return null
  const pos=[],col=[],index=[]
  for(const p of pads){
    const {points,faces}=padShape(p),base=pos.length/3
    // Over the pavement's top (.061 over the ground and the kerb's lift t.height has) and the asphalt (.074).
    for(const [x,z,k] of points){pos.push(x,t.height(x,z)+.078,z);col.push(0,0,0,k)}
    for(const f of faces)index.push(base+f)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,4))
  geo.setIndex(index)
  const mesh=new T.Mesh(geo,material)
  mesh.name='Kontaktvarjud';mesh.renderOrder=1;mesh.userData.tileGeometry=true
  t.g.add(mesh)
  return mesh
}
