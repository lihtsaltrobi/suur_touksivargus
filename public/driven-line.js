// B2388: a way known beforehand as a vehicle drives it: a bus along its line, a motorcade, a fire engine on a call, the cars off a ferry. Where
// it is follows from the metres of the way alone, the same on every page and at any picture rate, but never as a point on the line: its body is
// driven along it (drive-rules.js) in steps of STEP m from RUN m before, by when it no longer matters how it began. So where a line has a
// corner or moves to another lane from one metre to the next, the vehicle turns its wheels for it. Numbers only; one list for each, made once.
import {put,steerFor,sight,roll,wrap,X,Z,A,V,SIZE} from './drive-rules.js'

// PACE: m/s its driver turns the wheel for: in a tight corner slowly. MORE: m further on he looks than in the traffic.
const STEP=.5,RUN=30,PACE=1.5,MORE=.8,KEEP=128,F=5
const aim={x:0,z:0},near={x:0,z:0},by={x:0,z:0}
// k: specOf() or busSpec(); at(m, out): the place m metres along the way (below 0 and past its end it goes straight on). The answer's
// pose(m, out): x, z, a of the body whose middle is m metres along, and a2, the yaw of a second section on its joint (k.hitch).
export function driven(k,at){
  const list=new Float64Array(KEEP*F),b=new Float64Array(SIZE);let n=0,s=0,a2=0
  const keep=()=>{const o=(n++%KEEP)*F;list[o]=s;list[o+1]=b[X];list[o+2]=b[Z];list[o+3]=b[A];list[o+4]=a2}
  const begin=m=>{
    at(m-k.back,near);at(m+k.back,by)
    const a=Math.atan2(near.x-by.x,near.z-by.z);at(m,near)
    n=0;s=m;put(b,near.x,near.z,a,PACE);a2=a;keep()
  }
  const go=()=>{
    at(s-k.back+sight(k,PACE)+MORE,aim)
    roll(b,k,STEP/PACE,steerFor(b,k,aim.x,aim.z),PACE)
    // How far along the way its middle is now.
    s+=STEP;at(s-.25,near);at(s+.25,by)
    const dx=by.x-near.x,dz=by.z-near.z,l=Math.sqrt(dx*dx+dz*dz)||1,on=((b[X]-(near.x+by.x)/2)*dx+(b[Z]-(near.z+by.z)/2)*dz)/l
    s+=Math.max(-STEP*.9,Math.min(STEP,on))
    if(k.hitch){
      // The axle behind the joint rolls after it.
      const hx=b[X]+Math.sin(b[A])*k.hitch,hz=b[Z]+Math.cos(b[A])*k.hitch,o=((n-1)%KEEP)*F,wx=list[o+1]+Math.sin(list[o+3])*k.hitch+Math.sin(a2)*k.tail,wz=list[o+2]+Math.cos(list[o+3])*k.hitch+Math.cos(a2)*k.tail
      a2=b[A]+Math.max(-1,Math.min(1,wrap(Math.atan2(wx-hx,wz-hz)-b[A])))
    }
    keep()
  }
  const sAt=i=>list[(i%KEEP)*F]
  return {pose(m,out){
    if(!n||m<sAt(Math.max(0,n-KEEP+1))&&n>1||m>s+60)begin(m-RUN)
    for(let guard=0;s<=m&&guard<400;guard++)go()
    let i=n-2;const low=Math.max(0,n-KEEP+1)
    while(i>low&&sAt(i)>m)i--
    const o=(i%KEEP)*F,q=((i+1)%KEEP)*F,f=Math.max(0,Math.min(1,(m-list[o])/(list[q]-list[o]||1)))
    out.x=list[o+1]+(list[q+1]-list[o+1])*f;out.z=list[o+2]+(list[q+2]-list[o+2])*f
    out.a=list[o+3]+(list[q+3]-list[o+3])*f;out.a2=list[o+4]+wrap(list[q+4]-list[o+4])*f
    return out
  }}
}
