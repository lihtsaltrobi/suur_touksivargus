// B1982: the flat 300 m ground of a tile, before its heights: a copy of one made once for each fineness. three.js builds a fine one (9409
// corners) from lists of 130 000 numbers every time, up to 32 ms of one picture on a console, and the lists were rubbish at once.
import {T} from './art.js'

const flat=new Map()
export function groundPlane(cells){
  let q=flat.get(cells)
  if(!q)flat.set(cells,q=new T.PlaneGeometry(300,300,cells,cells).rotateX(-Math.PI/2))
  const geo=new T.BufferGeometry()
  geo.setIndex(q.index.clone());for(const name in q.attributes)geo.setAttribute(name,q.attributes[name].clone())
  return geo
}
// The heights of its corners, and where each lies in a map of size texels whose first and last middles are on the tile's edges
// (ground-paint-rules.js uvAt).
export function heightsOf(pos){
  const {array,count}=pos,out=new Float32Array(count)
  for(let i=0;i<count;i++)out[i]=array[3*i+1]
  return out
}
export function mapped(pos,uv,size){
  const p=pos.array,to=uv.array,step=300/(size-1)
  for(let i=0;i<pos.count;i++){to[2*i]=((p[3*i]+150)/step+.5)/size;to[2*i+1]=((p[3*i+2]+150)/step+.5)/size}
}
