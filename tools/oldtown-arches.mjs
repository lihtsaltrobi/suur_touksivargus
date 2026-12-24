// B1963: a mapped path that runs through a house of the old town goes through it under an arch, as Tallinn's yards are reached: the plan
// (what one walks into) is open there, the house stands on over it, with side walls and a ceiling. Pure; tidy-oldtown.mjs uses it.
// Lists are metres from the house's middle, [x,z]. plan: [outline, …yards], wound against each other, the outside on the right.
import {ShapeUtils,Vector2} from '../public/vendor/three.module.min.js'
import {clip,inside,areaOf} from './oldtown-roofs.mjs'

// high: the arch over the path; side: how much wider than the path on each side; least: the narrowest (a moped and its rider).
export const ARCH={high:3.2,side:.3,least:2.8}
// The stretches of the paths inside the plan, as rectangles {q: [4 corners], …}. A path that ends in the house and meets no other there
// (a door) opens nothing. ways: [{width, line: [[x,z], …]}].
export function openings(plan,ways){
  const quads=[],step=.25;let doors=0
  for(const w of ways){
    const {line}=w,half=Math.max(ARCH.least/2,w.width/2+ARCH.side),at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
    const long=at.at(-1),pt=s=>{let i=1;while(i<line.length-1&&at[i]<s)i++;const t=(s-at[i-1])/(at[i]-at[i-1]||1);return line[i-1].map((v,k)=>v+(line[i][k]-v)*t)}
    const on=[];for(let s=0;s<=long+1e-9;s+=step)on.push(inside(plan,...pt(Math.min(s,long))))
    for(let i=0;i<on.length;i++){
      if(!on[i])continue
      let j=i;while(on[j+1])j++
      const shut=s=>!ways.some(o=>o!==w&&o.line.some(p=>Math.hypot(p[0]-pt(s)[0],p[1]-pt(s)[1])<.6)),s0=i*step,s1=Math.min(long,j*step)
      if(i===0&&shut(0)||j===on.length-1&&shut(long)||s1-s0<.5){if(s1-s0>=.5)doors+=s1-s0;i=j;continue}
      const from=Math.max(0,s0-1),to=Math.min(long,s1+1)
      for(let k=1;k<line.length;k++){
        const u=Math.max(from,at[k-1]),v=Math.min(to,at[k]);if(v-u<.05)continue
        const L=at[k]-at[k-1],d=line[k].map((c,n)=>(c-line[k-1][n])/L),a=line[k-1].map((c,n)=>c+d[n]*(u-at[k-1]-(k>1&&u===at[k-1]?half*.6:i===0&&u===0?half:0))),b=line[k-1].map((c,n)=>c+d[n]*(v-at[k-1]+(k<line.length-1&&v===at[k]?half*.6:j===on.length-1&&v===long?half:0)))
        quads.push([[a[0]-d[1]*half,a[1]+d[0]*half],[a[0]+d[1]*half,a[1]-d[0]*half],[b[0]+d[1]*half,b[1]-d[0]*half],[b[0]-d[1]*half,b[1]+d[0]*half]])
      }
      i=j
    }
  }
  return {quads,doors}
}
const cutOff=(loops,n,d)=>{while(loops.some(l=>l.some(p=>Math.abs(p[0]*n[0]+p[1]*n[1]-d)<1e-4)))d+=2.3e-4;const m=loops.map(l=>l.map(()=>0));return [clip(loops,m,n,d,0).loops,clip(loops,m,[-n[0],-n[1]],-d,0).loops]}
// Loops as plans, each outline with its own yards.
const plansOf=loops=>loops.filter(l=>areaOf([l])>.4).map((l,_,all)=>[l,...loops.filter(h=>areaOf([h])<-.05&&inside([l],...h[0])&&!all.some(o=>o!==l&&areaOf([o])<areaOf([l])&&inside([o],...h[0])))])
// The plan with the arches out of it: {plans: what is left, open: the ground under the arches, as plans, doors: metres of path to a door}.
export function arched(plan,ways){
  const {quads,doors}=openings(plan,ways);let rest=[plan];const open=[]
  for(const q of quads)rest=rest.flatMap(p=>{
    const out=[];let mid=p
    for(let i=0;i<4&&mid.length;i++){
      const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let n=[(b[1]-a[1])/L,-(b[0]-a[0])/L];if((c[0]-a[0])*n[0]+(c[1]-a[1])*n[1]>0)n=n.map(v=>-v)
      const [ins,off]=cutOff(mid,n,a[0]*n[0]+a[1]*n[1]);out.push(...plansOf(off));mid=ins
    }
    if(!mid.length)return [p]
    open.push(...plansOf(mid));return out
  })
  return {plans:rest,open,doors}
}
// Whether a point lies under an arch.
export const under=(arch,x,z)=>arch.open.some(p=>inside(p,x,z))
// The runs of a → b that are open (true) and shut, by a point just inside the house: [[t0, t1, open], …].
export function runs(a,b,open){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/.1)),out=[]
  for(let i=0;i<n;i++){const t=(i+.5)/n,o=!!open(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),l=out.at(-1);if(l&&l[2]===o)l[1]=(i+1)/n;else out.push([i/n,(i+1)/n,o])}
  return out
}
// The arch's own surfaces: side walls [a, b] looking into it, and the triangles [p, q, r] of its ceiling.
export function lining(arch){
  const sides=[],ceiling=[]
  for(const p of arch.plans)for(const l of p)l.forEach((a,i)=>{
    const b=l[(i+1)%l.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)return
    const out=[(b[1]-a[1])/L*.06,-(b[0]-a[0])/L*.06]
    for(const [s,t,o] of runs(a,b,(x,z)=>under(arch,x+out[0],z+out[1])))if(o&&(t-s)*L>.15)sides.push([s,t].map(k=>a.map((v,c)=>v+(b[c]-v)*k)))
  })
  for(const p of arch.open){const pts=p.flat();for(const t of ShapeUtils.triangulateShape(p[0].map(q=>new Vector2(...q)),p.slice(1).map(l=>l.map(q=>new Vector2(...q)))))ceiling.push(t.map(i=>pts[i]))}
  return {sides,ceiling}
}
