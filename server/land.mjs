import {createInflateRaw,inflateSync} from 'node:zlib'
import {Readable} from 'node:stream'
import {existsSync,createReadStream} from 'node:fs'
import {within} from '../public/roadway.js'
import {lod2Elsewhere,lod2Tile} from './lod2.mjs'

const area=l=>l.reduce((s,p,k)=>k?s+l[k-1][0]*p[1]-p[0]*l[k-1][1]:0,0)/2

// B1732: the courtyards of a house that can be ones. The source has rings of no width, and one house (Tallinn, 972,1166)
// with 93 of them: one that runs back to the same corner some fifty times, and 91 inside another. Its roof took 150 ms.
// sliver: under 1 m², or under 0.3 m wide on average.
export const sliver=l=>{
  const a=Math.abs(area(l)),round=l.reduce((s,p,k)=>k?s+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0)
  return a<1||2*a<.3*round
}
// A closed ring that comes back to a corner it has had is two rings or more that touch there: the largest is kept.
export function untangled(line){
  let out=[],best=[]
  const size=l=>l.length<3?0:Math.abs(area([...l,l[0]]))
  for(const p of line.slice(0,-1)){
    const k=out.findIndex(q=>q[0]===p[0]&&q[1]===p[1])
    if(k<0){out.push(p);continue}
    const loop=out.splice(k,Infinity,p)
    if(size(loop)>size(best))best=loop
  }
  if(size(best)>size(out))out=best
  // An edge that crosses the next but one: the ring is cut where they cross, and the twisted bit between them goes.
  for(let i=0;i<out.length&&out.length>4;){
    const n=out.length,at=k=>out[(i+k)%n]
    const x=crossing(at(0),at(1),at(2),at(3))
    if(!x){i++;continue}
    out=[x,...Array.from({length:n-2},(_,k)=>at(k+3))];i=0
  }
  return out.length===line.length-1?line:[...out,out[0]]
}
// Where a-b and c-d cross, or null.
const crossing=(a,b,c,d)=>{
  const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),s=side(c,d,a),t=side(c,d,b)
  return side(a,b,c)*side(a,b,d)<0&&s*t<0?[0,1].map(k=>+(a[k]+(b[k]-a[k])*s/(s-t)).toFixed(2)):null
}
// Each made one ring; no slivers; of those that lie one in another (more than half of it) the larger.
export function courtyards(holes){
  const kept=[]
  for(const l of holes.map(untangled).filter(l=>!sliver(l)).sort((p,q)=>Math.abs(area(q))-Math.abs(area(p)))){
    const xs=l.map(p=>p[0]),zs=l.map(p=>p[1]),x0=Math.min(...xs),z0=Math.min(...zs),dx=(Math.max(...xs)-x0)/16,dz=(Math.max(...zs)-z0)/16
    let own=0;const shared=kept.map(()=>0)
    if(kept.length)for(let i=0;i<16;i++)for(let j=0;j<16;j++){
      const x=x0+(i+.5)*dx,z=z0+(j+.5)*dz
      if(within(l,x,z)){own++;kept.forEach((k,n)=>{if(within(k,x,z))shared[n]++})}
    }
    if(!shared.some(n=>n>own/2))kept.push(l)
  }
  return holes.length===kept.length&&holes.every(h=>kept.includes(h))?holes:kept
}

// B1412: a LoD2 member's footprint and height from its faces. The faces carry no semantics, so a face
// that looks down (positive area once projected, wall-steep faces aside) is the bottom, and the ground
// is the level of the biggest one: a stray vertex 30 m underground (Rocca al Mare), a ramp or a Ferris wheel post
// below the slab (T1) used to be "the floor" and left a sliver or nothing of the house.
export function bottom(rings,E,N,measured,country=false){
  const faces=rings.map(c=>{
    const line=[],zs=[]
    for(let k=0;k<c.length-2;k+=3){line.push([+(c[k+1]-E).toFixed(2),+(N-c[k]).toFixed(2)]);zs.push(c[k+2])}
    let nx=0,ny=0,nz=0
    for(let k=1;k<line.length;k++){
      const [x0,z0]=line[k-1],[x1,z1]=line[k],y0=zs[k-1],y1=zs[k]
      nx+=(z0-z1)*(y0+y1);ny+=(y0-y1)*(x0+x1);nz+=(x0-x1)*(z0+z1)
    }
    const a=area(line),flat=Math.abs(a)>=.7*Math.hypot(nx,ny,nz)/2
    return {line,a,flat,lo:Math.min(...zs),hi:Math.max(...zs)}
  }).filter(f=>f.line.length>=4)
  const down=faces.filter(f=>f.flat&&f.a>0),big=Math.max(0,...down.map(f=>f.a))
  // No face looks down: the old rule, every face at the lowest point.
  if(!down.length){const lo=Math.min(...faces.map(f=>f.lo));return {lines:faces.filter(f=>f.hi<lo+.1).map(f=>f.line),h:measured,parts:[]}}
  // The biggest of them is the slab (a ramp beside it can be big and low too), the lowest on a tie.
  const ground=Math.min(...down.filter(f=>f.a>=big*.9).map(f=>f.lo)),tol=1
  // Lower down faces (a ramp, a sunken entrance) belong to the footprint, overhangs above do not;
  // an up face right at ground level is a courtyard (B951), a step or slab top beside it is not.
  const lines=faces.filter(f=>f.flat&&(f.a>0?f.lo<=ground+tol:f.lo>ground-.1&&f.hi<ground+.1)).map(f=>f.line)
  // Height of the roof that covers 90% of the roof area: a mast, chimney or wheel on 5% of it is no house.
  const roofs=faces.filter(f=>f.a<-.01&&f.hi>ground+tol).sort((p,q)=>q.hi-p.hi)
  const total=roofs.reduce((s,f)=>s-f.a,0)
  let top=-Infinity,sum=0
  for(const f of roofs){sum-=f.a;if(sum>=total*.1){top=f.hi;break}}
  const h=roofs.length?Math.min(measured,+(top-ground).toFixed(2)):measured
  return {lines,h,eaves:country?eaves(roofs,ground,h,1,.6):eaves(roofs,ground,h),parts:towers(roofs.filter(f=>f.hi>top+1),ground,top-ground),steps:roofs.length&&h===+(top-ground).toFixed(2)?steps(roofs,lines,ground,h):null}
}
// B1444: the height of the walls under a pitched roof, or undefined for a flat one: when most of the roof (by area)
// slopes at least 0.6 m from its low edge to its high one, the eaves are where the lowest quarter of that sloping
// roof starts. public/facades.js stands the walls up to there and the roof on them.
// B2262: least and rise: the lowest wall and the flattest roof that count. A sauna's or an old farmhouse's eaves are often under 2 m.
export function eaves(roofs,ground,h,least=2,rise=.8){
  const sloped=roofs.filter(f=>f.hi-f.lo>=.6).sort((p,q)=>p.lo-q.lo),total=roofs.reduce((s,f)=>s-f.a,0)
  const area=sloped.reduce((s,f)=>s-f.a,0)
  if(!total||area<total*.5)return
  let sum=0
  for(const f of sloped){sum-=f.a;if(sum>=area*.25){const e=+(f.lo-ground).toFixed(2);return e>=least&&h-e>=rise&&h-e<=Math.max(8,e)?e:undefined}}
}
// B1413: the roof levels of one house as height steps. The roof faces, by height, fall into at most five
// levels 3 m apart, each with 30 m² and 2% of the roof; the top one is the main roof above. A grid of
// cells under the footprint takes the level of the highest roof over it, small patches join their
// neighbours, and each level's outline (holes where a higher part stands) is a block from the floor to that
// level: Estonia's wings below its halls, Viru's podium round the hotel. One level is the old single block.
function steps(roofs,lines,ground,H){
  const v=f=>Math.min(H,+(f.hi-ground).toFixed(2))
  let groups=[]
  for(const f of [...roofs].sort((p,q)=>v(p)-v(q))){
    const g=groups.at(-1),w=-f.a,y=v(f)
    if(g&&y-g.lo<.5){g.w+=w;g.sum+=w*y;g.fs.push(f)}else groups.push({lo:y,w,sum:w*y,fs:[f]})
  }
  const total=groups.reduce((s,g)=>s+g.w,0),small=Math.max(30,total*.02)
  while(groups.length>1){
    let best=-1,cost=Infinity
    for(let k=1;k<groups.length;k++){
      const a=groups[k-1],b=groups[k],gap=b.sum/b.w-a.sum/a.w
      if(groups.length<=5&&gap>=3&&a.w>=small&&b.w>=small)continue
      const c=a.w*b.w/(a.w+b.w)*gap*gap
      if(c<cost){cost=c;best=k}
    }
    if(best<0)break
    const [a,b]=groups.splice(best-1,2)
    groups.splice(best-1,0,{lo:a.lo,w:a.w+b.w,sum:a.sum+b.sum,fs:[...a.fs,...b.fs]})
  }
  if(groups.length<2||!lines.length)return null
  // A level's height is its own 90% roof level, like the house's (the top one is exactly that).
  const tops=groups.map((g,k)=>{
    if(k===groups.length-1)return H
    const fs=g.fs.sort((p,q)=>q.hi-p.hi);let sum=0
    for(const f of fs){sum-=f.a;if(sum>=g.w*.1)return v(f)}
    return v(fs.at(-1))
  })
  const bounds=groups.slice(1).map(g=>g.lo)
  const level=y=>{let k=0;while(k<bounds.length&&y>=bounds[k])k++;return k}
  // The grid: half-metre cells, coarser on a big house, one empty cell round it.
  const pts=lines.flat(),x0=Math.min(...pts.map(p=>p[0])),x1=Math.max(...pts.map(p=>p[0])),z0=Math.min(...pts.map(p=>p[1])),z1=Math.max(...pts.map(p=>p[1]))
  const c=Math.max(.5,Math.sqrt((x1-x0)*(z1-z0)/150000)),X=x0-c,Z=z0-c,W=Math.ceil((x1-x0)/c)+3,D=Math.ceil((z1-z0)/c)+3
  const fill=(line,set)=>{
    const zs=line.map(p=>p[1]),j1=Math.min(D-1,Math.floor((Math.max(...zs)-Z)/c))
    for(let j=Math.max(0,Math.floor((Math.min(...zs)-Z)/c));j<=j1;j++){
      const z=Z+(j+.5)*c,xs=[]
      for(let k=1;k<line.length;k++){const [a,b]=line[k-1],[d,e]=line[k];if((b>z)!==(e>z))xs.push(a+(d-a)*(z-b)/(e-b))}
      xs.sort((p,q)=>p-q)
      for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((xs[k]-X)/c-.5));i<W&&X+(i+.5)*c<xs[k+1];i++)set(j*W+i)
    }
  }
  const lab=new Int8Array(W*D).fill(-1)
  for(const l of lines)if(area(l)>0)fill(l,i=>{lab[i]=-2})
  for(const l of lines)if(area(l)<0)fill(l,i=>{lab[i]=-1})
  for(const f of [...roofs].sort((p,q)=>p.hi-q.hi)){const k=level(v(f));fill(f.line,i=>{if(lab[i]!==-1)lab[i]=k})}
  const around=i=>[i-1,i+1,i-W,i+W]
  // Footprint with no roof over it (a ramp, a gap in the mesh) takes a neighbour's level.
  for(let grew=true;grew;){
    grew=false
    for(let i=0;i<W*D;i++)if(lab[i]===-2){const n=around(i).find(n=>lab[n]>=0);if(n!==undefined){lab[i]=lab[n];grew=true}}
  }
  for(let i=0;i<W*D;i++)if(lab[i]===-2)lab[i]=groups.length-1
  // Two passes of a majority filter (6 of 9 cells) smooth the ragged seams where roof faces overlap.
  for(let pass=0;pass<2;pass++){
    const prev=lab.slice()
    for(let j=1;j<D-1;j++)for(let i=1;i<W-1;i++){
      const a=j*W+i;if(prev[a]<0)continue
      const n=new Array(8).fill(0)
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const l=prev[a+dj*W+di];if(l>=0)n[l]++}
      const k=n.indexOf(Math.max(...n));if(k!==prev[a]&&n[k]>=6)lab[a]=k
    }
  }
  // Patches under 40 m² (or 1.5% of the house) join the level they share most border with.
  const least=Math.max(40,lab.reduce((s,l)=>s+(l>=0),0)*c*c*.015)
  const comp=new Int32Array(W*D)
  const components=()=>{
    comp.fill(-1);const list=[]
    for(let s=0;s<W*D;s++)if(lab[s]>=0&&comp[s]<0){
      const cells=[s],id=list.length;comp[s]=id
      for(let q=0;q<cells.length;q++)for(const n of around(cells[q]))if(lab[n]===lab[s]&&comp[n]<0){comp[n]=id;cells.push(n)}
      list.push(cells)
    }
    return list
  }
  for(let pass=0;pass<6;pass++){
    let changed=false
    for(const cells of components().sort((p,q)=>p.length-q.length)){
      if(cells.length*c*c>=least)break
      const k=lab[cells[0]],count=new Map()
      for(const i of cells)for(const n of around(i))if(lab[n]>=0&&lab[n]!==k)count.set(lab[n],(count.get(lab[n])||0)+1)
      if(!count.size)continue
      const to=[...count].sort((p,q)=>q[1]-p[1])[0][0]
      for(const i of cells)lab[i]=to
      changed=true
    }
    if(!changed)break
  }
  const used=new Set(lab.filter(l=>l>=0))
  if(used.size<2)return null
  const list=components()
  return outlines(lab,comp,W,D,c,X,Z).map(([outer,...all],id)=>{
    const holes=all.filter(l=>!sliver(l)) // before the edges are counted
    const b={line:outer,h:tops[lab[list[id][0]]]},cover=[]
    if(holes.length)b.holes=holes
    // Edges against another step, as runs [first edge, count, that step's height]; edges count on from the
    // outline through the holes. The client leaves out the walls hidden inside the neighbour.
    let k=0
    for(const r of [outer,...holes]){
      for(const o of r.other){
        const run=cover.length-3
        if(o>=0&&cover[run+2]===tops[o]&&cover[run]+cover[run+1]===k)cover[run+1]++
        else if(o>=0)cover.push(k,1,tops[o])
        k++
      }
      delete r.other
    }
    if(cover.length)b.cover=cover
    return b
  }).filter(b=>b.line.length>=4&&area(b.line)>=1)
}
// Outlines of the grid's patches, outer ring first (positive area), then holes. Each border between two
// patches is simplified once and shared by both, so neighbouring steps meet without a crack or overlap.
function outlines(lab,comp,W,D,c,X,Z){
  // Grid corner (i,j) is i+j*(W+1). An edge keeps the patch on its left.
  const V=W+1,edges=new Map(),deg=new Uint8Array(V*(D+1)),at=(i,j)=>i+j*V
  const add=(u,w,l,r)=>{edges.set(u+','+w,{u,w,l,r});deg[u]++;deg[w]++}
  for(let j=1;j<D;j++)for(let i=0;i<W;i++){const a=j*W+i,b=a-W;if(lab[a]!==lab[b])add(at(i,j),at(i+1,j),a,b)}
  for(let j=0;j<D;j++)for(let i=1;i<W;i++){const a=j*W+i-1,b=a+1;if(lab[a]!==lab[b])add(at(i,j),at(i,j+1),a,b)}
  const out=new Map(),done=new Set()
  for(const e of edges.values()){(out.get(e.u)||out.set(e.u,[]).get(e.u)).push(e);(out.get(e.w)||out.set(e.w,[]).get(e.w)).push(e)}
  const xz=k=>[+(X+(k%V)*c).toFixed(1),+(Z+Math.floor(k/V)*c).toFixed(1)]
  // Chains run between corners where three or more edges meet; a ring with none starts anywhere.
  const chains=[]
  const walk=(start,e)=>{
    const path=[start],cells=[];let at=start
    for(;;){
      done.add(e);const fwd=e.u===at;at=fwd?e.w:e.u;path.push(at);cells.push(fwd?[e.l,e.r]:[e.r,e.l])
      if(deg[at]!==2||at===start)break
      e=out.get(at).find(n=>!done.has(n))
      if(!e)break
    }
    chains.push({path,cells:cells[0],pts:simplify(path.map(xz),Math.max(.6,c*1.2))})
  }
  for(const [k,es] of out)if(deg[k]!==2)for(const e of es)if(!done.has(e))walk(k,e)
  for(const e of edges.values())if(!done.has(e))walk(e.u,e)
  // Rings per patch: chains with the patch on the left, joined end to start, turning left at a pinch.
  const rings=new Map()
  for(const ch of chains)for(const side of [0,1]){
    const cell=ch.cells[side];if(lab[cell]<0)continue
    const id=comp[cell],path=side?[...ch.path].reverse():ch.path,pts=side?[...ch.pts].reverse():ch.pts
    if(!rings.has(id))rings.set(id,[])
    rings.get(id).push({path,pts,other:lab[ch.cells[1-side]]})
  }
  const dir=(a,b)=>[b%V-a%V,Math.floor(b/V)-Math.floor(a/V)]
  const result=[]
  for(const [id,parts] of [...rings].sort((p,q)=>p[0]-q[0])){
    const from=new Map(),left=new Set(parts),loops=[]
    for(const p of parts)(from.get(p.path[0])||from.set(p.path[0],[]).get(p.path[0])).push(p)
    while(left.size){
      let p=[...left][0];const first=p.path[0],ring=[],other=[]
      for(;;){
        left.delete(p);ring.push(...p.pts.slice(0,-1));for(let k=1;k<p.pts.length;k++)other.push(p.other)
        const end=p.path.at(-1);if(end===first)break
        const [dx,dz]=dir(p.path.at(-2),end),next=(from.get(end)||[]).filter(n=>left.has(n))
        if(!next.length)break
        p=next.sort((a,b)=>{const t=n=>{const [ex,ez]=dir(n.path[0],n.path[1]);return dx*ez-dz*ex};return t(b)-t(a)})[0]
      }
      ring.push(ring[0]);ring.other=other;loops.push(ring)
    }
    loops.sort((p,q)=>area(q)-area(p))
    result[id]=loops
  }
  return result
}
// Douglas-Peucker on an open path; a closed one is split at its farthest corner first.
function simplify(pts,tol){
  if(pts.length<3)return pts
  const [a,b]=[pts[0],pts.at(-1)]
  if(a[0]===b[0]&&a[1]===b[1]){
    // From its lowest-left corner, which is a true corner of the ring.
    const s=pts.slice(0,-1).reduce((m,p,k,l)=>p[0]<l[m][0]||p[0]===l[m][0]&&p[1]<l[m][1]?k:m,0)
    if(s)return simplify([...pts.slice(s,-1),...pts.slice(0,s+1)],tol)
    let far=1,d=0
    for(let k=1;k<pts.length-1;k++){const e=Math.hypot(pts[k][0]-a[0],pts[k][1]-a[1]);if(e>d){d=e;far=k}}
    return [...simplify(pts.slice(0,far+1),tol).slice(0,-1),...simplify(pts.slice(far),tol)]
  }
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1
  let far=0,d=tol
  for(let k=1;k<pts.length-1;k++){const e=Math.abs((pts[k][0]-a[0])*dz-(pts[k][1]-a[1])*dx)/len;if(e>d){d=e;far=k}}
  return far?[...simplify(pts.slice(0,far+1),tol).slice(0,-1),...simplify(pts.slice(far),tol)]:[a,b]
}
// Roof faces above the main roof, joined where they touch or overlap: a spire, a tower roof, a chimney top,
// a wheel rim. One stands as its own block to its own top when it rises well above the main roof and its
// outline is solid roof (10 m up, 15 m², 55% roof: T1's wheel is 48%, Kaarli's spires 57%); a wheel or a
// thin mast does not, and a roof lump 9 m up (Rocca) stays part of the main block.
function towers(tall,ground,h){
  const box=f=>f.box||=[Math.min(...f.line.map(p=>p[0])),Math.max(...f.line.map(p=>p[0])),Math.min(...f.line.map(p=>p[1])),Math.max(...f.line.map(p=>p[1]))]
  const near=(p,q)=>{const [a,b,c,d]=box(p),[e,f,g,k]=box(q);return a<f+.5&&e<b+.5&&c<k+.5&&g<d+.5}
  const root=i=>tall[i].g===i?i:(tall[i].g=root(tall[i].g))
  tall.forEach((f,i)=>{f.g=i;for(let j=0;j<i;j++)if(near(f,tall[j]))tall[root(j)].g=root(i)})
  const groups=new Map()
  tall.forEach((f,i)=>{const r=root(i);groups.has(r)?groups.get(r).push(f):groups.set(r,[f])})
  const parts=[]
  for(const fs of groups.values()){
    const line=hull(fs.flatMap(f=>f.line)),size=area(line),roof=fs.reduce((s,f)=>s-f.a,0),top=+(Math.max(...fs.map(f=>f.hi))-ground).toFixed(2)
    if(top>=h+10&&size>=15&&roof>=size*.55)parts.push({line,h:top})
  }
  return parts
}
// Convex hull, wound like a bottom face (positive area), closed.
function hull(pts){
  pts=[...new Map(pts.map(p=>[p.join(),p])).values()].sort((p,q)=>p[0]-q[0]||p[1]-q[1])
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{
    const out=[]
    for(const p of list){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p)}
    return out.slice(0,-1)
  }
  const ring=[...half(pts),...half([...pts].reverse())]
  if(area([...ring,ring[0]])<0)ring.reverse()
  return [...ring,ring[0]]
}

// B1791: a house goes to one tile, that of its outline's first corner, but the bundled and the live map start the same
// house at another corner, so one across a seam stood twice, once from each source: two walls in one plane with their
// windows out of step, flickering through each other. So every other tile the house reaches into (SEAM metres to
// spare, as the maps differ by a little) gets its outline too, marked beyond: it is never drawn (h 0) but takes the
// place of the map's own copy there (city.js mergeBlocks).
const SEAM=3
export function reaches(line,own){
  const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),at=v=>Math.round(v/300),out=[]
  for(let i=at(Math.min(...xs)-SEAM);i<=at(Math.max(...xs)+SEAM);i++)
    for(let j=at(Math.min(...zs)-SEAM);j<=at(Math.max(...zs)+SEAM);j++)if(`${i},${j}`!==own)out.push(`${i},${j}`)
  return out
}

// B2262: what the Land Board says a building is (ETAK tyyp): 1 a home or a public building, 2 an outbuilding or a works, 3 a foundation,
// 4 a ruin, 5 one being built.
export const ETAK={HOME:1,OUT:2,BASE:3,RUIN:4,NEW:5}
// A countryside house small enough to stand under one roof even where the model has it in steps (a porch, a lower annexe).
const ONE_ROOF={m2:600,h:13}
// Stream CityGML members instead of decoding a municipal archive into one DOM. country(x,z): outside the big cities, where a house also
// says what it is (etak) and keeps its low eaves; without it nothing about a house is new.
export async function indexBuildings(input,E,N,country=()=>false){
  const tiles=new Map(),counts=new Map()
  let text=''
  for await(const chunk of input.setEncoding('utf8')){
    text+=chunk
    const members=text.split('</core:cityObjectMember>')
    text=members.pop()
    for(const member of members){
      const measured=Number(member.match(/<bldg:measuredHeight[^>]*>([\d.]+)/)?.[1])||9
      const rings=[...member.matchAll(/<gml:posList[^>]*>([^<]+)/g)].map(m=>m[1].trim().split(/\s+/).map(Number))
      if(!rings.length)continue
      const rural=country(+(rings[0][1]-E).toFixed(2),+(N-rings[0][0]).toFixed(2))
      const found=bottom(rings,E,N,measured,rural),h=found.h
      const etak=rural?+(member.match(/name="tyyp"[^>]*>\s*<gen:value>(\d)0</)?.[1]||0):0
      if(etak&&found.steps&&found.eaves&&h<=ONE_ROOF.h&&found.lines.reduce((s,l)=>s+area(l),0)<=ONE_ROOF.m2)found.steps=null
      const lines=[],seen=new Set()
      for(const line of found.lines){
        // Some members repeat one bottom face hundreds of times; one copy is enough.
        const key=line.join(' ')
        if(!seen.has(key)){seen.add(key);lines.push(line)}
      }
      // B951: a bottom face wound the other way is a courtyard or light well inside the outline,
      // not a building of its own: it used to stand as a second solid filling the yard and its driveway.
      const outer=lines.filter(l=>area(l)>0),blocks=found.steps||(outer.length?outer:lines).map(line=>found.eaves?{line,h,eaves:found.eaves}:{line,h})
      if(outer.length&&!found.steps)for(const hole of lines.filter(l=>area(l)<0)){
        const b=blocks.find(b=>within(b.line,...hole[0]))
        if(b)(b.holes||=[]).push(hole)
      }
      if(!found.steps)for(const b of blocks)if(b.holes){b.holes=courtyards(b.holes);if(!b.holes.length)delete b.holes}
      const own=b=>b.line[0].map(x=>Math.round(x/300)).join(','),key=found.steps&&own(blocks[0])
      // B1413: the steps of one house go to one tile with one number there, so they load and stand together.
      if(key){const step=(counts.get(key)||0)+1;counts.set(key,step);for(const b of blocks)b.step=step}
      blocks.push(...found.parts||[])
      if(etak)for(const b of blocks)b.etak=etak
      for(const b of blocks){
        const at=b.step?key:own(b)
        if(!tiles.has(at))tiles.set(at,[])
        tiles.get(at).push(b)
        for(const other of reaches(b.line,at)){
          if(!tiles.has(other))tiles.set(other,[])
          tiles.get(other).push({line:b.line,h:0,beyond:true})
        }
      }
    }
  }
  return tiles
}

let index
// The first CityGML file of a municipal LoD2 zip, indexed by tile.
export function indexZip(buf,E,N,country){
  let off=buf.lastIndexOf(Buffer.from([80,75,5,6]))
  if(off<0)throw Error('Missing zip directory')
  off=buf.readUInt32LE(off+16)
  while(buf.readUInt32LE(off)===0x02014b50){
    const len=buf.readUInt16LE(off+28)
    if(/\.gml$/i.test(buf.toString('utf8',off+46,off+46+len))){
      const local=buf.readUInt32LE(off+42)
      const start=local+30+buf.readUInt16LE(local+26)+buf.readUInt16LE(local+28)
      const src=Readable.from(buf.subarray(start,start+buf.readUInt32LE(off+20)))
      return indexBuildings(buf.readUInt16LE(off+10)===8?src.pipe(createInflateRaw()):src,E,N,country)
    }
    off+=46+len+buf.readUInt16LE(off+30)+buf.readUInt16LE(off+32)
  }
  throw Error('Missing CityGML')
}
// Tallinn's tiles come from the disk cache like every other municipality's (B2005: the city's archive used to be fetched
// and indexed again at every start, and until then, up to minutes after each release, its houses were the map's plain
// boxes and T1 and Ülemiste were not there at all). A local buildings.gml stands in for any area.
export const inTallinn=(i,j)=>existsSync('buildings.gml')||Math.abs(i)<=60&&Math.abs(j)<=40
export async function houses(i,j,E,N,get){
  if(!existsSync('buildings.gml'))return inTallinn(i,j)?lod2Tile('Tallinn',i,j,E,N,get):lod2Elsewhere(i,j,E,N,get)
  index??=indexBuildings(createReadStream('buildings.gml'),E,N).catch(()=>{setTimeout(()=>{index=null},120000).unref();return null})
  return (await index)?.get([i,j].join(','))||null
}

// Small single-band WCS GeoTIFF, strips, uncompressed or deflate: its size and the value of a pixel.
export function raster(buf){
  const order=buf.toString('ascii',0,2)==='II'?'LE':'BE'
  const u16=i=>buf['readUInt16'+order](i),u32=i=>buf['readUInt32'+order](i)
  const pos=u32(4),tags={}
  for(let n=0;n<u16(pos);n++){
    const p=pos+2+n*12,k=u16(p),type=u16(p+2),count=u32(p+4)
    if(![256,257,258,259,273,279,317,339].includes(k)||count>1000)continue
    const size=type===3?2:4,base=count*size>4?u32(p+8):p+8
    tags[k]=Array.from({length:count},(_,i)=>(size===2?u16:u32)(base+size*i))
  }
  const format=tags[259][0],bits=tags[258][0]
  const width=tags[256][0],height=tags[257][0]
  if(width>1024||height>1024||![1,8,32946].includes(format)||tags[317]?.[0]>1)throw Error('Unexpected TIFF')
  const bytes=Buffer.concat(tags[273].map((p,i)=>{
    const part=buf.subarray(p,p+tags[279][i])
    return format===1?part:inflateSync(part)
  }))
  const method=tags[339]?.[0]===3?(bits===32?'Float':'Double'):(tags[339]?.[0]===2?'Int':'UInt')+bits
  return {width,height,read:(x,y)=>bytes['read'+method+order]((y*width+x)*bits/8)}
}
// B2060: the 17x17 samples of a tile (bbox: its west, south, east and north in L-EST97) out of a block of the elevation
// model's own pixels, `px` metres each, whose north-west corner is e0,n1: between the middles of the four nearest ones.
export function samples({read},e0,n1,px,[w,s,e,n]){
  const at=(x,y)=>{const h=read(x,y);return h>=-10&&h<400?h:0}
  return Array.from({length:289},(_,k)=>{
    const u=(w+(e-w)*(k%17)/16-e0)/px-.5,v=(n1-n+(n-s)*Math.floor(k/17)/16)/px-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
    return Math.round(((at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b)*10)/10
  })
}
// B2060: asked for 17 pixels 18.75 m apart, the Land Board's server gave each the height of a place some 18 m east and 8 m
// south of it: every embankment lay a street's width beside its road, a hill by each viaduct and across the road under it. In
// the model's own pixels, on its own grid, it gives them where they are. One request takes a block of 5 x 5 tiles (130 kB, as
// quick as one tile), kept while the tiles round it are asked for.
const wcs='https://teenus.maaamet.ee/ows/wcs-dtm?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&CRS=EPSG:3301&FORMAT=GTiff&COVERAGE='
const span=1500,blocks=new Map()
function block(name,px,e,n,get){
  const key=[name,e,n].join()
  let b=blocks.get(key)
  if(!b){
    const w=span/px+300/px+4,e0=e-2*px,n0=n-2*px
    b=get(wcs+name+'&BBOX='+[e0,n0,e0+w*px,n0+w*px]+'&WIDTH='+w+'&HEIGHT='+w).then(async r=>{
      const got=raster(Buffer.from(await r.arrayBuffer()))
      if(got.width!==w||got.height!==w)throw Error('Unexpected coverage')
      return {got,e0,n1:n0+w*px}
    })
    b.catch(()=>{if(blocks.get(key)===b)blocks.delete(key)})
    if(blocks.size>=24)blocks.delete(blocks.keys().next().value)
    blocks.set(key,b)
  }
  return b
}
export async function heights(bbox,get){
  const [e,n]=bbox.map(v=>Math.floor(v/span)*span),from=async(name,px)=>{const {got,e0,n1}=await block(name,px,e,n,get);return samples(got,e0,n1,px,bbox)}
  return from('dtm-10',10).catch(()=>from('dtm-25',25))
}
