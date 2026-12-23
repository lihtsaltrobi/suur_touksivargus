// B1743: lakes, ponds and rivers lie level and the ground gives way to them. Pure rules, no Three.js, shared by the
// server (server/water-level.mjs, which works a tile's water out) and the page (streets.js, sea.js, which reads it).
// Heights are metres above sea here. A tile is 300 m; its fine ground has a point every 3.125 m (97 a side), its
// elevation grid one every 18.75 m (17 a side).
const size=300,side=97,fine=size/96,coarse=size/16,reach=22
const clamp=(v,a,b)=>v<a?a:v>b?b:v
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

// The still level of a body from laser heights inside its outline: the water is the low flat part of them; a jetty, reeds
// or a tree over the shore stand higher. Null where too few are known (exactly 0 is "no data" away from the sea).
export function stillLevel(heights){
  const known=heights.filter(h=>Number.isFinite(h)&&h!==0&&h>-5&&h<400).sort((a,b)=>a-b)
  return known.length<6?null:known[Math.floor(known.length*.3)]
}
// The level along a river from raw heights every few metres along it (low points of the laser ground): a bridge or a
// culvert is a bump and goes (opening over `gap` samples each way), what is left falls evenly one way, never up
// (pooled means), and is rounded a little.
export function riverLevels(raw,gap=4,round=1){
  const known=raw.filter(h=>Number.isFinite(h)&&h!==0)
  if(known.length<Math.max(1,raw.length/2))return null
  let h=raw.map((v,k)=>{if(Number.isFinite(v)&&v!==0)return v;for(let d=1;d<raw.length;d++)for(const n of [k-d,k+d])if(Number.isFinite(raw[n])&&raw[n]!==0)return raw[n]})
  const around=(l,n,pick)=>l.map((_,k)=>pick(...l.slice(Math.max(0,k-n),k+n+1)))
  h=around(around(h,gap,Math.min),gap,Math.max)
  const third=Math.max(1,Math.floor(h.length/3)),mean=l=>l.reduce((s,v)=>s+v,0)/l.length
  const down=mean(h.slice(0,third))>=mean(h.slice(-third))
  if(!down)h.reverse()
  const pools=[]
  for(const v of h){
    let p={sum:v,n:1}
    while(pools.length&&pools.at(-1).sum/pools.at(-1).n<p.sum/p.n){const q=pools.pop();p={sum:p.sum+q.sum,n:p.n+q.n}}
    pools.push(p)
  }
  h=pools.flatMap(p=>Array(p.n).fill(p.sum/p.n))
  h=around(h,round,(...l)=>mean(l))
  return down?h:h.reverse()
}
// A river's level at the points of a tile's elevation grid from stations [x,z,H] along the rivers: near enough the
// closest one's, so it is level across, eased over some ten metres where two stretches meet.
export function riverField(stations,X,Z){
  return Array.from({length:289},(_,k)=>{
    const x=X-150+k%17*coarse,z=Z-150+Math.floor(k/17)*coarse
    let sum=0,all=0
    for(const [u,v,h] of stations){
      const w=1/((x-u)**2+(z-v)**2+100)**3
      sum+=w*h;all+=w
    }
    return Math.round(sum/all*100)/100
  })
}
// A level (a number, or the 289 heights of a river) at a point of the tile at X,Z. Straight on each of the elevation grid's
// triangles, as the water's surface is drawn.
export function levelAt(level,X,Z,x,z){
  if(typeof level==='number')return level
  if(!level)return null
  const u=clamp((x-X+150)/coarse,0,16),v=clamp((z-Z+150)/coarse,0,16),i=Math.min(15,Math.floor(u)),j=Math.min(15,Math.floor(v)),a=u-i,b=v-j,k=j*17+i
  return a+b<=1?level[k]*(1-a-b)+level[k+1]*a+level[k+17]*b:level[k+18]*(a+b-1)+level[k+1]*(1-b)+level[k+17]*(1-a)
}

// The elevation grid of the tile round the office with its plaza made flat (streets.js level()), as the page has it.
export const flattened=(grid,datum)=>grid.map((h,k)=>{
  const x=k%17*coarse-150,z=Math.floor(k/17)*coarse-150
  return Math.max(Math.abs(x),Math.abs(z))>=90?h:datum+(h-datum)*ease((Math.hypot(x,z)-32)/58)
})
// The bed d metres into the water: down from the shore by `even` a metre, steeper past the first step of the mesh, to `deep`.
export const depthAt=(d,deep=2,even=.15)=>Math.min(deep,even*d+Math.max(0,d-fine)*(.5-even))
// The ground d metres from the water's edge (under 0 in the water) at level L, over natural ground h: the bed, then a
// beach exactly as even as the bed for one step of the mesh (else the drawn shore, where the triangles meet the level,
// runs in teeth) and a bank up or down to the natural ground over 4 to 16 m, wider the higher.
// room: metres from there to a road or a house, whose ground stays: the bank is done by then, and where a road runs at
// the water's edge or out in it the shore steps back from it.
export function carved(d,L,h,deep,room=99,even=.15){
  const held=1-ease(room/2.5)
  if(d<=0)return h*held+(L-depthAt(-d,deep,even))*(1-held)
  const w=clamp(3*Math.abs(h-L),4,16),beach=L+.01+even*d,past=Math.max(0,d-fine)
  return beach+(h-beach)*Math.max(ease(past/w),ease(past/(past+room+.01)),held)
}
// A brook under 7 m is narrower than two points of the ground: its bed is a little wider, so it is never cut in beads.
export const narrow=w=>w<7?(7-w)*.32:0

// Works out the ground of a tile round its water. grid: its elevation grid; bodies: [{level, rings:[[x,z,…] flat, …]
// (even-odd), line:[[x,z],…] with width (a brook) in place of rings, cuts: for each ring 1 at the points whose edge from
// the one before is a cut between two tiles and no shore}]; roads: [[line,half width]], houses and sea: rings that keep the ground. Returns {bed: Float64Array of 97²
// heights, NaN where the ground is as it was, wet: Uint8Array of 97², 1 + the body whose water covers the point, or 0}.
export function carve({X,Z,grid,bodies,roads=[],houses=[],sea=[]}){
  const n=side*side,x0=X-150,z0=Z-150,bed=new Float64Array(n).fill(NaN),wet=new Uint8Array(n)
  const joined=seams(bodies),list=bodies.map((b,k)=>({...b,k,d:distances(joined[k]?{...b,cuts:joined[k]}:b,x0,z0)})).filter(b=>b.d)
  if(!list.length)return {bed,wet}
  const road=new Float32Array(n).fill(1e3),keep=new Float32Array(n).fill(1e3)
  for(const [line,half] of roads)for(let k=1;k<line.length;k++)near(road,x0,z0,...line[k-1],...line[k],half,half+26)
  for(const ring of houses){for(let k=0;k<ring.length;k++)near(keep,x0,z0,...ring[k],...ring[(k+1)%ring.length],0,26);fill([ring.flat()],x0,z0,m=>{keep[m]=0})}
  for(let m=0;m<n;m++){
    let g=NaN,h=NaN,deepest=Infinity
    const x=x0+m%side*fine,z=z0+Math.floor(m/side)*fine
    let own=list.filter(b=>b.d[m]<19.2)
    if(!own.length||sea.some(([a,b,c,d])=>x>=X+a&&x<=X+b&&z>=c&&z<=d))continue
    if(own.length>1)own=own.sort((a,b)=>b.d[m]-a.d[m]) // the nearest last: it has the say
    h=g=levelAt(grid,X,Z,x,z)
    // A road, a track or a house keeps its ground, and most of a step of the mesh beside it, or its edge would hang.
    const room=Math.max(0,Math.min(road[m]-2.2,keep[m]-1))
    for(const b of own){
      const L=levelAt(b.level,X,Z,x,z),d=b.d[m]
      if(L==null)continue
      const c=carved(d,L,g,b.deep,room,b.line?.25:.15) // a brook is too narrow for a flat shore
      if(d<=0){g=deepest===Infinity?c:Math.min(g,c);if(d<deepest){deepest=d;wet[m]=b.k+1}}
      else g=c
    }
    // Two ponds of different levels a step of the mesh apart: a dam between them, or the upper water would hang over the lower.
    if(own.length>1&&room)for(const up of own)if(typeof up.level==='number'&&up.d[m]<diagonal)for(const low of own)
      if(typeof low.level==='number'&&up.level-low.level>.3&&low.d[m]>0&&(up.d[m]>0||low.d[m]<diagonal)){g=Math.max(g,up.level+.1);if(wet[m]===up.k+1)wet[m]=0}
    if(Math.abs(g-h)>.004)bed[m]=g
    else if(wet[m])bed[m]=h
  }
  return {bed,wet}
}
const diagonal=fine*Math.SQRT2+.01
// B1782: the map draws a wide river in pieces: an edge that two pieces of the same level share runs across the water and is
// no shore either (a bank stood along it, right under Tartu's Kaarsild). For each body its cuts with these, or undefined.
export function seams(bodies){
  const key=(...p)=>p.map(v=>v.toFixed(1)).join(),same=(a,b)=>typeof a==='number'||typeof b==='number'?a===b:!!a&&!!b,edges=new Map()
  const each=(b,fn)=>b.rings?.forEach((r,n)=>{for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const p=key(r[j],r[j+1]),q=key(r[i],r[i+1]);if(p!==q)fn(p<q?p+' '+q:q+' '+p,n,i/2)}})
  bodies.forEach((b,k)=>each(b,e=>edges.has(e)?edges.get(e).add(k):edges.set(e,new Set([k]))))
  return bodies.map((b,k)=>{
    let cuts
    each(b,(e,n,i)=>{if([...edges.get(e)].some(o=>o!==k&&same(b.level,bodies[o].level)))(cuts??=b.rings.map((r,m)=>b.cuts?.[m]?.slice()||Array(r.length/2).fill(0)))[n][i]=1})
    return cuts
  })
}
// Metres from a body's edge at each fine point, under 0 in it; null when it reaches no point.
function distances(b,x0,z0){
  const d=new Float32Array(side*side).fill(reach)
  if(b.line){
    for(let k=1;k<b.line.length;k++)near(d,x0,z0,...b.line[k-1],...b.line[k],b.width/2+narrow(b.width),reach+b.width)
  }else{
    for(const [n,r] of b.rings.entries())for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if(!b.cuts?.[n]?.[i/2])near(d,x0,z0,r[j],r[j+1],r[i],r[i+1],0,reach)
    fill(b.rings,x0,z0,m=>{d[m]=-Math.abs(d[m])})
  }
  return d.some(v=>v<19.2)?d:null
}
// Lowers the distances (less `half`) of the fine points within r of a stretch.
function near(d,x0,z0,ax,az,bx,bz,half,r){
  const i0=Math.max(0,Math.ceil((Math.min(ax,bx)-r-x0)/fine)),i1=Math.min(side-1,Math.floor((Math.max(ax,bx)+r-x0)/fine))
  const j0=Math.max(0,Math.ceil((Math.min(az,bz)-r-z0)/fine)),j1=Math.min(side-1,Math.floor((Math.max(az,bz)+r-z0)/fine))
  const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const px=x0+i*fine-ax,pz=z0+j*fine-az,f=clamp((px*dx+pz*dz)/l,0,1),v=Math.hypot(px-dx*f,pz-dz*f)-half
    if(v<d[j*side+i])d[j*side+i]=v
  }
}
// Calls hit(m) for the fine points inside flat rings, even-odd.
function fill(rings,x0,z0,hit){
  for(let j=0;j<side;j++){
    const z=z0+j*fine,xs=[]
    for(const r of rings)for(let i=0,q=r.length-2;i<r.length;q=i,i+=2)if((r[i+1]>z)!==(r[q+1]>z))xs.push(r[i]+(r[q]-r[i])*(z-r[i+1])/(r[q+1]-r[i+1]))
    xs.sort((a,b)=>a-b)
    for(let k=1;k<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((xs[k-1]-x0)/fine));i<=side-1&&x0+i*fine<=xs[k];i++)hit(j*side+i)
  }
}

// Over the wire: runs [first point, height in cm, …] of the changed ground, and [first point, body, count, …] of the water.
export function pack({bed,wet}){
  const runs=[],water=[]
  let run=null
  for(let m=0;m<bed.length;m++){
    if(Number.isNaN(bed[m]))run=null
    else{if(!run)runs.push(run=[m]);run.push(Math.round(bed[m]*100))}
    if(wet[m]){if(m&&wet[m-1]===wet[m])water[water.length-1]++;else water.push(m,wet[m],1)}
  }
  return {bed:runs,wet:water}
}
export function unpack({bed:runs,wet:water}){
  const bed=new Float32Array(side*side).fill(NaN),wet=new Uint8Array(side*side)
  for(const r of runs)for(let k=1;k<r.length;k++)bed[r[0]+k-1]=r[k]/100
  for(let k=0;k<water.length;k+=3)wet.fill(water[k+1],water[k],water[k]+water[k+2])
  return {bed,wet}
}
// The body (0, 1, …) whose water lies at a point, by the corners of its fine cell, or -1.
export function bodyAt(wet,X,Z,x,z){
  const i=Math.floor((x-X+150)/fine),j=Math.floor((z-Z+150)/fine)
  if(i<-1||j<-1||i>96||j>96)return -1
  const k=clamp(j,0,95)*side+clamp(i,0,95)
  return (wet[k]||wet[k+1]||wet[k+side]||wet[k+side+1])-1
}
// The cells of the fine ground a body's water lies over, as flat rectangles: rows of them, a run each.
export function sheet(wet,body,X,Z){
  const out=[],at=k=>wet[k]===body+1
  for(let j=0;j<96;j++)for(let i=0,from=-1;i<=96;i++){
    const k=j*side+i,on=i<96&&(at(k)||at(k+1)||at(k+side)||at(k+side+1))
    if(on&&from<0)from=i
    if(!on&&from>=0){
      const [a,b,c,d]=[X-150+from*fine,Z-150+j*fine,X-150+i*fine,Z-150+(j+1)*fine]
      out.push([a,b,c,b,c,d,a,d]);from=-1
    }
  }
  return out
}
// How deep one stands before one swims, and how far under the surface a swimmer's feet hang (as in the sea: sea.js swim()).
export const wade=1.18
