// B1982: the draws of a picture in runs of the same kind (straight.js), pure for the tests.

// The things that need another program of the same material: with joints, with instances, with instances of their own
// colours. three.js puts a picture's things in the order of their materials, and within one by how far they are.
export const kind=o=>o.isSkinnedMesh?3:o.isInstancedMesh?o.instanceColor?2:1:0
// B1982: which paints share a program: the number of the first paint seen with it, by kind (told by straight.js, which sees the program). Paints
// of one program follow each other: in their own order a third of the changes of program went back to one that had been in place before.
export function runs(material,object,program){
  const k=kind(object),first=program.first??=material.id;(material.runs??=[0,0,0,0])[k]=first
}
const runOf=(m,k)=>m.runs?.[k]||m.id
// three.js's own order (r182 painterSortStable) with the program first and the kind before the distance: what a paint's plain things and its
// people have to be told of was told some thirty times a picture, as they came by turns.
export function order(a,b){
  if(a.groupOrder!==b.groupOrder)return a.groupOrder-b.groupOrder
  if(a.renderOrder!==b.renderOrder)return a.renderOrder-b.renderOrder
  const ka=kind(a.object),kb=kind(b.object),run=runOf(a.material,ka)-runOf(b.material,kb)
  if(run)return run
  if(a.material.id!==b.material.id)return a.material.id-b.material.id
  if(ka!==kb)return ka-kb
  return a.z<b.z?-1:a.z>b.z?1:a.id-b.id // (a sign: a difference is an object of its own each time)
}
// The same for the see-through ones, the farthest first (reversePainterSortStable).
export const before=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||(a.z<b.z?-1:a.z>b.z?1:a.id-b.id) // WebGPU's own for the rest
export const behind=(a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||(a.z>b.z?-1:a.z<b.z?1:a.id-b.id)
// How many corners a thing draws and from which on, as three.js counts them; -1: none.
export function span(geometry,out){
  const {start,count}=geometry.drawRange,all=(geometry.index||geometry.attributes.position).count
  const from=Math.max(start,0),n=Math.min(start+count,all)-from
  out[0]=from;out[1]=n<0||n===Infinity?-1:n
  return out
}
// Whether a matrix turns a thing inside out (its far sides are then the near ones).
export function mirrors(e){
  return e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5])<0
}
