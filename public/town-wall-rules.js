// B2193: one way to make a tower and one to make a stretch of wall, from the numbers in town-wall-table.js. The packed 3D data
// of the old town (server/oldtown.json.gz) has the towers as a few leaning planes and the wall as separate blocks all of one
// height; tools/town-wall-pack.mjs takes those out and leaves plain stand-ins, marked STAND_IN, for whoever asks the data
// where houses are (the walkers' minds on the server); the page draws and builds none of them (city.js).
//
// Pure: the drawing (town-wall-art.js), what one runs into, the stone ground, the stand-ins and the tests ask here.
import {datum,towers as table,walls,parapets} from './town-wall-table.js'
export {datum,walls,parapets}

export const STAND_IN=-2
export const replaces=house=>house.colour===STAND_IN
const EAVES=.35 // how far a tower's roof reaches over its wall
const LONG=4 // metres of wall between two of its cuts, so that its foot follows the ground
const TILE=300,tileOf=(x,z)=>Math.round(x/TILE)+','+Math.round(z/TILE)
export const keyOf=t=>t.x/TILE+','+t.z/TILE
export const within=(ring,x,z)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const turned=ring=>{let s=0;ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];s+=a[0]*b[1]-b[0]*a[1]});return s<0?[...ring].reverse():ring}

// ---- Towers ----
export const shapes={
  round:(x,z,r)=>{const n=r>7?36:24;return Array.from({length:n},(_,k)=>{const a=(k+.5)/n*Math.PI*2;return [x+Math.cos(a)*r,z+Math.sin(a)*r]})},
  cut:(x,z,r,a,d)=>{const f=Math.acos(Math.min(.98,d/r)),n=20;return Array.from({length:n+1},(_,k)=>{const b=a+f+(Math.PI*2-f*2)*k/n;return [x+Math.cos(b)*r,z+Math.sin(b)*r]})},
  shoe:(x,z,r,a,d)=>{const n=14,c=Math.cos(a),s=Math.sin(a),at=v=>[x+d*c-r*s*v,z+d*s+r*c*v];return [...Array.from({length:n+1},(_,k)=>{const b=a+Math.PI/2+Math.PI*k/n;return [x+Math.cos(b)*r,z+Math.sin(b)*r]}),at(-1),at(1)]},
  quad:(...ring)=>ring
}
// A ring (its corners in the order east, south, west) moved outwards by `out` metres, every side as far.
export function grown(ring,out){
  const n=ring.length,side=i=>{const a=ring[(i+n)%n],b=ring[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,-(b[0]-a[0])/l]}
  return ring.map((p,i)=>{const a=side(i-1),b=side(i),k=out/Math.max(.35,1+a[0]*b[0]+a[1]*b[1]);return [p[0]+(a[0]+b[0])*k,p[1]+(a[1]+b[1])*k]})
}
export function middle(ring){
  let s=0,x=0,z=0;const [ox,oz]=ring[0]
  for(let i=1;i<ring.length-1;i++){const a=ring[i],b=ring[i+1],w=(a[0]-ox)*(b[1]-oz)-(a[1]-oz)*(b[0]-ox);s+=w;x+=w*(ox+a[0]+b[0])/3;z+=w*(oz+a[1]+b[1])/3}
  return [x/s,z/s]
}
export const towers=table.map(row=>{
  const [[kind,v]]=Object.entries(row.plan),edge=turned(shapes[kind](...v)),wall=grown(edge,-(row.thick??(row.out!=null?.2:EAVES))),out=row.step===0?0:row.out??.14
  // edge: the roof's; wall: of the top storey; shaft: the wall under it; foot: the shaft where it meets the
  // ground; solid: that with half the corners, for a door needs a length of wall (places.js).
  const shaft=out?grown(wall,-out):wall,[x,z]=row.apex??middle(edge)
  const foot=grown(shaft,.14)
  return {step:3.1,...row,...(row.gate&&{gate:{open:row.gate.line,...row.gate}}),kind,edge,wall,shaft,foot,solid:foot.length<9?foot:foot.filter((_,i)=>i%2===0||kind==='shoe'&&i>14),x,z,out,mid:middle(edge),tile:tileOf(...middle(edge))}
})
// Where a ray from the tower's middle at an angle meets a ring: the place, that side's outward direction and its length.
export function facing(t,angle,ring=t.shaft){
  const [x,z]=t.mid,c=Math.cos(angle),s=Math.sin(angle)
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],u=b[0]-a[0],v=b[1]-a[1],det=c*v-s*u;if(Math.abs(det)<1e-9)continue
    const f=((a[0]-x)*v-(a[1]-z)*u)/det,g=((a[0]-x)*s-(a[1]-z)*c)/det
    if(f>0&&g>=-1e-9&&g<=1+1e-9){const l=Math.hypot(u,v);return {at:[x+c*f,z+s*f],n:[v/l,-u/l],side:i,along:g*l,wide:l}}
  }
  return null
}
// How far out x,z lies under a tower's roof: 0 at its point, 1 at its edge.
export function gauge(t,x,z){
  let best=0
  for(let i=0;i<t.edge.length;i++){const a=t.edge[i],b=t.edge[(i+1)%t.edge.length],n=[b[1]-a[1],a[0]-b[0]],c=(a[0]-t.x)*n[0]+(a[1]-t.z)*n[1];best=Math.max(best,((x-t.x)*n[0]+(z-t.z)*n[1])/c)}
  return best
}
// The roof's height at x,z; undefined beside it.
export function roofOf(t,x,z){
  const s=gauge(t,x,z);if(s>1.001)return
  if(!t.flat)return t.tip-(t.tip-t.eaves)*Math.min(1,s)
  const f=t.flat;if(f.core&&within(f.core.ring,x,z))return f.core.top
  const r=t.kind==='round'?t.plan.round[2]:4,d=(1-s)*r;return d>f.rim?f.deck:f.top?t.eaves+(f.top-t.eaves)*d/f.rim:t.eaves
}

// ---- Arches ----
// Its height u metres from its middle: pointed, of two arcs, or round.
export function archAt(g,u){
  const v=Math.abs(u),rise=g.apex-g.spring;if(v>=g.half)return 0
  if(g.round||rise<g.half)return g.spring+rise*Math.sqrt(1-(v/g.half)**2)
  const R=(g.half**2+rise**2)/2/g.half;return g.spring+Math.sqrt(R*R-(v+R-g.half)**2)
}
const PARTS=8 // of an arch
export const archCuts=g=>Array.from({length:PARTS+1},(_,i)=>-g.half*Math.cos(Math.PI*i/PARTS))

// ---- The wall ----
// Every stretch as places across it, from its beginning on: {s, x, z, n: a step to its right (longer in a corner), top (of a
// row that has one), gate, u: metres from its arch's middle}. Between two of them lies a length of it: {row, a, b, gate, tile}.
const at=(l,f,k)=>l[k].map((v,i)=>v+(l[k+1][i]-v)*f)
function lengthsOf(row){
  const l=row.line,legs=l.slice(1).map((q,k)=>{const p=l[k],m=Math.hypot(q[0]-p[0],q[1]-p[1]);return {m,n:[-(q[1]-p[1])/m,(q[0]-p[0])/m]}}),out=[];let s=0,last=null
  const corner=k=>{const a=(legs[k-1]??legs[k]).n,b=(legs[k]??legs[k-1]).n,m=1/(1+a[0]*b[0]+a[1]*b[1]);return [(a[0]+b[0])*m,(a[1]+b[1])*m]}
  const high=(k,f)=>Array.isArray(row.top)?row.top[k]+(row.top[k+1]-row.top[k])*f:row.top
  legs.forEach(({m,n},k)=>{
    const cuts=[0,m],free=v=>!gates.some(g=>v>g.s-g.half-.05&&v<g.s+g.half+.05)
    const gates=(row.gates??[]).map(g=>{const p=l[k];return {...g,s:(g.at[0]-p[0])*n[1]-(g.at[1]-p[1])*n[0]}}).filter(g=>g.s-g.half>0&&g.s+g.half<m)
    for(const g of gates)cuts.push(...archCuts(g).map(u=>g.s+u))
    // A length belongs to the tile it stands on, so none runs over the edge of two.
    for(const i of [0,1])for(let q=Math.ceil((Math.min(l[k][i],l[k+1][i])-TILE/2)/TILE)*TILE+TILE/2;q<Math.max(l[k][i],l[k+1][i]);q+=TILE){const v=(q-l[k][i])/(l[k+1][i]-l[k][i])*m;if(free(v))cuts.push(v)}
    cuts.sort((a,b)=>a-b)
    const all=cuts.flatMap((v,i)=>{const w=cuts[i+1]??v,parts=Math.max(1,Math.ceil((w-v)/LONG));return Array.from({length:i+1<cuts.length?parts:1},(_,j)=>v+(w-v)*j/parts)}).filter((v,i,a)=>!i||v-a[i-1]>1e-3)
    const c0=corner(k),c1=corner(k+1)
    for(const v of all){
      const f=v/m,p=at(l,f,k),g=gates.find(g=>Math.abs(v-g.s)<g.half+1e-3)
      const here={s:s+v,x:p[0],z:p[1],n:[0,1].map(i=>c0[i]+(c1[i]-c0[i])*f),top:row.top===undefined?undefined:high(k,f),u:g?v-g.s:0,gate:g}
      if(last&&v>0){const gate=here.gate&&last.gate===here.gate?here.gate:null;out.push({row,a:last,b:here,n,gate,tile:tileOf((last.x+here.x)/2,(last.z+here.z)/2)})}
      last=here
    }
    s+=m
  })
  if(out.length){out[0].first=true;out.at(-1).last=true}
  return out
}
// c metres to the right at a cut of the wall.
export const over=(p,c)=>[p.x+p.n[0]*c,p.z+p.n[1]*c]
export const roofLine=(roof,c)=>{let i=1;while(i<roof.length-1&&c>roof[i][0])i++;const [a,b]=[roof[i-1],roof[i]];return a[1]+(b[1]-a[1])*(c-a[0])/(b[0]-a[0])}
const PARAPET=.6
// What a stretch is made of, seen across: bodies of stone {c0, c1, top(c, cut of the wall), cap: whether its top is seen},
// and where its gallery lies, if it has one.
export function across(row){
  if(row.across)return row.across
  const [c0,c1]=row.wall,w=row.walk,under=c=>roofLine(row.roof,c)-.07,bodies=[],crest=(c,p)=>p.top??under(c)
  if(w){
    const right=w.out>c1,[p0,p1]=right?[c0,c0+PARAPET]:[c1-PARAPET,c1]
    bodies.push({c0,c1,top:()=>w.deck,cap:true},{c0:p0,c1:p1,top:crest,cap:row.top!==undefined,from:w.deck})
    row.gallery={from:right?c1:c0,out:w.out,deck:w.deck,to:right?1:-1}
  }else bodies.push({c0,c1,top:crest,cap:!row.roof})
  if(row.ledge)bodies.push({c0:c1,c1:row.ledge[0],top:()=>row.ledge[1],cap:true})
  return row.across=bodies
}
export const lengths=walls.flatMap(row=>{across(row);return lengthsOf(row)})
// The parapets of Toompea, in lengths the ground's own corners need; their tops follow the ground.
export const rims=parapets.lines.flatMap((line,i)=>lengthsOf({id:'parapet'+i,line,...(line[0].length>2&&{top:line.map(p=>p[2])}),wall:[-parapets.half,parapets.half]}))

const byTile=list=>{const m=new Map();for(const v of list){const l=m.get(v.tile);if(l)l.push(v);else m.set(v.tile,[v])}return m}
const kept={towers:byTile(towers),lengths:byTile(lengths),rims:byTile(rims)},none=[]
export const on=(what,t)=>kept[what].get(keyOf(t))??none
export const holds=t=>['towers','lengths','rims'].some(k=>kept[k].has(keyOf(t)))

// ---- What stands in the way ----
const box=line=>({minX:Math.min(...line.map(q=>q[0])),maxX:Math.max(...line.map(q=>q[0])),minZ:Math.min(...line.map(q=>q[1])),maxZ:Math.max(...line.map(q=>q[1]))})
const closed=ring=>[...ring,ring[0]]
// An upright box over a length of wall from one cut to another, c0 to c1 across.
function block(a,b,n,c0,c1,h,more){
  const c=(c0+c1)/2,x=(a.x+b.x)/2+n[0]*c,z=(a.z+b.z)/2+n[1]*c,w=Math.hypot(b.x-a.x,b.z-a.z)+.06,d=c1-c0,t=-Math.atan2(-n[0],n[1]),r=Math.hypot(w,d)/2
  return {x,z,w,d,h,a:t,c:Math.cos(t),s:Math.sin(t),minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,...more}
}
// Lengths side by side on one line, not in an arch, together: [first, last] pairs.
export function* joined(list,most=12){
  for(let i=0;i<list.length;){let j=i;if(!list[i].gate)while(list[j+1]&&!list[j+1].gate&&list[j+1].row===list[i].row&&list[j+1].n===list[i].n&&list[j+1].a===list[j].b&&list[j+1].b.s-list[i].a.s<most)j++;yield list.slice(i,j+1);i=j+1}
}
export function solidsOf(t,ground){
  const {row,mid}=t,h=(t.flat?Math.max(t.eaves,t.flat.top??0,t.flat.core?.top??0):t.tip)-datum,line=closed(t.solid),roofAt=(x,z)=>(roofOf(t,x,z)??t.eaves)-datum,out={line,h,roofAt,...box(line)}
  if(!t.gate)return [out]
  // As a house with a passage (B1468): open where the way goes, and a lid over it.
  return [{...out,gaps:[{line:t.gate.open,half:t.gate.half}]},{...out,base:Math.max(...t.gate.open.map(p=>ground(...p)))+t.gate.apex-.35-datum}]
}
// ground(x,z): the ground's height over the sea.
export function* barriers(t,ground){
  for(const q of on('towers',t))yield* solidsOf(q,ground)
  for(const part of joined(on('lengths',t))){
    const {row,n,gate}=part[0],a=part[0].a,b=part.at(-1).b,[c0,c1]=row.wall,r=row.roof
    const top=Math.max(a.top??0,b.top??0,r?Math.max(...r.map(v=>v[1])):0)-datum,g=gate&&ground(...gate.at)
    const base=gate?g+Math.max(1.95,Math.min(archAt(gate,a.u)||gate.spring,archAt(gate,b.u)||gate.spring))-datum:undefined
    // A sloping top is as high as one stands on it.
    const c=(x,z)=>(x-a.x)*n[0]+(z-a.z)*n[1],roofAt=r&&!row.top?(x,z)=>roofLine(r,Math.min(r.at(-1)[0],Math.max(r[0][0],c(x,z))))-datum:undefined
    yield block(a,b,n,c0,c1,top,{...(base!==undefined&&{base}),...(roofAt&&{roofAt})})
    if(row.gallery){const q=row.gallery,[u,v]=q.to>0?[q.from,q.out]:[q.out,q.from];yield block(a,b,n,u,v+.02,roofLine(r,(u+v)/2)-datum,{base:q.deck-.5-datum})}
    if(row.ledge)yield block(a,b,n,c1,row.ledge[0],row.ledge[1]-datum,base!==undefined?{base}:{})
  }
  for(const part of joined(on('rims',t),6)){
    const a=part[0].a,b=part.at(-1).b;yield block(a,b,part[0].n,-parapets.half,parapets.half,Math.max(...part.flatMap(q=>[q.a,q.b]).map(p=>rimTop(p,ground)))-datum)
  }
}
export const rimTop=(p,ground)=>p.top??Math.max(...[-1,0,1].map(k=>ground(...over(p,k*parapets.half))))+parapets.over

// Where the stone ground of the old town ends at them, as the houses' plans (stone-ground-rules.js): lists of closed rings.
const plans=new Map()
export function plansOn(t){
  const k=keyOf(t);if(plans.has(k))return plans.get(k)
  const out=on('towers',t).filter(q=>!q.gate).map(q=>[closed(q.foot)])
  for(const part of joined(on('lengths',t)))if(!part[0].gate){const {row,a}=part[0],b=part.at(-1).b,[c0,c1]=[row.wall[0],row.ledge?.[0]??row.wall[1]];out.push([closed([over(a,c0),over(b,c0),over(b,c1),over(a,c1)])])}
  plans.set(k,out);return out
}
// Nothing grows, stands or parks in them or a step before them.
const CELL=16,near=new Map(),put=(x0,x1,z0,z1,f)=>{for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++){const k=i*4096+j,l=near.get(k);if(l)l.push(f);else near.set(k,[f])}}
for(const t of towers){const ring=grown(t.foot,.9),b=box(ring);put(b.minX,b.maxX,b.minZ,b.maxZ,(x,z)=>within(ring,x,z))}
for(const {row,a,b,n} of [...lengths,...rims]){
  const c0=row.wall[0]-.7,c1=Math.max(row.wall[1],row.ledge?.[0]??0)+.7,q=box([over(a,c0),over(b,c0),over(b,c1),over(a,c1)]),l=(b.x-a.x)*n[1]-(b.z-a.z)*n[0]
  put(q.minX,q.maxX,q.minZ,q.maxZ,(x,z)=>{const c=(x-a.x)*n[0]+(z-a.z)*n[1],s=(x-a.x)*n[1]-(z-a.z)*n[0];return c>c0&&c<c1&&s>=-.01&&s<=l+.01})
}
export function taken(x,z){const l=near.get(Math.floor(x/CELL)*4096+Math.floor(z/CELL));if(l)for(let i=0;i<l.length;i++)if(l[i](x,z))return true;return false}
