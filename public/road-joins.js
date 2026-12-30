// Where carriageways fork or merge. OSM draws each branch as its own centre line from one shared node,
// so their strips lay on top of each other there: a blob of asphalt with kerbs and pavement cutting
// through it. forks() finds and classifies these places from the street data alone (one-way flags,
// lanes, angles, lengths, shared nodes). joinWays() pushes the branches apart until their carriageways
// lie side by side, keeping every shared node where it is so traffic still meets at the same points,
// and describes what the renderer and walkers need: an entry patch, the line between the branches
// and the island they enclose.
//   dual   a two-way road becomes a divided road: one-way carriageways in both directions run on side by side
//   split  a two-way road parts into one-way roadways that go different ways (turn roadways at a junction)
//   lanes  a one-way road whose lanes part into two branches: a turn lane group (short) or a fork (long)
//   slip   a one-way slip road leaves or joins a two-way road
//   y      two two-way roads fork at a narrow angle
import {shared} from './smooth-rules.js'
import {cells} from './near-cells.js'
import {flares,flareAt,islands,pastEdge,PAST} from './street-edge-rules.js'
import {OnKey} from './on-key.js'
import {streetAt} from './place-rules.js'

const key=([x,z])=>x.toFixed(1)+','+z.toFixed(1)
const COS=Math.cos(35*Math.PI/180)
const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l]}
export const lengthOf=line=>line.reduce((s,p,k)=>k?s+Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0,0)
// The point and direction d metres along a line, clamped to its ends.
export function pointAt(line,d){
  for(let k=1;k<line.length;k++){
    const p=line[k-1],q=line[k],x=p[0],z=p[1],u=q[0],v=q[1],l=Math.hypot(u-x,v-z)
    if(d<=l||k===line.length-1){const f=l?Math.max(0,Math.min(1,d/l)):0;return {p:[x+(u-x)*f,z+(v-z)*f],dir:unit(u-x,v-z)}}
    d-=l
  }
  return {p:line[0],dir:[1,0]}
}
// The nearest point on a line, its distance and the arc length there.
export function nearest(line,at){
  // B1982: numbers only till the nearest is known.
  const x=at[0],z=at[1]
  let g=Infinity,X=0,Z=0,S=0,s=0
  for(let k=1;k<line.length;k++){
    const a=line[k-1][0],b=line[k-1][1],dx=line[k][0]-a,dz=line[k][1]-b,l2=dx*dx+dz*dz,l=Math.sqrt(l2)
    const f=l2?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/l2)):0,px=a+dx*f,pz=b+dz*f,d=Math.hypot(x-px,z-pz)
    if(d<g){g=d;X=px;Z=pz;S=s+l*f}
    s+=l
  }
  return g<Infinity?{g,p:[X,Z],s:S}:{g,p:line[0],s:0}
}
const cut=(line,max)=>{
  const out=[line[0]];let s=0
  for(let k=1;k<line.length&&s<max;k++){const l=Math.hypot(line[k][0]-line[k-1][0],line[k][1]-line[k-1][1]);out.push(s+l>max?pointAt([line[k-1],line[k]],max-s).p:line[k]);s+=l}
  return out
}
// An arm of a way at a node: its line oriented away from the node, which way traffic runs on it
// (out of the node, in, or both) and whether the way ends there.
function arm(way,k,step){
  const path=step>0?way.line.slice(k):way.line.slice(0,k+1).reverse()
  const far=pointAt(path,Math.min(12,lengthOf(path))).p
  return {way,path,dir:unit(far[0]-path[0][0],far[1]-path[0][1]),flow:!way.oneway?'both':step>0?'out':'in',
    end:step>0?k===0:k===way.line.length-1,reversed:step<0}
}
// A branch carried on past the end of its own way by the straightest way there, up to max metres.
function follow(path,ends,max=120){
  let line=path.slice()
  for(let n=0;n<4&&lengthOf(line)<max;n++){
    const end=line.at(-1),k0=line.at(-2),dir=unit(end[0]-k0[0],end[1]-k0[1])
    let best=null,dot=.7
    for(const {way,start} of ends.get(key(end))||[]){
      const next=start?way.line:[...way.line].reverse()
      if(next.length<2||next[1]===k0)continue
      const d=unit(next[1][0]-end[0],next[1][1]-end[1]),c=d[0]*dir[0]+d[1]*dir[1]
      if(c>dot){dot=c;best=next}
    }
    if(!best)break
    line=[...line,...best.slice(1)]
  }
  return cut(line,max)
}
export function forks(ways){
  const roads=ways.filter(w=>w.width>=5&&w.line?.length>1),at=new Map(),ends=new Map()
  const put=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
  for(const way of roads)way.line.forEach((p,k)=>{
    put(at,key(p),[way,k])
    if(k===0||k===way.line.length-1)put(ends,key(p),{way,start:k===0})
  })
  const out=[]
  for(const [s,list] of at){
    if(list.length<2)continue
    const arms=[]
    for(const [way,k] of list){if(k>0)arms.push(arm(way,k,-1));if(k<way.line.length-1)arms.push(arm(way,k,1))}
    if(arms.length<3)continue
    // Neighbouring arms that leave the node close together, one of them a way that starts or ends here.
    // Three or more branches fanning out make a pair with each neighbour, closest pairs first.
    const pairs=[],taken=new Map()
    for(let i=0;i<arms.length;i++)for(let j=i+1;j<arms.length;j++){
      const a=arms[i],b=arms[j],dot=a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1]
      if(a.way!==b.way&&(a.end||b.end)&&dot>COS)pairs.push([dot,a,b])
    }
    pairs.sort((p,q)=>q[0]-p[0])
    for(const [,a,b] of pairs){
      if((taken.get(a)||0)>1||(taken.get(b)||0)>1)continue
      // Skip a pair with a third arm between them: that one pairs with each.
      const between=arms.some(c=>c!==a&&c!==b&&c.dir[0]*a.dir[0]+c.dir[1]*a.dir[1]>a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1]&&c.dir[0]*b.dir[0]+c.dir[1]*b.dir[1]>a.dir[0]*b.dir[0]+a.dir[1]*b.dir[1])
      if(between)continue
      taken.set(a,(taken.get(a)||0)+1);taken.set(b,(taken.get(b)||0)+1)
      const f=classify(a,b,arms,ends)
      if(f)out.push({at:list[0][0].line[list[0][1]],key:s,a,b,...f})
    }
  }
  return out
}
// The kind of fork two neighbouring arms make, from their flows and the stem's.
function classify(a,b,arms,ends){
  const bis=unit(a.dir[0]+b.dir[0],a.dir[1]+b.dir[1])
  // The stem runs on from the other side.
  let stem=null,back=-.7
  for(const c of arms)if(c!==a&&c!==b){const d=c.dir[0]*bis[0]+c.dir[1]*bis[1];if(d<back){back=d;stem=c}}
  if(!stem)return null
  const one=[a,b].filter(x=>x.flow!=='both')
  let type='other',kind=''
  if(!one.length)type='y'
  else if(one.length===1)type='slip'
  else if(a.flow!==b.flow){
    if(stem.flow==='both'){
      // Side by side for the next 100 m: one divided road. Otherwise the roadways go separate ways.
      const fa=follow(a.path,ends),fb=follow(b.path,ends),reach=Math.min(100,lengthOf(fa)-1,lengthOf(fb)-1)
      type=reach>95&&[reach/2,reach].every(d=>nearest(fb,pointAt(fa,d).p).g<30)?'dual':'split'
    }
  }else{
    type='lanes'
    kind=Math.min(lengthOf(a.path),lengthOf(b.path))<80?'turn':'fork'
  }
  return {stem,type,kind}
}
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// The branch moved sideways, away from its twin, by `share` of what the two lack of `gap` between
// their centre lines. It eases in over the first `entry` metres and out before a node another way
// shares (`stop`, metres along). Original vertices past the push stay as they are.
// B1764: and always its last one: a push that ended just before it dropped it, or left it aside of the node,
// so the next carriageway began a few metres off with grass between.
export function push(path,other,gap,entry,stop=Infinity,share=.5){
  const total=lengthOf(path),out=[path[0]],near=cut(other,200)
  let s=0,last=0,side=0
  for(let d=2;d<Math.min(total,stop);d+=2){
    const {p,dir}=pointAt(path,d),n=nearest(near,p),need=Math.max(0,gap-n.g)
    if(!need&&d>entry){last=d;break}
    let nx=-dir[1],nz=dir[0]
    // B2263: where the two lie on one another neither side is away from it: it keeps the one it had, or the line went to and fro.
    const by=nx*(n.p[0]-p[0])+nz*(n.p[1]-p[1]);if(!side||Math.abs(by)>.3)side=by>0?-1:1
    nx*=side;nz*=side
    const f=need*share*smooth(d/entry)*Math.max(0,Math.min(1,(stop-d)/8))
    out.push([p[0]+nx*f,p[1]+nz*f]);last=d
  }
  for(let k=1;k<path.length;k++){s+=Math.hypot(path[k][0]-path[k-1][0],path[k][1]-path[k-1][1]);if(s>last+.5)out.push(path[k])}
  const end=path.at(-1),q=out.at(-1)
  if(q!==end){if(out.length>1&&Math.hypot(q[0]-end[0],q[1]-end[1])<.5)out.pop();out.push(end)}
  return out
}
// Bits of a piece of carriageway's edges the renderer draws, (side -1 is the right of the line,
// +1 the left, as in streets.js add()): kerb line right/left, pavement right/left, lane dashes.
// B2264: outside a settlement of streets there is no pavement: a gravel shoulder instead, 32 right and 64 left. A bridge keeps its walks.
export const ALL=31
export function edges(way,s){
  const bits=edgesOf(way,s)
  return way.rural&&!way.bridge&&!streetAt(way,s)?bits&~12|(bits&12)<<3:bits
}
function edgesOf(way,s){
  let bits=way.bare?ALL&~12:ALL // B2284: no pavement (grades.js followStreets())
  for(const j of way.joins||[]){
    const d=j.start?s:j.total-s,inner=j.side>0?2:1
    if(d<j.entry)bits&=~(3|12|16)
    else if(d<j.touch)bits&=~(inner|inner<<2)
    else if(d<j.island)bits&=~(inner<<2)
  }
  const b=way.beside
  if(b){
    const i=Math.min(b.r.length-1,Math.max(0,Math.round(s/b.step)))
    // B1746: what the whole tile's asphalt leaves past the edge there (street-edge-rules.js), where it was measured.
    for(const [g,bit,o] of [[b.r[i],1,pastEdge(way,s,-1)],[b.l[i],2,pastEdge(way,s,1)]]){
      const filled=o===PAST.filled||(o===undefined||o===PAST.asphalt)&&g<=TOUCH
      bits&=filled?~(bit|bit<<2):(g<=MEDIAN?~(bit<<2):ALL)&(o===PAST.asphalt?~bit:ALL)
    }
  }
  return bits
}
// Carriageways side by side that OSM draws as separate ways: a boulevard's carriageways, the lane
// groups of a wide street, a frontage road. For every `step` metres of each way, the gap from its kerb to
// the nearest parallel carriageway's kerb on its right (r) and left (l), Infinity where none is within
// MEDIAN. Up to TOUCH they make one surface; up to MEDIAN a median lies between them, nobody's pavement.
export const TOUCH=2.5,MEDIAN=14
export function besides(ways,step=2){
  const roads=ways.filter(w=>w.width>=5&&w.line?.length>1),grid=new Map(),C=25,medians=[]
  const put=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
  // Number cell keys and one record per piece: this runs once per tile build and must stay a few ms.
  for(const w of roads)for(let k=1;k<w.line.length;k++){
    const [x,z]=w.line[k-1],[u,v]=w.line[k],ux=u-x,uz=v-z,len=Math.hypot(ux,uz)
    if(len<.5)continue
    const seg={o:w,x,z,ux,uz,len}
    for(let i=Math.floor(Math.min(x,u)/C);i<=Math.floor(Math.max(x,u)/C);i++)
      for(let j=Math.floor(Math.min(z,v)/C);j<=Math.floor(Math.max(z,v)/C);j++)put(grid,i*4096+j,seg)
  }
  // The pieces of other carriageways near and parallel to piece k of w, found once for all its samples.
  const along=(w,k)=>{
    const [x,z]=w.line[k-1],[u,v]=w.line[k],len=Math.hypot(u-x,v-z)||1,dx=(u-x)/len,dz=(v-z)/len,found=new Set()
    for(let i=Math.floor(Math.min(x,u)/C)-1;i<=Math.floor(Math.max(x,u)/C)+1;i++)
      for(let j=Math.floor(Math.min(z,v)/C)-1;j<=Math.floor(Math.max(z,v)/C)+1;j++)
        for(const g of grid.get(i*4096+j)||[])if(g.o!==w&&Math.abs((g.ux*dx+g.uz*dz)/g.len)>=.94)found.add(g)
    return [...found]
  }
  for(const w of roads){
    const n=Math.floor(lengthOf(w.line)/step)+1,r=new Float32Array(n).fill(Infinity),l=new Float32Array(n).fill(Infinity),pts=[]
    let k=1,s0=0,near=along(w,1)
    for(let i=0;i<n;i++){
      const s=i*step
      while(k<w.line.length-1&&s>s0+Math.hypot(w.line[k][0]-w.line[k-1][0],w.line[k][1]-w.line[k-1][1])){s0+=Math.hypot(w.line[k][0]-w.line[k-1][0],w.line[k][1]-w.line[k-1][1]);k++;near=along(w,k)}
      const {p,dir}=pointAt([w.line[k-1],w.line[k]],s-s0),nl=[dir[1],-dir[0]]
      pts.push([p,nl])
      for(const {o,x,z,ux,uz,len} of near){
        const t=((p[0]-x)*ux+(p[1]-z)*uz)/len/len
        if(t<0||t>1)continue
        const lat=(x+ux*t-p[0])*nl[0]+(z+uz*t-p[1])*nl[1],gap=Math.abs(lat)-w.width/2-o.width/2-(w.flare?flareAt(w,s,lat>0?1:-1):0)
        if(Math.abs(lat)<.5||gap>MEDIAN)continue
        if(lat>0)l[i]=Math.min(l[i],gap);else r[i]=Math.min(r[i],gap)
      }
    }
    w.beside={step,r,l}
    // The median beside this way, as quads from its kerb to the other's, for walkers to keep off.
    for(const [g,sign] of [[l,1],[r,-1]])for(let i=1;i<n;i++){
      if(!(g[i-1]<=MEDIAN&&g[i]<=MEDIAN&&g[i-1]>.3&&g[i]>.3))continue
      const at=(j,o)=>[pts[j][0][0]+pts[j][1][0]*sign*o,pts[j][0][1]+pts[j][1][1]*sign*o]
      medians.push([at(i-1,w.width/2),at(i,w.width/2),at(i,w.width/2+g[i]),at(i-1,w.width/2+g[i-1])])
    }
  }
  const index=new Map()
  for(const q of medians){
    const xs=q.map(p=>p[0]),zs=q.map(p=>p[1])
    for(let i=Math.floor(Math.min(...xs)/C);i<=Math.floor(Math.max(...xs)/C);i++)
      for(let j=Math.floor(Math.min(...zs)/C);j<=Math.floor(Math.max(...zs)/C);j++)put(index,i+','+j,q)
  }
  return {index,count:medians.length}
}
// B1927: a street in a cutting and the one along its rim are no two carriageways of one street, however close they run:
// what lies between them is the wall, and each has its own pavement. sunk(p,q): whether that holds for two kerbs.
export function splitLevels(ways,m,sunk){
  for(const w of ways)if(w.beside)for(const [g,sign] of [[w.beside.l,1],[w.beside.r,-1]])for(let i=0;i<g.length;i++){
    if(!(g[i]>TOUCH&&g[i]<=MEDIAN))continue
    const {p,dir}=pointAt(w.line,i*w.beside.step),at=o=>[p[0]+dir[1]*sign*o,p[1]-dir[0]*sign*o]
    if(sunk(at(w.width/2),at(w.width/2+g[i])))g[i]=Infinity
  }
  if(m?.index)for(const [k,list] of m.index)m.index.set(k,list.filter(q=>!sunk(q[0],q[3])))
}
// B1735: a walker's way asks this thousands of times: the quads by small cells, found once for a tile's medians (which
// a rebuilt tile makes anew).
const medianCells=new OnKey()
export function inMedian(m,x,z){
  if(!m?.count)return false
  let near=medianCells.get(m)
  if(!near)medianCells.set(m,near=cells([...new Set([...m.index.values()].flat())],q=>{
    const xs=q.map(p=>p[0]),zs=q.map(p=>p[1]);return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]
  },8))
  const list=near(x,z)
  for(let i=0;i<list.length;i++)if(inPolygon(list[i],x,z))return true
  return false
}
export function inPolygon(poly,x,z){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i][0],b=poly[i][1],c=poly[j][0],d=poly[j][1]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
// The island between the branches of a fork, where nobody walks.
// B1353: route planning tests many points against the same long islands.
const islandBounds=new WeakMap()
function withinIsland(poly,x,z){
  let b=islandBounds.get(poly)
  if(!b){
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
    b={left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...zs),bottom:Math.max(...zs)}
    islandBounds.set(poly,b)
  }
  return x>=b.left&&x<=b.right&&z>=b.top&&z<=b.bottom&&inPolygon(poly,x,z)
}
export const onIsland=(list,x,z)=>(list||[]).some(f=>f.island&&withinIsland(f.island,x,z))

// at: the middle of the tile, for its islands (street-edge-rules.js); without it only the gaps are known.
export function joinWays(ways,at){
  const j=pushApart(ways)
  return {...j,medians:Array.isArray(ways)?streetEdges(j.ways,j.forks,at):null}
}
// B1746: the streets' widenings, the medians beside them and the islands between them, in this order.
export function streetEdges(ways,forks,at){
  flares(ways,forks)
  const m=besides(ways)
  if(at)m.islands=islands(ways,forks,at,edges)
  return m
}
// The forks part of joinWays(), so a tile build can end a frame before besides().
export function pushApart(ways){
  if(!Array.isArray(ways))return {ways,forks:[]}
  const out=ways.map(w=>w?.line?{...w,line:w.line.slice()}:w)
  const found=forks(out).filter(f=>f.type!=='other'),fixed=shared(out),done=[]
  for(const f of found){
    for(const x of [f.a,f.b])if(x.end)x.path=x.reversed?[...x.way.line].reverse():x.way.line
    const {a,b,stem}=f,S=(a.way.width+b.way.width)/2,entry=Math.max(6,Math.min(12,S*1.4))
    // A way that runs on through the node stays; the branch that ends there moves all the way.
    const movable=[a,b].filter(x=>x.end&&!x.moved),stops=[]
    if(!movable.length)continue
    for(const x of movable){
      let d=0,stop=Infinity
      for(let k=1;k<x.path.length-1;k++){d+=Math.hypot(x.path[k][0]-x.path[k-1][0],x.path[k][1]-x.path[k-1][1]);if(fixed.has(key(x.path[k]))){stop=d;break}}
      // B1764: a node at the branch's far end is shared as well: the push eases out before it.
      if(stop===Infinity&&fixed.has(key(x.path.at(-1))))stop=lengthOf(x.path)
      stops.push(stop)
    }
    if(stops.some(s=>s<entry+4)||[a,b].some(x=>lengthOf(x.path)<entry+4))continue
    // B2263: the same street mapped twice is no fork.
    if([a,b].some((x,i)=>{const y=i?a:b;let most=0;for(let d=entry;d<Math.min(lengthOf(x.path),80);d+=8)most=Math.max(most,nearest(y.path,pointAt(x.path,d).p).g);return most<.3}))continue
    const share=movable.length===2?.5:1
    // mapped: B1777: where the map has it, for the measured deck it rides (grades.js carrier()).
    const moved=movable.map((x,i)=>push(x.path,(x===a?b:a).path,S,entry,stops[i],share))
    movable.forEach((x,i)=>{x.way.mapped??=x.way.line;x.path=moved[i];x.moved=true;x.way.line=x.reversed?[...moved[i]].reverse():moved[i]})
    // What the renderer needs along each branch, in metres from the fork.
    const pa=a.path,pb=b.path,arc=(p,q)=>{
      let touch=entry,island=entry
      for(let d=entry;d<Math.min(lengthOf(p),150);d+=2){
        const g=nearest(q,pointAt(p,d).p).g-S
        if(g<.8)touch=d+2
        if(g>25)break
        island=d+2
      }
      return [touch,island]
    }
    const side=(p,q)=>{
      const {p:at,dir}=pointAt(p,entry),n=nearest(q,at).p
      return Math.sign(dir[1]*(n[0]-at[0])-dir[0]*(n[1]-at[1]))||1
    }
    for(const [x,y] of [[a,b],[b,a]]){
      const [touch,island]=arc(x.path,y.path),total=lengthOf(x.path)
      // The twin's side of the line, in the way's own direction (streets.js add(): +1 is the left).
      const s=side(x.path,y.path)*(x.reversed?-1:1)
      ;(x.way.joins??=[]).push({key:f.key,start:!x.reversed,total,entry,touch,island,side:s})
      x.touch=touch;x.island=island
    }
    // The entry patch from the stem's end out to both branches' outer edges, and its kerb sides.
    const ws=stem.way.width,[sx,sz]=stem.dir,n=[-sz,sx],N=f.at
    const edge=(x,y,d)=>{
      const {p,dir}=pointAt(x.path,d),q=nearest(y.path,p).p,nx=-dir[1],nz=dir[0]
      const away=nx*(p[0]-q[0])+nz*(p[1]-q[1])>0?1:-1,h=x.way.width/2
      return {outer:[p[0]+nx*h*away,p[1]+nz*h*away],inner:[p[0]-nx*h*away,p[1]-nz*h*away]}
    }
    const ea=edge(a,b,entry),eb=edge(b,a,entry)
    const left=(n[0]*(ea.outer[0]-N[0])+n[1]*(ea.outer[1]-N[1]))>0
    const sa=[N[0]+n[0]*ws/2*(left?1:-1),N[1]+n[1]*ws/2*(left?1:-1)],sb=[2*N[0]-sa[0],2*N[1]-sa[1]]
    // B1746: the kerb out round the branch where its strip bends out past the patch's straight side: its asphalt covered
    // the kerb and the pavement there.
    const patch=[sa,ea.outer,eb.outer,sb]
    const rim=(x,y,from,to)=>{
      const out=[from]
      for(let d=2;d<entry-1;d+=2){const p=edge(x,y,d).outer;if(!inPolygon(patch,...p)&&nearest([from,to],p).g>.05&&Math.hypot(p[0]-to[0],p[1]-to[1])<Math.hypot(out.at(-1)[0]-to[0],out.at(-1)[1]-to[1]))out.push(p)}
      return [...out,to,edge(x,y,entry+1.2).outer] // and on over the branch's first piece, which starts near there
    }
    // The line between the branches: from the stem's centre to where an island opens.
    const centre=[N]
    for(let d=entry;d<=Math.max(entry,a.touch);d+=2){const e=edge(a,b,d);centre.push(e.inner)}
    const island=a.island>entry+4?[...cut(pa,a.island),...cut(pb,b.island).reverse()]:null
    done.push({...f,a:{way:a.way,flow:a.flow},b:{way:b.way,flow:b.flow},stem:{way:stem.way,flow:stem.flow},
      patch,kerbs:[rim(a,b,sa,ea.outer),rim(b,a,sb,eb.outer)],centre,solid:a.flow!==b.flow||a.flow==='both',island,entry})
  }
  // Where three or more branches fan out, a branch in two pairs is the middle one: the kerb a pair draws
  // on its side would cut across the neighbouring pair's asphalt.
  const uses=new Map(),id=(f,w)=>f.key+'|'+out.indexOf(w)
  for(const f of done)for(const w of [f.a.way,f.b.way])uses.set(id(f,w),(uses.get(id(f,w))||0)+1)
  for(const f of done)f.kerbs=f.kerbs.filter((k,i)=>uses.get(id(f,[f.a.way,f.b.way][i]))<2)
  return {ways:out,forks:done}
}
