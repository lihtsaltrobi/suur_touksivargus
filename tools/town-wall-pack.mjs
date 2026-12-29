// B2193: node tools/town-wall-pack.mjs [from to] — makes room in server/oldtown.json.gz for the towers and the town wall that the
// page makes itself (public/town-wall-rules.js). Out go the 3D data's own towers and all its loose pieces of wall; where a
// tower or a wall is one house with its neighbours, it is cut out of that house and the rest stays. In come plain stand-ins of
// the right size, marked STAND_IN: the page draws and builds none of them, the server's walkers go round them, and the ways
// through the gates are open. Run it after tools/pack-oldtown.mjs, tools/tidy-oldtown.mjs and tools/viru-gate-far.mjs; a second
// run changes nothing. The stand-ins come first in a tile, for the Viru gate's tool puts its own last. Far off the towers stay what they were: pointed boxes of public/skyline.bin.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {areaOf,inside} from './oldtown-roofs.mjs'
import {covers,kinds,unpack} from '../public/oldtown-rules.js'
import * as R from '../public/town-wall-rules.js'

const dm=v=>Math.round(v*100)/10,whole=v=>Math.round(v*10)
const height=(a,b,c)=>Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/2
// ---- Cutting a convex ring (corners from east over south to west) out of what a house is made of ----
const sides=ring=>ring.map((a,i)=>{const b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];return {n,d:a[0]*n[0]+a[1]*n[1]}})
// A flat shape of [x, y, z] corners: the parts of it outside the ring.
export function outside(poly,ring){
  const out=[];let mid=poly
  for(const {n,d} of sides(ring)){
    const f=p=>p[0]*n[0]+p[2]*n[1]-d,cut=sign=>{const q=[];mid.forEach((a,i)=>{const b=mid[(i+1)%mid.length],u=f(a)*sign,v=f(b)*sign;if(u>=0)q.push(a);if(u>0&&v<0||u<0&&v>0)q.push(a.map((c,k)=>c+(b[k]-c)*u/(u-v)))});return q}
    const off=cut(1);if(off.length>2)out.push(off);mid=cut(-1);if(mid.length<3)return out
  }
  return out
}
// The lengths of a line from a to b outside it, as [from, to] parts of 1.
export function runs(a,b,ring){
  let t0=0,t1=1;for(const {n,d} of sides(ring)){const u=a[0]*n[0]+a[1]*n[1]-d,v=b[0]*n[0]+b[1]*n[1]-d;if(u>=0&&v>=0)return [[0,1]];if(u>0)t0=Math.max(t0,u/(u-v));else if(v>0)t1=Math.min(t1,u/(u-v))}
  return t0>=t1?[[0,1]]:[[0,t0],[t1,1]].filter(([p,q])=>q-p>1e-6)
}
// A plan, [outline, …yards], without it: plans. Its edges outside the ring and the ring's edges inside it, joined end to end;
// where a corner of one lies on an edge of the other they do not join, and the ring is tried a millimetre wider.
export function without(plan,ring){
  const m=R.middle(ring)
  for(let k=0;k<9;k++){
    const r=ring.map(p=>p.map((v,i)=>m[i]+(v-m[i])*(1+k*.00037))),loops=bitten(plan,r)
    if(loops)return loops.filter(l=>areaOf([l])>.4).map(l=>[l,...loops.filter(h=>areaOf([h])<-.05&&inside([l],...h[0]))])
  }
  throw Error('no way round '+ring[0])
}
function bitten(plan,ring){
  const parts=[],at=(a,b,t)=>a.map((c,k)=>c+(b[k]-c)*t)
  for(const l of plan)l.forEach((a,i)=>{const b=l[(i+1)%l.length];for(const [u,v] of runs(a,b,ring)){const p=at(a,b,u),q=at(a,b,v),c=at(p,q,.5);if(!R.within(ring,...c))parts.push([p,q])}})
  ring.forEach((a,i)=>{
    const b=ring[(i+1)%ring.length],cuts=[0,1]
    for(const l of plan)l.forEach((p,i)=>{const q=l[(i+1)%l.length],u=[b[0]-a[0],b[1]-a[1]],v=[q[0]-p[0],q[1]-p[1]],d=u[0]*v[1]-u[1]*v[0];if(Math.abs(d)<1e-9)return;const s=((p[0]-a[0])*v[1]-(p[1]-a[1])*v[0])/d,t=((p[0]-a[0])*u[1]-(p[1]-a[1])*u[0])/d;if(s>0&&s<1&&t>=0&&t<=1)cuts.push(s)})
    cuts.sort((p,q)=>p-q);for(let k=1;k<cuts.length;k++){const p=at(a,b,cuts[k-1]),q=at(a,b,cuts[k]);if(inside(plan,...at(p,q,.5)))parts.push([q,p])}
  })
  const loops=[],far=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);let left=parts.filter(([p,q])=>far(p,q)>1e-6)
  while(left.length){
    const l=[left.shift()];while(far(l.at(-1)[1],l[0][0])>1e-4){const i=left.findIndex(p=>far(p[0],l.at(-1)[1])<1e-4);if(i<0)return null;l.push(...left.splice(i,1))}
    loops.push(l.map(p=>p[0]))
  }
  return loops
}
// ---- What each tower and wall takes out ----
// cut: gone wherever it is; near: a piece that lies in it whole is the old tower's, if it reaches over `over` metres above the sea.
const wallRing=q=>{const {row}=q[0],a=q[0].a,b=q.at(-1).b,c0=row.wall[0],c1=row.ledge?.[0]??row.wall[1],r=[R.over(a,c0),R.over(b,c0),R.over(b,c1),R.over(a,c1)];return areaOf([r])<0?r.reverse():r}
const straight=list=>{const out=[];for(const q of list){const l=out.at(-1);if(l&&l.at(-1).row===q.row&&l.at(-1).n===q.n&&l.at(-1).b===q.a)l.push(q);else out.push([q])}return out}
export const regions=[
  ...R.towers.map(t=>({id:t.id,cut:R.grown(t.shaft,-.1),plan:t.edge,near:R.grown(t.edge,t.id==='margareeta'?.9:3.6),over:t.id==='margareeta'?0:t.eaves-4})),
  ...straight(R.lengths).map(q=>({id:q[0].row.id,wall:true,cut:wallRing(q),plan:wallRing(q),near:R.grown(wallRing(q),.35),over:Math.max(...[q[0].a.top,q.at(-1).b.top,...(q[0].row.roof??[]).map(v=>v[1])].filter(v=>v!==undefined))-1.2}))
].map(r=>({...r,x0:Math.min(...r.near.map(p=>p[0])),x1:Math.max(...r.near.map(p=>p[0])),z0:Math.min(...r.near.map(p=>p[1])),z1:Math.max(...r.near.map(p=>p[1]))}))
const triangles=(list,x,y,z)=>{const out=[];for(let i=0;i<list.length;i+=10)out.push({cover:list[i],q:[1,4,7].map(k=>[x+list[i+k]/10,y+list[i+k+1]/10,z+list[i+k+2]/10])});return out}
// The square metres of a house's roof in a ring.
export const share=(h,ring)=>triangles(h[9],h[2],h[3]??0,h[4]).reduce((s,{q})=>s+height(...q)-outside(q,ring).reduce((s,p)=>{for(let i=2;i<p.length;i++)s+=height(p[0],p[i-1],p[i]);return s},0),0)
const touches=(h,r)=>{const R_=60;return h[2]>r.x0-R_&&h[2]<r.x1+R_&&h[4]>r.z0-R_&&h[4]<r.z1+R_}
export function cutOut(h,list){
  const [,,x,y,z]=h,roofs=[],walls=[],gables=[]
  let tris=triangles(h[9],x,y,z).map(t=>({cover:t.cover,p:t.q})),ends=[];for(let i=0;i<h[8].length;i+=9)ends.push({p:[0,3,6].map(k=>[x+h[8][i+k]/10,y+h[8][i+k+1]/10,z+h[8][i+k+2]/10])})
  let quads=[];for(let i=0;i<h[7].length;i+=7){const [ax,az,bx,bz,l,t,blind]=h[7].slice(i,i+7);quads.push({a:[x+ax/10,z+az/10],b:[x+bx/10,z+bz/10],l,t,blind})}
  let plans=h[5].map((f,i)=>[f,...h[6][i]||[]].map(f=>{const l=[];for(let i=0;i<f.length;i+=2)l.push([x+f[i]/10,z+f[i+1]/10]);return l})).map(p=>p.map((l,i)=>(areaOf([l])<0)===!i?[...l].reverse():l))
  for(const r of list){
    const old=(pts,top)=>top>r.over&&pts.every(p=>R.within(r.near,p[0],p.at(-1)))
    const trim=t=>outside(t.p,r.cut).filter(p=>!old(p,Math.max(...p.map(v=>v[1])))).map(p=>({...t,p}))
    tris=tris.flatMap(trim);ends=ends.flatMap(trim)
    quads=quads.flatMap(q=>runs(q.a,q.b,r.cut).map(([u,v])=>({...q,a:q.a.map((c,k)=>c+(q.b[k]-c)*u),b:q.a.map((c,k)=>c+(q.b[k]-c)*v)}))).filter(q=>!old([q.a,q.b],y+q.t/10))
    plans=plans.flatMap(p=>without(p,r.plan)).filter(p=>areaOf(p)>3||!p[0].every(v=>R.within(r.near,...v)))
  }
  const put=(out,p,...first)=>{const c=p.map(v=>[dm(v[0]-x),dm(v[1]-y),dm(v[2]-z)]);for(let i=2;i<c.length;i++){const [a,b,d]=[c[0],c[i-1],c[i]],u=b.map((v,k)=>v-a[k]),w=d.map((v,k)=>v-a[k]);if(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>6)out.push(...first,...a,...b,...d)}}
  for(const t of tris)put(roofs,t.p,t.cover);for(const t of ends)put(gables,t.p)
  for(const q of quads)if(Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1])>.08)walls.push(dm(q.a[0]-x),dm(q.a[1]-z),dm(q.b[0]-x),dm(q.b[1]-z),q.l,q.t,q.blind)
  const flat=l=>l.flatMap(p=>[whole(p[0]-x),whole(p[1]-z)])
  return [h[0],h[1],x,y,z,plans.map(p=>flat(p[0])),plans.map(p=>p.slice(1).map(flat)),walls,gables,roofs]
}
const nearLine=(a,b,x,z)=>{const u=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...u),s=Math.max(-3,Math.min(l+3,((x-a[0])*u[0]+(z-a[1])*u[1])/l));return Math.hypot(a[0]+u[0]/l*s-x,a[1]+u[1]/l*s-z)}
// The old towers were wider than the real ones, so a house that leant on one now stops short of it and shows its inside: its
// walls that end in the open beside a tower go on to it.
export function joinOn(h){
  const near=R.towers.filter(t=>Math.hypot(t.x-h[2],t.z-h[4])<60);if(!near.length)return h
  const q=[];for(let i=0;i<h[7].length;i+=7){const w=h[7].slice(i,i+7);q.push({w,ends:[0,2].map(k=>[h[2]+w[k]/10,h[4]+w[k+1]/10])})}
  const add=[],gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  for(const {w,ends} of q)for(const e of [0,1]){
    const p=ends[e],o=ends[1-e],l=gap(p,o);if(l<.4)continue
    const u=[(p[0]-o[0])/l,(p[1]-o[1])/l],turns=q.some(v=>v.ends.some((c,k)=>{const f=v.ends[1-k],m=gap(c,f);return m>.15&&gap(c,p)<.25&&((c[0]-f[0])*u[0]+(c[1]-f[1])*u[1])/m<.8}))
    if(turns)continue
    for(const t of near){
      if(R.within(t.shaft,...p))break
      let best=null;t.shaft.forEach((a,i)=>{const b=t.shaft[(i+1)%t.shaft.length],v=[b[0]-a[0],b[1]-a[1]],s=Math.max(0,Math.min(1,((p[0]-a[0])*v[0]+(p[1]-a[1])*v[1])/(v[0]**2+v[1]**2))),c=[a[0]+v[0]*s,a[1]+v[1]*s],d=gap(c,p);if(!best||d<best.d)best={c,d}})
      if(best.d<.15||best.d>2.6||h[3]+w[5]/10>t.eaves)continue
      if(t.gate&&[t.gate.line,t.gate.open].some(l=>l.slice(1).some((b,i)=>nearLine(l[i],b,(p[0]+best.c[0])/2,(p[1]+best.c[1])/2)<t.gate.half+.6)))continue // not over the way
      const k=1+.08/best.d,c=[p[0]+(best.c[0]-p[0])*k,p[1]+(best.c[1]-p[1])*k],to=[dm(c[0]-h[2]),dm(c[1]-h[4])],from=[w[e*2],w[e*2+1]]
      add.push(...(e?[...from,...to]:[...to,...from]),w[4],w[5],1)
    }
  }
  if(add.length)h[7]=[...h[7],...add]
  return h
}
// ---- The stand-ins ----
const r1=v=>Math.round(v*10)/10
function standIn(ring,floor,top,peak){
  const m=R.middle(ring),x=r1(m[0]),z=r1(m[1]),y=floor??0,q=ring.map(p=>[whole(p[0]-x),whole(p[1]-z)]),hi=whole(top-y)
  return [kinds.fort,R.STAND_IN,x,floor,z,[q.flat()],[[]],q.flatMap((a,i)=>[...a,...q[(i+1)%q.length],0,hi,1]),[],
    peak?q.flatMap((a,i)=>{const b=q[(i+1)%q.length];return [covers.tiles,a[0],hi,a[1],whole(peak[0]-x),whole(peak[1]-y),whole(peak[2]-z),b[0],hi,b[1]]}):q.slice(2).flatMap((c,i)=>[covers.flat,q[0][0],hi,q[0][1],c[0],hi,c[1],q[i+1][0],hi,q[i+1][1]])]
}
export function standIns(){
  const out={},put=(tile,h)=>(out[tile]??=[]).push(h)
  for(const t of R.towers){
    const m=t.gate,ring=t.solid
    put(t.tile,standIn(ring,t.ground,t.eaves,t.flat?null:[t.x,t.tip,t.z]))
    if(m)out[t.tile].at(-1)[5]=without([ring],gateRing(m)).map(p=>p[0].flatMap(v=>[whole(v[0]-out[t.tile].at(-1)[2]),whole(v[1]-out[t.tile].at(-1)[4])])),out[t.tile].at(-1)[6]=out[t.tile].at(-1)[5].map(()=>[])
  }
  for(const tile of new Set([...R.lengths,...R.rims].map(q=>q.tile)))for(const list of [R.lengths,R.rims])for(const part of R.joined(list.filter(q=>q.tile===tile)))if(!part[0].gate){
    const a=part[0].a,b=part.at(-1).b,{row}=part[0],top=list===R.rims?R.parapets.over:r1(Math.max(a.top??0,b.top??0,...(row.roof??[]).map(v=>v[1]))-R.towers.reduce((s,t)=>Math.hypot(t.x-a.x,t.z-a.z)<Math.hypot(s.x-a.x,s.z-a.z)?t:s).ground)
    put(tile,standIn(wallRing(part),null,Math.max(1.1,top)))
  }
  return out
}
const gateRing=g=>{const [a,b]=[g.open[0],g.open.at(-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*g.half,(b[0]-a[0])/l*g.half],e=[(b[0]-a[0])/l,(b[1]-a[1])/l],p=[a[0]-e[0],a[1]-e[1]],q=[b[0]+e[0],b[1]+e[1]],r=[[p[0]-n[0],p[1]-n[1]],[q[0]-n[0],q[1]-n[1]],[q[0]+n[0],q[1]+n[1]],[p[0]+n[0],p[1]+n[1]]];return areaOf([r])<0?r.reverse():r}
export function pack(data,say=()=>{}){
  const mine=standIns()
  for(const [k,list] of Object.entries(data.tiles)){
    data.tiles[k]=[...mine[k]??[],...list.flatMap(h=>{
      if(h[1]===R.STAND_IN||h[3]===null)return []
      const near=regions.filter(r=>touches(h,r)).map(r=>({...r,m2:share(h,r.cut)})),all=share(h,[[-1e5,-1e5],[1e5,-1e5],[1e5,1e5],[-1e5,1e5]])
      if(h[0]===kinds.fort&&near.some(r=>!r.wall&&share(h,r.plan)>all*.6)){say('out',k,h[2],h[4]);return []}
      const cut=near.filter(r=>r.m2>(r.wall?6:2));if(!cut.length)return [joinOn(h)]
      say('cut',k,h[2],h[4],cut.map(r=>r.id+' '+r.m2.toFixed(1)).join(', '));return [joinOn(cutOut(h,cut))]
    })]
  }
  return data
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const file=new URL('../server/oldtown.json.gz',import.meta.url),[from=file,to=file]=process.argv.slice(2)
  const data=JSON.parse(gunzipSync(readFileSync(from))),count=()=>Object.values(data.tiles).flat().length,was=count()
  pack(data,(...a)=>console.log(...a));const bytes=gzipSync(JSON.stringify(data),{level:9});writeFileSync(to,bytes);console.log(was,'->',count(),'houses,',bytes.length,'bytes')
}
