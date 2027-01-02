// B951: keep houses off the carriageway. Pure geometry on footprints ({line,holes?} with
// [[x,z],…] rings, holes being courtyards) and ways ({line,width,passage?,bridge?}).
// city.js drops what stands on a street, tests and the browser check count it.
// B1686: indices, not destructuring: until it is optimised a destructuring walks each point with an iterator, and
// this runs for every point tested against every house nearby.
export function within(line,x,z){
  let hit=false
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],u=p[0],v=p[1],a=q[0],c=q[1]
    if((v>z)!==(c>z)&&x<(a-u)*(z-v)/(c-v)+u)hit=!hit
  }
  return hit
}
const near=(x,z,a,b,c,d)=>{
  const dx=c-a,dz=d-b,f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x-a-dx*f,z-b-dz*f)
}
const side=(a,b,c,d,x,z)=>Math.sign((c-a)*(z-b)-(d-b)*(x-a))
function segments(p,q){
  const [[a,b],[c,d]]=p,[[e,f],[g,h]]=q
  if(side(a,b,c,d,e,f)*side(a,b,c,d,g,h)<0&&side(e,f,g,h,a,b)*side(e,f,g,h,c,d)<0)return 0
  return Math.min(near(a,b,e,f,g,h),near(c,d,e,f,g,h),near(e,f,a,b,c,d),near(g,h,a,b,c,d))
}
// Inside the walls: in the outline and not in a courtyard.
export const solid=(f,x,z)=>within(f.line,x,z)&&!f.holes?.some(h=>within(h,x,z))
const edges=f=>[f.line,...f.holes||[]]
const box=line=>{
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
  for(const [x,z] of line){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  return [x0,x1,z0,z1]
}
// Distance between a footprint's walls and a way's centreline, 0 where they cross or the line runs inside.
export function gap(f,way){
  const L=way.line
  if(L.some(([x,z])=>solid(f,x,z)))return 0
  let best=Infinity
  for(const line of edges(f))for(let i=1;i<line.length;i++)for(let k=1;k<L.length;k++){
    best=Math.min(best,segments([line[i-1],line[i]],[L[k-1],L[k]]))
    if(!best)return 0
  }
  return best
}
// How far a footprint reaches into the way's carriageway, at most half its width.
export const intrusion=(f,way)=>Math.max(0,way.width/2-gap(f,way))
// The way without its first and last `ends` metres.
export function trim(L,ends=4){
  const lens=L.map((p,k)=>k?Math.hypot(p[0]-L[k-1][0],p[1]-L[k-1][1]):0),total=lens.reduce((a,b)=>a+b,0)
  if(total<=2*ends)return []
  const at=d=>{for(let k=1;k<L.length;k++){if(d<=lens[k]){const t=d/(lens[k]||1);return [k,[L[k-1][0]+(L[k][0]-L[k-1][0])*t,L[k-1][1]+(L[k][1]-L[k-1][1])*t]]}d-=lens[k]}return [L.length-1,L.at(-1)]}
  const [i,a]=at(ends),[j,b]=at(total-ends)
  return [a,...L.slice(i,j),b]
}
// Metres of the way's centreline inside the footprint. The first and last `ends` metres do not
// count: a driveway mapped up to a garage door ends just inside the wall.
export function crossing(f,way,ends=4){
  const L=way.line,total=L.reduce((s,p,k)=>k?s+Math.hypot(p[0]-L[k-1][0],p[1]-L[k-1][1]):0,0)
  let along=0,inner=0
  for(let k=1;k<L.length;k++){
    const [a,b]=L[k-1],[c,d]=L[k],len=Math.hypot(c-a,d-b),n=Math.ceil(len)
    for(let s=0;s<n;s++){
      const t=(s+.5)/n,at=along+len*t
      if(at>ends&&at<total-ends&&solid(f,a+(c-a)*t,b+(d-b)*t))inner+=len/n
    }
    along+=len
  }
  return inner
}
// A street cars drive on, drawn at ground level: building passages, tunnels, covered and
// underground ways (tagged by the live extract) and bridges legitimately pass a building.
export const carriageway=w=>w.width>=4&&!w.passage&&!w.bridge
// Ways whose reach (half width plus `margin`) overlaps the footprint's bounding box.
export function around(f,ways,margin=0){
  const [x0,x1,z0,z1]=box(f.line)
  return ways.filter(w=>{
    const r=w.width/2+margin,[a0,a1,c0,c1]=w.box||=box(w.line)
    return a0-r<x1&&a1+r>x0&&c0-r<z1&&c1+r>z0
  })
}
// The road wins: a mapped house goes when a carriageway runs at least 3 m through it.
export const onRoad=(f,ways)=>around(f,ways).some(w=>carriageway(w)&&crossing(f,w)>=3)
// A generated filler house needs free land: no way of any kind within `margin` of its walls.
export const free=(f,ways,margin=1.5)=>around(f,ways,margin).every(w=>gap(f,w)>=w.width/2+margin)
// Count footprints standing on a carriageway: run through by one (`through`), or reaching more
// than `depth` metres into one away from its ends (`edge`).
export function overlaps(footprints,ways,depth=1){
  const roads=ways.filter(carriageway)
  let through=0,edge=0
  for(const f of footprints){
    const near=around(f,roads)
    if(near.some(w=>crossing(f,w)>=3))through++
    else if(near.some(w=>{const L=trim(w.line);return L.length>1&&intrusion(f,{line:L,width:w.width})>depth}))edge++
  }
  return {through,edge}
}
// The stretch of a named street around one of its label points ([x,z,name,angle], the angle
// giving the sign's normal): tiles without their own streets yet still know where these run.
export const stub=([x,z,,a],half=30)=>({width:7,line:[[x-Math.cos(a)*half,z+Math.sin(a)*half],[x+Math.cos(a)*half,z-Math.sin(a)*half]]})
export const rectangle=(x,z,a,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>
  [x+(u*w*Math.cos(a)+v*d*Math.sin(a))/2,z+(v*d*Math.cos(a)-u*w*Math.sin(a))/2])
// Stand-in houses while a tile's buildings load. They used to stand 18 m either side of the
// known main roads, which put whole rows on the service roads beside Laagna tee that the bundled
// network does not have. Now one stands on each address point ([x,z,street,number,kind,…], the
// centre of a real building), turned to the nearest known street, and only on free land: clear
// of every known way, the streets under the name labels and the houses already placed. `ok(x,z)`
// adds the caller's own checks (water, rails, stations, the tile it belongs to).
export function fillers(addresses,ways,names,ok=()=>true){
  const known=[...ways,...names.map(n=>stub(n))],out=[]
  for(const [x,z,,,kind] of addresses){
    if(!ok(x,z))continue
    let a=0,best=Infinity
    for(const w of known)for(let k=1;k<w.line.length;k++){
      const [p,q]=w.line[k-1],[u,v]=w.line[k],d=near(x,z,p,q,u,v)
      if(d<best){best=d;a=Math.atan2(u-p,v-q)+Math.PI/2}
    }
    const big=/apartments|commercial|retail|office|industrial|school|public/.test(kind)
    const w=big?24:12,d=big?12:9,house={x,z,a,w,d,h:big?15:7,line:rectangle(x,z,a,w,d)}
    if(!free(house,known,1)||out.some(o=>Math.hypot(o.x-x,o.z-z)<30&&(house.line.some(([p,q])=>solid(o,p,q))||o.line.some(([p,q])=>solid(house,p,q)))))continue
    out.push(house)
  }
  return out
}

// Whether a point lies in one of the circles [x,z,r]. B1982: a loop; taken apart in an arrow each made garbage, for thousands of
// points a tile. B2423: a long list (the yards of a town give hundreds, and every tuft of grass asks) is asked by squares of CELL m. Such a
// list may grow, as a tile's does while it is built, but a circle in it is never moved.
const FEW=24,CELL=12,WIDE=48,grids=new WeakMap()
const cellKey=(i,j)=>(i+50000)*100000+j+50000
function gridOf(circles){
  let g=grids.get(circles)
  if(!g||g.n>circles.length)grids.set(circles,g={n:0,cells:new Map(),wide:[]})
  for(;g.n<circles.length;g.n++){
    const c=circles[g.n],x=c[0],z=c[1],r=c[2]
    if(!(r>0))continue
    if(r>WIDE){g.wide.push(c);continue}
    for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){
      const k=cellKey(i,j),l=g.cells.get(k);if(l)l.push(c);else g.cells.set(k,[c])
    }
  }
  return g
}
function inAny(circles,x,z){
  for(let i=0;i<circles.length;i++){const c=circles[i];const dx=x-c[0],dz=z-c[1];if(c[2]>0&&dx*dx+dz*dz<c[2]*c[2])return true}
  return false
}
export function among(circles,x,z){
  if(!circles)return false
  if(circles.length<=FEW)return inAny(circles,x,z)
  const g=gridOf(circles),l=g.cells.get(cellKey(Math.floor(x/CELL),Math.floor(z/CELL)))
  return l!==undefined&&inAny(l,x,z)||g.wide.length>0&&inAny(g.wide,x,z)
}
