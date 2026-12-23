// B1837: does a ray meet a shape? three's Mesh.raycast() reads every corner through three objects and lists every hit;
// see-through.js asks this of trees and poles five times a second and needs only yes or no. The same triangles by the
// same rule of sides, straight from the arrays, up to the first that counts. No imports: tests/ray-mesh.test.mjs
// compares it with three's own.
const FRONT=0,BACK=1
// Can this shape be read straight from its arrays? (Not a shared, packed or morphing one: three does those.)
export const plain=(geometry,material)=>{
  const q=geometry.attributes?.position
  return !!q&&!q.isInterleavedBufferAttribute&&!q.normalized&&q.itemSize===3&&!Array.isArray(material)&&!geometry.morphAttributes?.position
}
// inv: the elements of the inverse of the shape's world matrix. From o along the unit way w; counts(distance) says
// whether a hit so far along is one. Distances are the world's, whatever the shape's scale.
export function meets(geometry,side,inv,o,w,counts){
  const e=inv,ox=e[0]*o.x+e[4]*o.y+e[8]*o.z+e[12],oy=e[1]*o.x+e[5]*o.y+e[9]*o.z+e[13],oz=e[2]*o.x+e[6]*o.y+e[10]*o.z+e[14]
  const dx=e[0]*w.x+e[4]*w.y+e[8]*w.z,dy=e[1]*w.x+e[5]*w.y+e[9]*w.z,dz=e[2]*w.x+e[6]*w.y+e[10]*w.z
  if(!(dx*dx+dy*dy+dz*dz>0))return false
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  if(!crosses(geometry.boundingBox,ox,oy,oz,dx,dy,dz))return false
  const q=geometry.attributes.position,p=q.array,index=geometry.index?.array,range=geometry.drawRange
  const from=Math.max(0,range.start),to=Math.min(index?index.length:q.count,range.start+range.count)
  for(let i=from;i+2<to;i+=3){
    const a=3*(index?index[i]:i),b=3*(index?index[i+1]:i+1),c=3*(index?index[i+2]:i+2)
    const ax=p[a],ay=p[a+1],az=p[a+2],ux=p[b]-ax,uy=p[b+1]-ay,uz=p[b+2]-az,vx=p[c]-ax,vy=p[c+1]-ay,vz=p[c+2]-az
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,facing=dx*nx+dy*ny+dz*nz
    if(facing===0||side===FRONT&&facing>0||side===BACK&&facing<0)continue
    const sx=ox-ax,sy=oy-ay,sz=oz-az,t=-(sx*nx+sy*ny+sz*nz)/facing
    if(!(t>=0)||!counts(t))continue
    // Where in the triangle: the ray's crossing as shares of its two edges.
    const cx=sy*dz-sz*dy,cy=sz*dx-sx*dz,cz=sx*dy-sy*dx,f=-(vx*cx+vy*cy+vz*cz)/facing,g=(ux*cx+uy*cy+uz*cz)/facing
    if(f>=0&&g>=0&&f+g<=1)return true
  }
  return false
}
function crosses({min,max},ox,oy,oz,dx,dy,dz){
  let near=0,far=Infinity
  if(!slab(min.x,max.x,ox,dx))return false
  near=Math.max(near,lo);far=Math.min(far,hi)
  if(!slab(min.y,max.y,oy,dy))return false
  near=Math.max(near,lo);far=Math.min(far,hi)
  if(!slab(min.z,max.z,oz,dz))return false
  return Math.max(near,lo)<=Math.min(far,hi)*(1+1e-9)+1e-9
}
let lo=0,hi=0
function slab(min,max,o,d){
  if(d===0){lo=-Infinity;hi=Infinity;return o>=min&&o<=max}
  const a=(min-o)/d,b=(max-o)/d
  lo=Math.min(a,b);hi=Math.max(a,b);return true
}
