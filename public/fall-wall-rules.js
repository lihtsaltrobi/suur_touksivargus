// fall-wall-rules.js (B2328): a player who is thrown ends up where slide() stops him, .32 m from a wall, and then lies 1.8 m long: through the wall.
// Here the whole figure is moved away from it, as far as what lies in there needs. Every page works it out from the same pose and the same walls.
// Pure, for sync.js and the tests.
import {inside} from './shapes.js'

export const near=2.6
// The walls that somebody lying at x, z could reach; y: the ground there. A kerb or a doorstep is no wall.
export const wallsBy=(walls,x,y,z)=>walls.filter(b=>b.h>y+.45&&(b.line?b.minX<x+near&&b.maxX>x-near&&b.minZ<z+near&&b.maxZ>z-near:Math.hypot(b.x-x,b.z-z)<near+Math.hypot(b.w,b.d)/2))
const turned=(q,x,y,z)=>{const [a,b,c,w]=q,X=2*(b*z-c*y),Y=2*(c*x-a*z),Z=2*(a*y-b*x);return [x+w*X+b*Z-c*Y,0,z+w*Z+a*Y-b*X]}
// The places on the figure that matter, in its own frame, [x,z,r]: the head, the hips, the soles and the hands. rows: fall-core.js's nine parts.
const tips=[[0,0,.6,0,.17],[0,0,-.28,0,.17],[2,0,-.25,-.08,.14],[6,0,-.25,-.08,.14],[4,0,-.17,0,.08],[8,0,-.17,0,.08]]
export const tipsOf=rows=>tips.map(([i,x,y,z,r])=>{const q=rows[i],v=turned([q[3],q[4],q[5],q[6]],x,y,z);return [q[0]+v[0],q[2]+v[2],r]})
const edges=b=>{
  if(b.line)return b.line.map((p,i)=>[p,b.line[(i+1)%b.line.length]])
  const c=Math.cos(b.a||0),s=Math.sin(b.a||0),at=(u,v)=>[b.x+u*c+v*s,b.z-u*s+v*c],w=b.w/2,d=b.d/2,k=[at(-w,-d),at(w,-d),at(w,d),at(-w,d)]
  return k.map((p,i)=>[p,k[(i+1)%4]])
}
// How far, {x,z}, a figure standing at x, z with this heading has to move for its tips to be out of the walls. Its own place is outside them.
export function outOf(rows,x,z,heading,scale,walls){
  const out={x:0,z:0};if(!walls.length)return out
  const c=Math.cos(heading),s=Math.sin(heading),list=tipsOf(rows).map(([u,v,r])=>[x+(u*c+v*s)*scale,z+(v*c-u*s)*scale,r*scale])
  // Twice: in a corner the way out of one wall may lead into the other.
  for(let turn=0;turn<2;turn++)for(const [px,pz,r] of list)for(const b of walls){
    const tx=px+out.x,tz=pz+out.z;if(!inside(b,tx,tz,r))continue
    // The side of the wall it went in through, on the way from where the figure stands: the first one met.
    let best=null
    for(const [[ax,az],[bx,bz]] of edges(b)){
      const ex=bx-ax,ez=bz-az,l=Math.hypot(ex,ez);if(l<.01)continue
      let nx=ez/l,nz=-ex/l,from=(x-ax)*nx+(z-az)*nz;if(from<0){nx=-nx;nz=-nz;from=-from}
      const to=(tx-ax)*nx+(tz-az)*nz;if(to>=r||from<=to)continue
      const k=from/(from-to),mx=x+(tx-x)*Math.min(1,k),mz=z+(tz-z)*Math.min(1,k),along=((mx-ax)*ex+(mz-az)*ez)/l
      if(along<-r||along>l+r)continue
      if(!best||k<best.k)best={k,nx,nz,deep:r-to}
    }
    if(best&&best.deep<2.2){out.x+=best.nx*best.deep;out.z+=best.nz*best.deep}
  }
  return out
}
