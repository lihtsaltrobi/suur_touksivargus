// B2432: the clouds. They go with the game's wind (wind-rules.js travel), stand small and few in a fair sky, swell and close up as the forecast's cloud
// rises, before the first drop falls, tower up in a thunderstorm and thin out again after it. All from the shared clock and weather, so everybody has the
// same cloud overhead and its shadow (cloudshade-rules.js) at the same place. Pure: clouds.js draws them, weather-paint.js has the same sums as GLSL.
import {travel} from './wind-rules.js'
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
// The sky repeats itself every `period` metres, SIDE cells of CELL: as far as one sees them, so each is drawn once, where it is nearest to the eye.
export const SIDE=8,CELL=255,period=SIDE*CELL
// Above the tallest landmark, Oleviste at 124 m. high: the heights of their flat undersides.
export const high=[166,216]
// How much faster or slower than the air by the ground they go.
export const SHARE=.4
const some=(a,b,c)=>{let t=Math.imul(a*73856093^b*19349663^c*83492791,0x5bd1e995);t^=t>>>15;t=Math.imul(t,0x2c1b3c6d);t^=t>>>12;t=Math.imul(t,0x297a2d39);return((t^t>>>15)>>>0)/4294967296}
// The clouds of one period: {x, z, y: the underside, rank: 0 the one that is always there to 1 the last to come, puffs: [{x, y, z, r, h, seed}] from its middle}.
let made=null
export function clouds(){
  if(made)return made
  const out=[]
  for(let i=0;i<SIDE;i++)for(let j=0;j<SIDE;j++){
    const r=k=>some(i+1,j+1,k),size=1.05+.95*r(1)**1.5,turn=(r(2)-.5)*1.3,c=Math.cos(turn),s=Math.sin(turn),puffs=[]
    const put=(u,v,y,q,h)=>puffs.push({x:u*c+v*s,y,z:v*c-u*s,r:q,h,seed:r(40+puffs.length)})
    // A row of five along it, the middle ones the largest, and three heaped on them.
    for(let n=-2;n<=2;n++)put((n*17+(r(10+n)-.5)*9)*size,(r(15+n)-.5)*16*size,0,(20-3.6*Math.abs(n)+5*r(20+n))*size,(12-2.9*Math.abs(n)+4*r(25+n))*size)
    for(let n=0;n<3;n++)put(((n-1)*13+(r(30+n)-.5)*10)*size,(r(33+n)-.5)*13*size,(7+5*r(36+n))*size,(12+5*r(38+n))*size,(10+5*r(43+n))*size)
    out.push({x:(i+.18+.64*r(3))*CELL,z:(j+.18+.64*r(4))*CELL,y:high[0]+(high[1]-high[0])*r(5),rank:0,order:r(6),size,puffs})
  }
  ;[...out].sort((a,b)=>a.order-b.order).forEach((c,k)=>c.rank=k/(out.length-1))
  return made=out
}
// How the sky of this cloud (0-1, the forecast's) is: cover: up to which rank they stand; full: how large the grown ones are; wide: how far they spread to the
// sides, closing up; tall: how high they heap.
export function skyOf(cloud,out={}){
  const c=clamp(cloud)
  out.cover=.42+1.15*c;out.full=.85+.45*smooth(.1,.9,c);out.wide=1+1.3*smooth(.3,.95,c);out.tall=1+.25*smooth(.2,.7,c)+.55*smooth(.84,1,c)
  return out
}
// The size of a cloud of this rank under that sky, 0 (not there) and up.
export const grown=(rank,sky)=>sky.full*smooth(0,.4,sky.cover-.84*rank)
// How far the sky has gone at a moment of the shared clock, metres in one period.
const way=[0,0]
export function drift(seconds,out={x:0,z:0}){
  travel(seconds,way)
  for(const [k,i] of [['x',0],['z',1]]){const v=way[i]*SHARE%period;out[k]=v<0?v+period:v}
  return out
}
// An icosahedron with each face cut in four: 42 points, 80 faces.
export function ball(){
  const t=(1+Math.sqrt(5))/2,P=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit),F=[],mid=new Map()
  const between=(a,b)=>{const k=a<b?a*64+b:b*64+a;if(!mid.has(k)){mid.set(k,P.length);P.push(unit(P[a].map((v,i)=>v+P[b][i])))}return mid.get(k)}
  for(const [a,b,c] of [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]){
    const d=between(a,b),e=between(b,c),f=between(c,a);F.push([a,d,f],[d,b,e],[f,e,c],[d,e,f])
  }
  return {points:P,faces:F}
}
function unit(p){const l=Math.hypot(...p);return p.map(v=>v/l)}
