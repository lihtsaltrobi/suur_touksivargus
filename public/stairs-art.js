// B2157: draws the mapped stairs of a tile (stairs-rules.js): one mesh for all of them, treads with a light edge, their fronts and sides down
// to the ground, and the handrails. Made once with the tile, a stair in several steps; nothing here runs in a frame. What it draws at
// body height stops a player: the rails and the high sides are among the tile's railings (docs/solids.md).
import {T,group} from './art.js'
import {terrain} from './streets.js'
import {inside} from './shapes.js'
import {railing} from './props-rules.js'
import {late} from './build-steps.js'
import {builder,bar,outsideSteps} from './vabaduse-art.js'
import {stairsIn,treadsOf,railsOf,edgesOf,topAt,RAIL} from './stairs-rules.js'

const rgb=hex=>new T.Color(hex).toArray(),noise=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
// What it is made of (the map's surface): stone, concrete, wood, a steel grid: the tread, its edge, the front.
const looks=[[0xa39f95,0xc2beb3,0x6b6860],[0xa9aaa7,0xc4c5c1,0x6f7170],[0x8d7355,0xa98f6d,0x57452f],[0x7b8085,0x9aa0a5,0x4a4e52]].map(l=>l.map(rgb)),iron=rgb(0x35393c)
const cross=(a,b,c,d)=>{const s=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return s(a,b,c)*s(a,b,d)<0&&s(c,d,a)*s(c,d,b)<0}
// Each stair is drawn by the tile its middle lies in.
export const drawnBy=t=>t.grid?stairsIn(t.grades).filter(g=>{let k=1;while(k<g.line.length-1&&g.line[k][3]<g.length/2)k++;const [a,b]=[g.line[k-1],g.line[k]],f=(g.length/2-a[3])/(b[3]-a[3]||1);return Math.round((a[0]+(b[0]-a[0])*f)/300)*300===t.x&&Math.round((a[1]+(b[1]-a[1])*f)/300)*300===t.z}):[]
export function* stairs(t){
  const list=drawnBy(t);if(!list.length)return
  const B=builder(4,[t.x,t.z])
  for(const g of list){yield* flight(t,g,B);if(late())yield}
  const mesh=yield* B.meshing(yield* outsideSteps(),'Trepid')
  mesh.castShadow=mesh.receiveShadow=true;group(t.g,t.x,0,t.z).add(mesh)
}
function* flight(t,g,B){
  const [top,lip,front]=looks[g.of||0],edge=edgesOf(g),low=p=>terrain(t,p[0],p[1])
  for(const [n,q] of treadsOf(g).entries()){
    if(late())yield
    const at=[q.s0,...q.mid,q.s1],h=s=>q.front+(q.back-q.front)*(s-q.s0)/(q.s1-q.s0),k=.93+.13*noise(n,g.length),nose=q.step?q.s0+.05:q.s0
    const put=(from,to,tint,k)=>{const l=[from,...q.mid.filter(s=>s>from&&s<to),to];for(let i=1;i<l.length;i++){
      const [a,b]=[l[i-1],l[i]],[p,r,u,v]=[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];B.face([[p[0],h(a),p[1]],[r[0],h(b),r[1]],[u[0],h(b),u[1]],[v[0],h(a),v[1]]],[0,1,0],tint,k)}}
    put(nose,q.s1,top,k);if(q.step)put(q.s0,nose,lip,1)
    const [a,b]=[edge(q.s0,-1),edge(q.s0,1)],back=edge(q.s1,0)
    if(q.step||!n){const foot=q.step&&n?q.front-q.rise-.03:Math.min(low(a),low(b))-.15;B.upright(a,b,[foot,foot],[q.front,q.front],back,front)}
    // Its sides, where the ground does not reach up to them; and the back of the last.
    const mid=edge((q.s0+q.s1)/2,0)
    for(const side of [-1,1])for(let i=1;i<at.length;i++){
      const u=edge(at[i-1],side),v=edge(at[i],side),x=low(u),z=low(v);if(x>h(at[i-1])&&z>h(at[i]))continue
      B.upright(u,v,[Math.min(x,h(at[i-1]))-.15,Math.min(z,h(at[i]))-.15],[h(at[i-1]),h(at[i])],mid,front,1.25)
    }
    if(q.s1>g.length-.01){const u=edge(q.s1,-1),v=edge(q.s1,1);B.upright(u,v,[low(u)-.15,low(v)-.15],[q.back,q.back],mid,front,1.25)}
  }
  yield* rails(t,g,B)
}
function* rails(t,g,B){
  const lines=RAIL.in.filter(i=>i<g.half-.5).map(i=>edgesOf(g,i)),lanes=new Map(),[x0,z0,x1,z1]=g.box,by=t.solids.filter(b=>b.x===undefined&&b.minX===undefined||(b.maxX??b.x+b.w+b.d)>x0-3&&(b.minX??b.x-b.w-b.d)<x1+3&&(b.maxZ??b.z+b.w+b.d)>z0-3&&(b.minZ??b.z-b.w-b.d)<z1+3)
  if(late())yield
  const edge=edgesOf(g),own=w=>w.line.every(p=>Math.min(...g.line.map((q,k)=>k?gap(g.line[k-1],q,p):Infinity))<g.half)
  // The paths that come in from the side, and the doors: no rail across them.
  const ways=t.ways.filter(w=>w.line.some((p,k)=>k&&Math.min(p[0],w.line[k-1][0])<x1+3&&Math.max(p[0],w.line[k-1][0])>x0-3&&Math.min(p[1],w.line[k-1][1])<z1+3&&Math.max(p[1],w.line[k-1][1])>z0-3)&&!own(w))
  // A post stands a hand clear of the walls, with their sills and frames: beside one the rail goes further in over the steps.
  const lane=(s,side)=>{const k=side*(s+1);let i=lanes.get(k);if(i===undefined){const y=topAt(g,s);lanes.set(k,i=lines.findIndex(l=>{const [x,z]=l(s,side);return !by.some(b=>b.h>y+.4&&!(b.base>y+1)&&inside(b,x,z,.3))}))}return i}
  const free=(s,side)=>lane(s,side)>=0,line=(s,side)=>side?lines[Math.max(0,lane(s,side))](s,side):lines[0](s,0)
  const open=(a,b,side)=>{const p=line(a,side),q=line(b,side),u=line(a,0),v=line(b,0);return !ways.some(w=>w.line.some((e,k)=>k&&(cross(w.line[k-1],e,p,q)||gap(p,q,e)<.7&&gap(u,v,e)<g.half+.6)))}
  const high=s=>topAt(g,s)
  for(const {side,at} of railsOf(g,free,open)){
    for(const [i,s] of at.entries()){
      if(late())yield
      const [x,z]=line(s,side),y=high(s);bar(B,[x,y+RAIL.high,z],[x,y-.05,z],.045,iron)
      if(!i)continue
      const r=at[i-1],[u,v]=line(r,side),w=walked(g,r),h=walked(g,s)
      bar(B,[u,w+RAIL.high,v],[x,h+RAIL.high,z],.055,iron)
      t.railings.push(railing(u,v,x,z,.08,Math.max(w,h)+RAIL.high,Math.min(w,h,terrain(t,u,v),terrain(t,x,z))-.3))
    }
  }
  // Its sides where they stand over the ground beside them: one does not walk in through them.
  for(const side of [-1,1])for(let s=0;s<g.length-.1;s+=1){
    if(late())yield
    const e=Math.min(g.length,s+1),h=walked(g,e);let over=0,out=Infinity
    for(const v of [s,(s+e)/2,e]){const m=edge(v,side),c=edge(v,0),l=Math.hypot(m[0]-c[0],m[1]-c[1])||1;for(const o of [.1,.5]){const y=terrain(t,m[0]+(m[0]-c[0])/l*o,m[1]+(m[1]-c[1])/l*o);over=Math.max(over,topAt(g,v)-y);out=Math.min(out,y)}}
    if(over>.45)t.railings.push(railing(...edge(s,side),...edge(e,side),.08,Math.max(h,walked(g,s)),out-.5))
  }
}
// The height one goes along at s: the line over the treads' inner edges.
function walked(g,s){const l=g.line;let k=1;while(k<l.length-1&&l[k][3]<s)k++;const a=l[k-1],b=l[k],f=b[3]>a[3]?Math.max(0,Math.min(1,(s-a[3])/(b[3]-a[3]))):0;return a[2]+(b[2]-a[2])*f}
const gap=(a,b,p)=>{const dx=b[0]-a[0],dz=b[1]-a[1],f=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-dx*f,p[1]-a[1]-dz*f)}
