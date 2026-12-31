// B1982: the flat 300 m ground of a tile, before its heights: a copy of one made once for each fineness. three.js builds a fine one (9409
// corners) from lists of 130 000 numbers every time, up to 32 ms of one picture on a console, and the lists were rubbish at once.
import {T} from './art.js'
import {yOf} from './ground-job-rules.js'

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
export const heightsOf=pos=>yOf(pos.array)
export function mapped(pos,uv,size){
  const p=pos.array,to=uv.array,step=300/(size-1)
  for(let i=0;i<pos.count;i++){to[2*i]=((p[3*i]+150)/step+.5)/size;to[2*i+1]=((p[3*i+2]+150)/step+.5)/size}
}
// B2157: a fine ground is drawn in fine cells only where it is not the plain slope between the corners of the coarse ones (6 cells to a side):
// a stair or a crossing takes a small part of a tile, and the whole of it was 36 times the triangles. The corners all stay, a shared edge
// keeps its line within EVEN metres, and what is asked of the heights does not change.
const EVEN=.004,ONE=6
export function sparse(geo){
  const h=geo.attributes.position.array,row=Math.sqrt(h.length/3),cells=row-1;if(cells<=16||cells%ONE)return false
  const Index=geo.index.array.constructor,to=new Index(cells*cells*6),at=(i,j)=>j*row+i;let n=0
  const cell=(a,b,c,d)=>{to[n++]=a;to[n++]=b;to[n++]=d;to[n++]=b;to[n++]=c;to[n++]=d} // as three.js lays a plane
  for(let j=0;j<cells;j+=ONE)for(let i=0;i<cells;i+=ONE){
    const a=at(i,j),b=at(i,j+ONE),c=at(i+ONE,j+ONE),d=at(i+ONE,j),A=h[3*a+1],B=h[3*b+1],C=h[3*c+1],D=h[3*d+1];let even=true
    for(let v=0;v<=ONE&&even;v++)for(let u=0;u<=ONE;u++){
      const y=u+v<=ONE?A+((D-A)*u+(B-A)*v)/ONE:C+((B-C)*(ONE-u)+(D-C)*(ONE-v))/ONE
      if(Math.abs(h[3*at(i+u,j+v)+1]-y)>EVEN){even=false;break}
    }
    if(even)cell(a,b,c,d);else for(let v=0;v<ONE;v++)for(let u=0;u<ONE;u++)cell(at(i+u,j+v),at(i+u,j+v+1),at(i+u+1,j+v+1),at(i+u+1,j+v))
  }
  if(n===to.length)return false
  geo.setIndex(new T.BufferAttribute(to.slice(0,n),1));return true
}
// All its cells again, for whoever moves the corners afterwards.
export function whole(geo){
  const cells=Math.sqrt(geo.attributes.position.count)-1,q=flat.get(cells);if(q&&geo.index.count<q.index.count)geo.setIndex(q.index.clone())
}
