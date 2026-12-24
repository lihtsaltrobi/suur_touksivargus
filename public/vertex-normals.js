import * as T from './vendor/three.module.min.js'
import {late} from './build-steps.js'

// computeVertexNormals() of three.js to the bit (its sums are rounded to 32 bits at every step), on the arrays
// themselves and with pauses: a tile's road surface has a hundred thousand corners.
export function* vertexNormals(geo){
  const p=geo.attributes.position.array,index=geo.index?.array,n=new Float32Array(p.length),count=index?index.length:p.length/3
  geo.setAttribute('normal',new T.BufferAttribute(n,3))
  for(let i=0;i+2<count;i+=3){
    if(i%3072===0&&late())yield
    const a=3*(index?index[i]:i),b=3*(index?index[i+1]:i+1),c=3*(index?index[i+2]:i+2)
    const x=p[b],y=p[b+1],z=p[b+2],ux=p[c]-x,uy=p[c+1]-y,uz=p[c+2]-z,vx=p[a]-x,vy=p[a+1]-y,vz=p[a+2]-z
    const X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx
    // Without an index the corners are the triangle's own (and a -0 stays one, which 0+ would not keep).
    if(!index){n[a]=n[b]=n[c]=X;n[a+1]=n[b+1]=n[c+1]=Y;n[a+2]=n[b+2]=n[c+2]=Z;continue}
    // All three read before any is written, as there, for a triangle with one corner twice.
    const ax=n[a]+X,ay=n[a+1]+Y,az=n[a+2]+Z,bx=n[b]+X,by=n[b+1]+Y,bz=n[b+2]+Z,cx=n[c]+X,cy=n[c+1]+Y,cz=n[c+2]+Z
    n[a]=ax;n[a+1]=ay;n[a+2]=az;n[b]=bx;n[b+1]=by;n[b+2]=bz;n[c]=cx;n[c+1]=cy;n[c+2]=cz
  }
  for(let i=0;i<n.length;i+=3){
    if(i%6144===0&&late())yield
    const x=n[i],y=n[i+1],z=n[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=x*k;n[i+1]=y*k;n[i+2]=z*k
  }
}
