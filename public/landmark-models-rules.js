// B2004: the famous big buildings of Tallinn in their real shape. server/landmark-shapes.json.gz (baked by
// tools/bake-landmark-shapes.mjs) holds the Land Board's measured walls and roofs; here they become faces that
// landmark-models.js dresses and draws, the solids one bumps into and stands on, and the plain boxes of the skyline
// (tools/skyline-landmarks.mjs). Lennusadam's shells are worked out here instead: the measured ones are too coarse for
// domes. Pure: the server's tools, the tests and the game share it. Heights are metres above the building's base.
import {within} from './roadway.js'

const pair=(a,n)=>{const out=[];for(let i=0;i<a.length;i+=n)out.push(a.slice(i,i+n).map(v=>v/10));return out}
// Newell's normal, as long as the ring's area.
export function normal(r){
  let nx=0,ny=0,nz=0
  for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1])}
  return [nx/2,ny/2,nz/2]
}
// A baked shape as faces {ring [[x,y,z]…], holes, area, n (unit, outward), wall, lo, hi}, in metres from `at`.
export function shapeOf(raw){
  const faces=raw.faces.map(([ring,...holes])=>{
    const r=pair(ring,3),n=normal(r),area=Math.hypot(...n)||1,ys=r.map(p=>p[1])
    return {ring:r,holes:holes.map(h=>pair(h,3)),area,n:n.map(v=>v/area),wall:Math.abs(n[1])/area<.12,lo:Math.min(...ys),hi:Math.max(...ys)}
  })
  const foot=raw.foot.map(f=>f.map(r=>{const l=pair(r,2);l.push([...l[0]]);return l})).filter(f=>f[0].length>3)
  return {at:raw.at,base:raw.base,foot,faces,gaps:raw.gaps||[],ends:raw.ends||[]}
}
// The height of the roof over x, z (metres from `at`), null beside the building. Faces are looked up by squares of 8 m.
export function roofs(shape){
  const cells=new Map(),S=8
  for(const f of shape.faces){
    if(f.wall||f.n[1]<=0)continue
    const X=f.ring.map(p=>p[0]),Z=f.ring.map(p=>p[2]),flat=[...f.ring.map(p=>[p[0],p[2]])];flat.push(flat[0])
    const holes=f.holes.map(h=>[...h,h[0]].map(p=>[p[0],p[2]])),[a,b,c]=f.n,m=[0,1,2].map(k=>f.ring.reduce((s,p)=>s+p[k],0)/f.ring.length)
    const r={flat,holes,lo:f.lo,hi:f.hi,y:(x,z)=>m[1]-(a*(x-m[0])+c*(z-m[2]))/b}
    for(let i=Math.floor(Math.min(...X)/S);i<=Math.floor(Math.max(...X)/S);i++)for(let k=Math.floor(Math.min(...Z)/S);k<=Math.floor(Math.max(...Z)/S);k++){
      const key=i+','+k;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(r)
    }
  }
  return (x,z)=>{
    let best=null
    for(const r of cells.get(Math.floor(x/S)+','+Math.floor(z/S))||[]){
      if(best!==null&&r.hi<=best||!within(r.flat,x,z)||r.holes.some(h=>within(h,x,z)))continue
      const y=Math.max(r.lo,Math.min(r.hi,r.y(x,z)));if(best===null||y>best)best=y
    }
    return best
  }
}
const bounds=line=>({minX:Math.min(...line.map(p=>p[0])),maxX:Math.max(...line.map(p=>p[0])),minZ:Math.min(...line.map(p=>p[1])),maxZ:Math.max(...line.map(p=>p[1]))})
// What stands in the way, in game metres: the ground ring with the measured roof on it, open where a street runs under
// the house (gaps), with the floors above such a street as a solid of their own (lid, base). tall: rings of what
// stands far above the rest (hotel Viru's tower), solids by themselves, so the rest is no higher than it looks.
export function solidsOf(shape,y0,roof=roofs(shape),tall=[],under=Infinity){
  const [X,Z]=shape.at,out=[],lids=[],move=l=>l.map(([x,z])=>[x+X,z+Z]),high=(x,z)=>roof(x-X,z-Z)
  const towers=tall.map(t=>{const line=move([...t.line,t.line[0]]);return {line,h:y0+t.h,...bounds(line)}})
  for(const [ring,...holes] of shape.foot){
    const line=move(ring),b=bounds(line);let top=0
    for(const f of shape.faces)if(!f.wall&&f.n[1]>0&&f.hi>top&&f.hi<under){
      const c=[0,2].map(k=>f.ring.reduce((s,p)=>s+p[k],0)/f.ring.length)
      if(!tall.some(t=>within([...t.line,t.line[0]],...c)))top=f.hi
    }
    const h=y0+top,s={line,h,...b,roofAt:(x,z)=>{const r=high(x,z);return r===null?h:Math.min(h,y0+r)}}
    if(holes.length)s.holes=holes.map(move)
    if(shape.gaps.length){
      s.gaps=shape.gaps.map(g=>({line:g.line,half:g.half-.12,street:true}))
      lids.push({...s,gaps:undefined,kind:'',base:y0+Math.min(...shape.gaps.map(g=>g.high))})
    }
    out.push(s)
  }
  return {solids:[...out,...towers,...lids],lids}
}

// ---- Lennusadam ---- 1917: three shells of thin concrete, 36 m square each, in a row over one hall, a lantern on each;
// lower shells curve along the long sides and the sea end. u across (east), v along (south), both from the hall's middle; the frame is
// the measured outline, 50.3 × 124.1 m. Heights read off the measured roof every 4 m: 21.5 at the crowns, 17 where
// two shells meet, 16 and 11 for the edge shells.
export const hangar={at:[219.6,-1481],angle:.0218,base:2.82,W:50.3,L:124.1,bay:36,domes:[-33.2,2.8,38.8],half:18,front:56.8,
  crown:21.6,across:.0205,along:.0142,edge:{from:16.4,to:24.9,crown:16.1,along:.0158},lantern:{r:5.5,foot:20.4,top:24.2}}
const H=hangar
const bayOf=v=>{let b=H.domes[0];for(const d of H.domes)if(Math.abs(v-d)<Math.abs(v-b))b=d;return Math.max(-H.half,Math.min(H.half,v-b))}
// The main shell over u, v and the edge shell over v.
export const dome=(u,v)=>H.crown-H.across*u*u-H.along*bayOf(v)**2
export const edge=v=>H.edge.crown-H.edge.along*bayOf(v)**2
export const end=u=>H.edge.crown-H.edge.along*u*u
export const hangarWorld=(u,v)=>{const c=Math.cos(H.angle),s=Math.sin(H.angle);return [H.at[0]+u*c-v*s,H.at[1]+u*s+v*c]}
export const hangarLocal=(x,z)=>{const c=Math.cos(H.angle),s=Math.sin(H.angle),a=x-H.at[0],b=z-H.at[1];return [a*c+b*s,-a*s+b*c]}
// Where the shells stand along v: from the first bay's far edge to the last one's front.
export const span=[H.domes[0]-H.half,H.domes[2]+H.half]
const FOYER=5.4,TOWER=10
export function hangarRoof(u,v){
  if(Math.abs(u)>H.W/2||Math.abs(v)>H.L/2)return null
  if(v<span[0])return Math.abs(u)>17?TOWER:end(u)
  if(v>span[1])return Math.abs(u)>17?TOWER:FOYER
  if(H.domes.some(d=>Math.hypot(u,v-d)<H.lantern.r))return H.lantern.top
  return Math.abs(u)<=H.edge.from?dome(u,v):edge(v)
}
export {FOYER,TOWER}

// ---- Far off ---- The building as a few boxes [x, z, w, d, lo, hi, tone] in a frame turned by a: its roof read every
// `cell` metres, in steps of `step`, the largest rectangles first.
export function boxesOf(roof,box,angle,{cell=6,step=3,least=60,most=16}={}){
  const c=Math.cos(angle),s=Math.sin(angle),nu=Math.ceil((box.u1-box.u0)/cell),nv=Math.ceil((box.v1-box.v0)/cell),H=[]
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const u=box.u0+(i+.5)*cell,v=box.v0+(j+.5)*cell,y=roof(u*c-v*s,u*s+v*c);H.push(y===null||y<2?0:Math.max(step,Math.round(y/step)*step))}
  const levels=[...new Set(H)].filter(h=>h).sort((a,b)=>a-b),out=[]
  let under=0
  // Each level is laid on the one below as far as it reaches: the lowest box is the whole foot, higher ones stand on it.
  for(const h of levels){
    const free=H.map(q=>q>=h)
    for(;;){
      let best=null
      const run=new Array(nu).fill(0)
      for(let j=0;j<nv;j++){
        for(let i=0;i<nu;i++)run[i]=free[j*nu+i]?run[i]+1:0
        for(let i=0;i<nu;i++){let low=Infinity;for(let k=i;k<nu&&run[k];k++){low=Math.min(low,run[k]);const a=low*(k-i+1);if(!best||a>best.a)best={a,i0:i,i1:k+1,j0:j+1-low,j1:j+1}}}
      }
      if(!best||best.a*cell*cell<least)break
      for(let j=best.j0;j<best.j1;j++)for(let i=best.i0;i<best.i1;i++)free[j*nu+i]=false
      const u=box.u0+(best.i0+best.i1)/2*cell,v=box.v0+(best.j0+best.j1)/2*cell
      out.push({x:u*c-v*s,z:u*s+v*c,w:(best.i1-best.i0)*cell,d:(best.j1-best.j0)*cell,lo:under,hi:h,a:best.a*cell*cell*(h-under)})
    }
    under=h
  }
  return out.sort((a,b)=>b.a-a.a).slice(0,most)
}
