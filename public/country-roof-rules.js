// B2262: the roofs of the countryside (country-house-rules.js): two slopes of corrugated sheet that stand out over the walls, with gables that
// are walls, or one slope over a shed. A plan that is no rectangle has its roof over the largest rectangle in it and the rest (a porch, an
// annexe) under a low roof at the eaves. Pure lists of corners for facade-walls.js; every point is [x, z] or [x, y, z].
import {within} from './roadway.js'

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=v=>Math.hypot(v[0],v[1])
// The largest rectangle along the plan's longest wall that lies in it: {ring: four corners [x, z] round it, share of the plan}; null for a
// plan with too many corners or none that holds half of it. line: the plan without its closing point.
export function mainRect(line,share=.55){
  const n=line.length
  if(n<4||n>14)return null
  let best=0,tx=1,tz=0,all=0
  for(let i=0;i<n;i++){const a=line[i],b=line[(i+1)%n],v=sub(b,a),l=len(v);all+=a[0]*b[1]-b[0]*a[1];if(l>best){best=l;tx=v[0]/l;tz=v[1]/l}}
  all=Math.abs(all)/2
  const [ox,oz]=line[0],P=line.map(([x,z])=>[(x-ox)*tx+(z-oz)*tz,-(x-ox)*tz+(z-oz)*tx])
  const cuts=k=>{const v=P.map(p=>p[k]).sort((a,b)=>a-b),out=[];for(const x of v)if(!out.length||x-out.at(-1)>.25)out.push(x);return out}
  const U=cuts(0),V=cuts(1),nu=U.length-1,nv=V.length-1
  if(nu<1||nv<1)return null
  const closed=[...P,P[0]],inn=(u,v)=>within(closed,u,v)
  const cell=[];for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const at=(f,g)=>inn(U[i]+(U[i+1]-U[i])*f,V[j]+(V[j+1]-V[j])*g);cell.push(at(.5,.5)&&at(.08,.08)&&at(.92,.08)&&at(.08,.92)&&at(.92,.92))}
  let top=null
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)for(let k=i;k<nu;k++){
    let ok=true
    for(let m=j;m<nv&&ok;m++){
      for(let q=i;q<=k;q++)if(!cell[m*nu+q]){ok=false;break}
      if(!ok)break
      const a=(U[k+1]-U[i])*(V[m+1]-V[j]);if(!top||a>top.a)top={a,u0:U[i],u1:U[k+1],v0:V[j],v1:V[m+1]}
    }
  }
  if(!top||top.a<all*share)return null
  const back=(u,v)=>[ox+u*tx-v*tz,oz+u*tz+v*tx]
  return {ring:[back(top.u0,top.v0),back(top.u1,top.v0),back(top.u1,top.v1),back(top.u0,top.v1)],share:top.a/all}
}
// The roof of a plan (line without its closing point) from low (the eaves) to high (the ridge). over: how far it stands out; lean: one slope
// for a shed, its high side the one front(a, b) says is the front. {plan: for roofFrom(), sheets: [[p, q, r, s, run]…] each from its eave p-q
// up to its ridge, run the metres up the slope, ends: [[a, b, tip | null, ya, yb]…] the walls over the eaves, edges: [[p, q]…] the rims,
// ridge: [[x,z],[x,z]], main: its rectangle where the plan is another one} or null.
export function countryRoof(line,low,high,{over=.4,lean=false,flip=false}={}){
  const rect=mainRect(line);if(!rect)return null
  let [a,b,c,d]=rect.ring
  if(len(sub(b,a))>len(sub(d,a)))[a,b,c,d]=[b,c,d,a] // a-b an end, a-d a long side
  const width=len(sub(b,a)),length=len(sub(d,a)),rise=high-low
  if(width<1.6||length<1.8||!(rise>.15))return null
  const w=[(b[0]-a[0])/width,(b[1]-a[1])/width],l=[(d[0]-a[0])/length,(d[1]-a[1])/length]
  const at=(p,u,v,y)=>[p[0]+w[0]*u+l[0]*v,y,p[1]+w[1]*u+l[1]*v],o=Math.min(over,width*.2)
  const main=rect.share<.985?rect.ring:null
  if(lean){
    if(flip){[a,b,c,d]=[c,d,a,b];w[0]=-w[0];w[1]=-w[1];l[0]=-l[0];l[1]=-l[1]} // the high side is b-c
    const k=rise/width,lo=low-k*o,hi=high+k*o
    const sheet=[at(a,-o,-o,lo),at(d,-o,o,lo),at(c,o,o,hi),at(b,o,-o,hi)]
    return {plan:{kind:'lean',low,rise,x:a[0],z:a[1],dx:w[0],dz:w[1],width,line:main&&[...rect.ring,rect.ring[0]]},main,
      sheets:[[...sheet,Math.hypot(width+2*o,rise+2*k*o)]],ends:[[a,b,null,low,high],[b,c,null,high,high],[d,c,null,low,high]],
      rims:[[sheet[0],sheet[1]],[sheet[0],sheet[3]],[sheet[1],sheet[2]],[sheet[3],sheet[2]]],ridge:[b,c],w,l,width,length}
  }
  const half=width/2,k=rise/half,lo=low-k*o,m=[a[0]+w[0]*half,a[1]+w[1]*half],e=[d[0]+w[0]*half,d[1]+w[1]*half]
  const r0=at(m,0,-o,high),r1=at(e,0,o,high),p0=at(a,-o,-o,lo),p1=at(d,-o,o,lo),q0=at(b,o,-o,lo),q1=at(c,o,o,lo),run=Math.hypot(half+o,rise+k*o)
  return {plan:{kind:'pitched',top:high,rise,x:m[0],z:m[1],dx:w[0],dz:w[1],width,line:main&&[...rect.ring,rect.ring[0]]},main,
    sheets:[[p0,p1,r1,r0,run],[q1,q0,r0,r1,run]],ends:[[a,b,m,low,low],[d,c,e,low,low]],
    rims:[[p0,p1],[q0,q1],[p0,r0],[q0,r0],[p1,r1],[q1,r1]],ridge:[m,e],w,l,width,length}
}
