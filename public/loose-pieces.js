// B1982: the loose pieces of a picture in one draw for each shape (loose-pieces-rules.js), for draw-list.js: begin(camera), take(mesh, deep) of
// each piece it comes by, then end(list). A map of the sun's has crowds of its own, one set for each time it is drawn in a picture: what
// goes to the graphics card for one of them must not be written over by the next.
import {T,simple} from './prims-art.js'
import {Pieces,SHAPES,isPiece} from './loose-pieces-rules.js'

export const stats={on:true,pieces:0,draws:0}
const paint=new T.MeshStandardMaterial({flatShading:true,roughness:.92})
const sets=new Map() // camera -> {n: how many times in this picture, list}
let set=null,shaded=true
function crowd(k,q){
  const mesh=new T.InstancedMesh(simple[k].clone(),paint,q.room)
  mesh.instanceMatrix=new T.InstancedBufferAttribute(q.places,16);mesh.instanceColor=new T.InstancedBufferAttribute(q.colours,3)
  mesh.instanceMatrix.ranged=mesh.instanceColor.ranged=true
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.name='Lahtised tükid';mesh.userData.tileGeometry=true
  return mesh
}
export function begin(camera,main=true){
  if(main)for(const s of sets.values())s.n=0
  let of=sets.get(camera);if(!of)sets.set(camera,of={n:0,list:[]})
  set=of.list[of.n++]??=Array.from({length:SHAPES},()=>({q:new Pieces(),mesh:null,grown:0}))
  shaded=main
  const e=camera.matrixWorld.elements
  for(const s of set)s.q.begin(e[12],e[13],e[14])
  if(main)stats.pieces=stats.draws=0
}
export function take(o,deep){
  if(!isPiece(o,shaded))return false
  set[o.geometry.simple].q.add(o.matrixWorld.elements,o.material.color,deep);return true
}
export function end(list,clip=null){
  for(let k=0;k<SHAPES;k++){
    const s=set[k],{q}=s
    if(!q.n)continue
    if(!s.mesh||s.grown!==q.grown){s.mesh?.dispose();s.mesh=crowd(k,q);s.grown=q.grown}
    const {mesh}=s,m=mesh.instanceMatrix,c=mesh.instanceColor
    mesh.count=q.n
    m.clearUpdateRanges();c.clearUpdateRanges();m.addUpdateRange(0,q.n*16);c.addUpdateRange(0,q.n*3);m.needsUpdate=c.needsUpdate=true
    mesh.matrixWorld.makeTranslation(q.x,q.y,q.z)
    list.push(mesh,mesh.geometry,paint,0,q.near,null,clip)
    if(shaded){stats.pieces+=q.n;stats.draws++}
  }
}
