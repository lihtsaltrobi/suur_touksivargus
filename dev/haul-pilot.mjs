// B2113: who drives the lorry in the tests and in dev/haul-check.mjs, with nothing but what a player has: the pedals and the wheel, on keys
// (−1, 0, 1) or a stick. Pure.
import * as H from '../public/haul-rules.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lock=Math.tan(40*Math.PI/180)/3.8
// Forwards along a line of [x, z], no faster than top. s: {i}: how far along it is. Gives {gas, wheel, left: metres to its end}.
export function along(line,p,s,{top=8,ahead=6.5,grip=1.6}={}){
  s.i??=0;const far=i=>Math.hypot(line[i][0]-p.x,line[i][1]-p.z)
  // The nearest point within the next metres, never back.
  let best=far(s.i),at=s.i;for(let i=s.i+1,l=0;i<line.length&&l<14;i++){l+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);const d=far(i);if(d<=best){best=d;at=i}}s.i=at
  let j=s.i,l=0;const reach=ahead+Math.max(0,p.speed||0)*.55;while(j<line.length-1&&l<reach){l+=Math.hypot(line[j+1][0]-line[j][0],line[j+1][1]-line[j][1]);j++}
  let left=0;for(let i=s.i;i<line.length-1;i++)left+=Math.hypot(line[i+1][0]-line[i][0],line[i+1][1]-line[i][1])
  const dx=line[j][0]-p.x,dz=line[j][1]-p.z,side=-(dx*Math.cos(p.a)-dz*Math.sin(p.a)),d2=dx*dx+dz*dz,c=2*side/(d2||1)
  // Slower where the way bends within the next metres.
  let bend=0,k=s.i,m=0;while(k<line.length-2&&m<12+(p.speed||0)*2.2){const a=Math.atan2(line[k+1][0]-line[k][0],line[k+1][1]-line[k][1]),b=Math.atan2(line[k+2][0]-line[k+1][0],line[k+2][1]-line[k+1][1]);bend=Math.max(bend,Math.abs(H.wrap(b-a))/Math.max(1.5,Math.hypot(line[k+2][0]-line[k+1][0],line[k+2][1]-line[k+1][1])));m+=Math.hypot(line[k+1][0]-line[k][0],line[k+1][1]-line[k][1]);k++}
  const v=Math.min(top,Math.sqrt(grip/Math.max(.004,bend)),Math.max(1.2,Math.sqrt(2*1.3*left)))
  return {gas:(p.speed||0)<v-.3?1:(p.speed||0)>v+.8?-1:0,wheel:clamp(c/lock,-1,1),left}
}
// The same line with a point every two metres.
export function dense(line,step=2){const l=[line[0]];for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,d]=line[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)/step));for(let k=1;k<=n;k++)l.push([a+(c-a)*k/n,b+(d-b)*k/n])}return l}
// Backwards onto a bay: how far the trailer shall be bent so that its axles come onto the bay's line. side: metres its axles stand to the
// yard's right (u) of the line, turn: its heading against the bay's.
export function bendFor(side,turn,most=.5){return clamp(-1.9*(turn-clamp(side*.24,-.5,.5)),-most,most)}
export function back(q,bay,p,t,{top=1.3,level='normal'}={}){
  const a=H.toYard(q,...H.along(t,H.T.reach)),d=H.docking(q,bay,t),want=bendFor(a.u-H.yard.bays[bay],d.turn),bend=H.bendOf(t,p),full=level==='strong'?.8:1.35
  const v=d.gap<1.2?.35:d.gap<4?.8:top
  return {gas:-(p.speed||0)<v-.1?-1:-(p.speed||0)>v+.25?1:0,wheel:clamp(want/full,-1,1),err:want-bend,want,...d}
}
// The way into a yard to stand straight before a bay, facing the street: in at one side, round, and out towards the gate. In u, v.
export function turnIn(bay){
  const u=H.yard.bays[bay],s=u>0?1:-1,from=-s*(u*s>8?6:10),r=(u-from)*s/2,l=[];for(let v=-3;v<16;v+=1)l.push([from,v])
  for(let i=0;i<=24;i++){const a=Math.PI*i/24;l.push([from+s*(r-Math.cos(a)*r),16+Math.sin(a)*Math.min(r,10)])}
  for(let v=15;v>=-1.5;v-=1)l.push([u,v]);return l
}
