// B1505: a car road on the bare elevation model follows its 18.75 m samples, and where they straddle an
// embankment and its ditches (a highway beside its drains) every sample off the road pulls the road down in a
// step, so the carriageway waves and the verge is stair-shaped. Each car road gets a smooth height profile:
// at every 5 m a robust local linear fit of the model samples near it, weighted by how close they lie to its
// line (across) and to the spot (along), then eased once more along it. Where the ground the road is laid on
// now waves (strays from its own local quadratic trend by more than `rough`), the stretch gets a road line (the
// surface, the ground cut to it) and a ground line (the ground raised to it) in the grades format, so the road
// and its verges follow the profile. A road the model already gives an even grade, however steep, gets nothing,
// nor does a service road (under 5.5 m). Decks, rail beds, patches and measured lines keep theirs; a default
// ramp or cut (road-defaults.mjs) eases into the profile instead of the raw model.
// roadSmooth() runs once in tools/smooth-roads.mjs (it fetches 25 grids a tile); the server only looks the lines up.
import {nearest,prepare,shape,level} from '../public/grades.js'
import {chains} from './road-defaults.mjs'
import {gridHeight} from './rail-defaults.mjs'

export const rough=.3
const size=300,cell=size/16,every=5,across=6,along=25,robust=2.5,round=20,reach=25,spread=40,gap=80,ease=20,verge=2,margin=30,office=100
const car=w=>w.width>=5.5&&!w.passage
const sig=line=>line.length+'|'+line[0].map(Math.round)+'|'+line.at(-1).map(Math.round)

// Points every `every` metres along a line: [x,z,s].
export function stations(line){
  const out=[[...line[0],0]]
  let s=0,next=every
  for(let k=1;k<line.length;k++){
    const [ax,az]=line[k-1],[bx,bz]=line[k],l=Math.hypot(bx-ax,bz-az)
    for(;next<s+l;next+=every){const f=(next-s)/l;out.push([ax+(bx-ax)*f,az+(bz-az)*f,next])}
    s+=l
  }
  if(s-out.at(-1)[2]>.5)out.push([...line.at(-1),s])
  return out
}

// The smooth profile along a line from the model samples (node(gx,gz): the sample at lattice column and row,
// in metres above sea): a local linear fit at each station, so a steady grade and the ends stay true. skip(x,z)
// leaves out a sample that is another road's (one passing under a bridge).
export function smooth(line,pts,node,skip=()=>false){
  const L=[],xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
  line.forEach(([x,z],k)=>L.push([x,z,0,k?L[k-1][3]+Math.hypot(x-line[k-1][0],z-line[k-1][1]):0]))
  const near=[],lo=v=>Math.ceil((Math.min(...v)-reach+size/2)/cell),hi=v=>Math.floor((Math.max(...v)+reach+size/2)/cell)
  for(let gx=lo(xs);gx<=hi(xs);gx++)for(let gz=lo(zs);gz<=hi(zs);gz++){
    const X=gx*cell-size/2,Z=gz*cell-size/2,p=nearest(L,X,Z),H=p&&p.d<=reach&&!skip(X,Z)?node(gx,gz):NaN
    if(Number.isFinite(H))near.push({s:p.s,w:Math.exp(-p.d*p.d/(2*across*across)),H})
  }
  // Then twice more with the samples far off the fit weighed down (Tukey's biweight, `robust` metres): where the
  // road runs on an embankment the samples on it outnumber the ditches beside it, and the fit keeps to its top.
  const fit=(s,prev)=>{
    let S0=0,S1=0,S2=0,T0=0,T1=0,lo=Infinity,hi=-Infinity
    for(const n of near){
      const d=n.s-s
      if(Math.abs(d)>3*along)continue
      const r=prev==null?0:(n.H-prev-n.b*d)/robust
      if(r*r>=1)continue
      const w=n.w*Math.exp(-d*d/(2*along*along))*(1-r*r)**2
      S0+=w;S1+=w*d;S2+=w*d*d;T0+=w*n.H;T1+=w*n.H*d;lo=Math.min(lo,n.H);hi=Math.max(hi,n.H)
    }
    if(S0<1e-6)return null
    const den=S0*S2-S1*S1,a=den>1e-6*S0*S0?(S2*T0-S1*T1)/den:T0/S0,b=den>1e-6*S0*S0?(S0*T1-S1*T0)/den:0
    return {h:Math.max(lo,Math.min(hi,a)),b}
  }
  return pts.map(([,,s])=>{
    let f=fit(s,null)
    for(let k=0;k<2&&f;k++){for(const n of near)n.b=f.b;f=fit(s,f.h)??f}
    return f?f.h:null
  })
}

// How far each value of a profile lies off its local quadratic trend (Gaussian weights, sigma metres along).
export function waves(s,h,sigma=12){
  return s.map((s0,k)=>{
    const M=[0,0,0,0,0],b=[0,0,0]
    for(let m=0;m<s.length;m++){
      const d=s[m]-s0
      if(Math.abs(d)>3*sigma||!Number.isFinite(h[m]))continue
      const w=Math.exp(-d*d/(2*sigma*sigma))
      for(let a=0;a<5;a++)M[a]+=w*d**a
      for(let a=0;a<3;a++)b[a]+=w*d**a*h[m]
    }
    // Normal equations [[M0 M1 M2][M1 M2 M3][M2 M3 M4]] c = b; the trend at s0 is c0 (Cramer's rule).
    const det=(a,b2,c)=>a[0]*(b2[1]*c[2]-b2[2]*c[1])-a[1]*(b2[0]*c[2]-b2[2]*c[0])+a[2]*(b2[0]*c[1]-b2[1]*c[0])
    const r0=[M[0],M[1],M[2]],r1=[M[1],M[2],M[3]],r2=[M[2],M[3],M[4]],D=det(r0,r1,r2)
    if(Math.abs(D)<1e-9*M[0]**3)return 0
    return Math.abs(h[k]-det([b[0],M[1],M[2]],[b[1],M[2],M[3]],[b[2],M[3],M[4]])/D)
  })
}

// Douglas-Peucker on the plan (0.2 m) and the height (0.03 m), so a client tile gets few segments.
function simplify(p){
  if(p.length<3)return p
  let worst=0,at=0
  const [ax,az,ah]=p[0],[bx,bz,bh]=p.at(-1),dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1
  for(let k=1;k<p.length-1;k++){
    const [x,z,h]=p[k],f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2))
    const e=Math.max(Math.hypot(x-ax-dx*f,z-az-dz*f)/.2,Math.abs(h-ah-(bh-ah)*f)/.03)
    if(e>worst){worst=e;at=k}
  }
  return worst<=1?[p[0],p.at(-1)]:[...simplify(p.slice(0,at+1)).slice(0,-1),...simplify(p.slice(at))]
}

// The stretches of one road to smooth: {points:[[x,z,H]…],from,to}, from/to: it ends on a pinned station. node
// as in smooth(); others(i,j): the tile's other grade lines prepared with datum 0; model(x,z): the model in metres
// above sea; bridges: the bridge ways' lines [x,z,0,s]; inside(x,z): the stations worth working out (a long road
// runs on far past the grids).
export async function runsOf(road,node,others,model,bridges=[],inside=()=>true,town=()=>false){
  const pts=stations(road.line),info=[],tiles=new Map()
  for(const [x,z] of pts.filter(p=>inside(p[0],p[1]))){const k=Math.round(x/size)+','+Math.round(z/size);if(!tiles.has(k))tiles.set(k,await others(Math.round(x/size),Math.round(z/size)))}
  // The samples in a deck's footprint or in the cut of a road under a bridge (not this one) lie down on that road.
  const all=[...new Set([...tiles.values()].flat())],mine=g=>pts.some(([x,z])=>nearest(g.line,x,z)?.d<=g.half)
  const under=all.filter(g=>g.kind==='deck'||g.kind==='road'&&g.default&&!g.walk&&!mine(g))
  const fit=smooth(road.line,pts,node,(x,z)=>under.some(g=>nearest(g.line,x,z)?.d<=g.half+4.5))
  for(let k=0;k<pts.length;k++){
    const [x,z]=pts[k],E=tiles.get(Math.round(x/size)+','+Math.round(z/size)),base=E?model(x,z):NaN,hk=fit[k]
    if(!Number.isFinite(base)){info.push({x,z,s:pts[k][2],t:NaN,pinned:true,now:NaN});continue}
    // The road runs on through its bridges, so the fit at an abutment has the ground on both sides; the bridge
    // itself keeps its deck.
    const bridge=bridges.find(b=>nearest(b,x,z).d<1)
    let pinned=hk==null||Math.hypot(x,z)<office,t=hk,cut=Infinity,top=-Infinity
    for(const g of pinned?[]:E){
      if(g.kind==='patch'){if(x>=g.x&&z>=g.z&&x<=g.x+g.step*(g.cols-1)&&z<=g.z+g.step*(g.rows-1))pinned=true;continue}
      const p=nearest(g.line,x,z)
      if(!p)continue
      // A default ramp raises the road and eases into the profile; a default cut under a bridge holds it down.
      if(g.default&&!g.walk&&g.kind==='ground'){if(p.d<=g.half)t=Math.max(t,level(g,x,z,hk,g.half).h);continue}
      if(g.default&&!g.walk&&g.kind==='road'){if(p.d<=g.half)cut=Math.min(cut,level(g,x,z,hk,g.half).h);continue}
      if(g.kind==='deck'&&p.d<=g.half+1){pinned=true;top=Math.max(top,level(g,x,z,hk,Infinity).h);continue}
      if(p.d<=g.half+1)pinned=true
    }
    if(cut<Infinity)t=cut
    const now=shape(E,x,z,base)
    // A bridge on no deck line spans level between the ground at its ends (streets.js span()).
    if(bridge&&top===-Infinity){const [a,b]=[bridge[0],bridge.at(-1)].map(([u,v])=>shape(tiles.get(Math.round(u/size)+','+Math.round(v/size))||E,u,v,model(u,v))),p=nearest(bridge,x,z),f=p.s/(bridge.at(-1)[3]||1);top=a+(b-a)*f}
    // B1505: a town street keeps the ground its houses, walls and doors were laid on.
    pinned||=!!bridge||town(x,z)
    // A pinned spot keeps what the game has there (a deck's own level), and the run beside it ends on that.
    info.push({x,z,s:pts[k][2],t:pinned?top>-Infinity?top:now:t,pinned,now})
  }
  // The fit eased once more along the road with the pinned heights held, so it rounds into a deck or a ramp.
  const held=info.map(p=>p.t)
  info.forEach((p,k)=>{
    if(p.pinned)return
    let sum=0,weight=0
    info.forEach((q,m)=>{const d=q.s-p.s;if(Math.abs(d)<=3*round&&Number.isFinite(held[m])){const w=Math.exp(-d*d/(2*round*round));sum+=w*held[m];weight+=w}})
    p.t=sum/weight
  })
  const wave=waves(info.map(p=>p.s),info.map(p=>p.now))
  info.forEach((p,k)=>p.rough=!p.pinned&&wave[k]>rough)
  // Each rough station and `spread` metres either side, joined over short even gaps.
  const need=info.map(p=>!p.pinned&&info.some(q=>q.rough&&Math.abs(q.s-p.s)<=spread))
  for(let k=0,last=-1;k<info.length;k++){
    if(info[k].pinned){last=-1;continue}
    if(!need[k])continue
    if(last>=0&&k-last>1&&info[k].s-info[last].s<=gap)for(let m=last+1;m<k;m++)need[m]=true
    last=k
  }
  const runs=[]
  for(let k=0;k<info.length;k++){
    if(!need[k]||need[k-1])continue
    let e=k
    while(need[e+1])e++
    // On to the pinned station next to it, so the line meets the deck or patch at its height.
    const from=!!info[k-1]?.pinned&&Number.isFinite(info[k-1].t),to=!!info[e+1]?.pinned&&Number.isFinite(info[e+1].t)
    runs.push({points:info.slice(from?k-1:k,to?e+2:e+1).map(p=>[p.x,p.z,p.t]),from,to})
  }
  return runs
}

// The part of a run within reach of tile i,j, as the road and ground lines. An end cut off at the tile's reach
// or against a pinned line does not ease (the one past it decides there), a free end eases into the model.
export function tileLines(run,road,i,j,id){
  const half=road.width/2+verge,r=half+4.5+8+margin,x0=i*size-size/2-r,x1=i*size+size/2+r,z0=j*size-size/2-r,z1=j*size+size/2+r
  const inside=run.points.map(([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1)
  const a=inside.indexOf(true),b=inside.lastIndexOf(true)
  if(a<0)return []
  const lo=Math.max(0,a-1),hi=Math.min(run.points.length-1,b+1)
  const line=simplify(run.points.slice(lo,hi+1)).map(([x,z,h])=>[+x.toFixed(1),+z.toFixed(1),+h.toFixed(2)])
  if(line.length<2)return []
  const blend=[lo>0||run.from?0:ease,hi<run.points.length-1||run.to?0:ease]
  const common={name:(road.name||'road')+' profile',width:2*half,blend,default:true,smooth:true,id}
  return [{kind:'road',...common,line},{kind:'ground',...common,line}]
}

// Per-tile lookup, like roadDefaults(): ways(i,j) a tile's archived ways, grid(i,j) its elevation grid or null,
// lines(i,j) its other grade lines (game [x,z,H]), town(i,j) whether its streets have house frontage to keep.
export function roadSmooth({ways,grid,lines=async()=>[],town=()=>false}){
  const done=new Map(),prepared=new Map()
  const lru=(map,key,make)=>{
    if(!map.has(key)){if(map.size>300)map.delete(map.keys().next().value);map.set(key,make().catch(e=>{map.delete(key);throw e}))}
    return map.get(key)
  }
  const others=(i,j)=>lru(prepared,i+','+j,async()=>prepare(await lines(i,j),0))
  return async(i,j)=>lru(done,i+','+j,async()=>{
    // The grids of the tiles around, fetched first so the fits run synchronously.
    const grids=new Map()
    for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){const g=await grid(u,v);if(g)grids.set(u+','+v,g)}
    if(!grids.has(i+','+j))throw Error('no ground')
    const node=(gx,gz)=>{
      const u=Math.floor(gx/16),v=Math.floor(gz/16),g=grids.get(u+','+v)
      return g?g[(gz-16*v)*17+gx-16*u]:NaN
    }
    const model=(x,z)=>{const u=Math.round(x/size),v=Math.round(z/size),g=grids.get(u+','+v);return g?gridHeight(g,u*size,v*size,x,z):NaN}
    const pieces=[],seen=new Set()
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const w of await ways(u,v)||[]){
      const s=sig(w.line)
      if(car(w)&&!seen.has(s)){seen.add(s);pieces.push(w)}
    }
    const out=[],bridges=pieces.filter(w=>w.bridge).map(w=>w.line.reduce((L,[x,z],k)=>[...L,[x,z,0,k?L[k-1][3]+Math.hypot(x-L[k-1][0],z-L[k-1][1]):0]],[]))
    for(const road of chains(pieces)){
      // Only roads that come within reach of this tile.
      if(nearest(road.line.map(([x,z])=>[x,z,0,0]),i*size,j*size).d>size*.75+60)continue
      const runs=await runsOf(road,node,others,model,bridges,(x,z)=>Math.abs(x-i*size)<=2*size&&Math.abs(z-j*size)<=2*size,(x,z)=>town(Math.round(x/size),Math.round(z/size)))
      for(const run of runs)out.push(...tileLines(run,road,i,j,'road-smooth-'+sig(road.line)))
    }
    return out
  }).catch(()=>[])
}

// B1505: the lines roadSmooth() gives each tile, packed once by tools/smooth-roads.mjs into server/road-smooth.json.gz
// so a /tile only looks them up (fitting them per request made tile loading ~10x slower). The ground line of a pair
// is its road line, so one row a pair: [width*10,blend start,blend end,name+1,road,x,z,H,x,z,H…].
export function packTiles(tiles){
  const names=new Map(),ids=new Map(),out={}
  const index=(m,s)=>{if(!m.has(s))m.set(s,m.size);return m.get(s)}
  for(const [key,lines] of tiles){
    const rows=lines.filter(g=>g.kind==='road').map(g=>[Math.round(g.width*10),...g.blend,g.name==='road profile'?0:index(names,g.name)+1,index(ids,g.id),...g.line.flat()])
    if(rows.length)out[key]=rows
  }
  return {names:[...names.keys()],tiles:out}
}
// B1939: a profile laid round both arms of a small fork comes back to where it began at another height: such a one is left out.
export function twisted(line,apart=1){
  let s=0
  const at=line.map((p,k)=>[...p,s+=k?Math.hypot(p[0]-line[k-1][0],p[1]-line[k-1][1]):0])
  return at.some((p,i)=>at.some((q,k)=>k>i&&q[3]-p[3]>15&&Math.abs(q[2]-p[2])>apart&&Math.hypot(p[0]-q[0],p[1]-q[1])<3))
}
export function smoothTiles({names,tiles}){
  const out=new Map()
  for(const [key,rows] of Object.entries(tiles))out.set(key,rows.flatMap(([w,b0,b1,n,id,...flat])=>{
    const line=[]
    for(let k=0;k<flat.length;k+=3)line.push(flat.slice(k,k+3))
    if(twisted(line))return []
    const common={name:n?names[n-1]:'road profile',width:w/10,blend:[b0,b1],default:true,smooth:true,id:'road-smooth-'+id}
    return [{kind:'road',...common,line},{kind:'ground',...common,line}]
  }))
  return out
}
