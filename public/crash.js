// B920 (after B702 and B729): crash damage from the speed into the wall, not
// the speed along it, so a scrape is cheap and a head-on hit is costly.
// Wear stays 0..3, 3 is a wreck. Pure functions, shared by physics and tests.

// Below this normal speed (m/s) a hit only scuffs the paint.
export const scrape=5
// At this normal speed one hit wrecks a car outright.
export const wreckSpeed=25
// A thrown rider flies this many seconds' worth of the crash speed, capped.
export const throwTime=.3,throwCap=9

// Unit normal of solid b facing the point x,z (the side it was hit from).
export function normalAt(b,x,z){
  if(b.line){
    // B956: a courtyard's own walls (holes) count too, or a wall inside would push towards the street.
    let best=Infinity,nx=0,nz=1
    const holes=b.holes,count=1+(holes?holes.length:0)
    for(let k=0;k<count;k++){
      const line=k?holes[k-1]:b.line
      for(let i=1;i<line.length;i++){
        const a=line[i-1][0],c=line[i-1][1],dx=line[i][0]-a,dz=line[i][1]-c
        const f=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)))
        const ex=x-a-dx*f,ez=z-c-dz*f,d=Math.hypot(ex,ez)
        if(d>=best)continue
        const l=Math.hypot(dx,dz)||1
        best=d
        if(d>1e-6){nx=ex/d;nz=ez/d}else{nx=-dz/l;nz=dx/l}
      }
    }
    return [nx,nz]
  }
  // Box frame as in city.js inside(): u across the width, v along the depth.
  const c=b.c??Math.cos(b.a||0),s=b.s??Math.sin(b.a||0),X=x-b.x,Z=z-b.z
  const u=X*c-Z*s,v=Z*c+X*s,su=u<0?-1:1,sv=v<0?-1:1
  return Math.abs(u)-b.w/2>Math.abs(v)-b.d/2?[su*c,-su*s]:[sv*s,sv*c]
}
// Split a hit at speed along unit travel direction (ux,uz) against normal n
// into the part into the wall and the part along it.
export function split(speed,ux,uz,[nx,nz]){
  const into=Math.max(0,-(ux*nx+uz*nz))
  return {normal:speed*into,along:speed*Math.sqrt(Math.max(0,1-into*into)),into}
}
// Wear added by a hit at this normal speed: zero up to a scrape, then a
// smooth curve (no steps) that reaches a full wreck at wreckSpeed.
export function dent(normal){
  const x=Math.max(0,(normal-scrape)/(wreckSpeed-scrape))
  return Math.min(3,3*x**1.5)
}
// New wear after a hit, kept to two decimals for the wire; exactly 3 when wrecked.
// firm (thing-rules.js) is 1 for the ordinary car, more for one that stands more.
export const crashWear=(previous,normal,firm=1)=>Math.min(3,Math.round(((previous||0)+dent(normal)/firm)*100)/100)
// How far a rider thrown off a two-wheeler travels at this speed.
export const throwDistance=speed=>Math.min(throwCap,throwTime*Math.max(0,speed||0))
