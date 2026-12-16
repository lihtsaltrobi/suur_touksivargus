import {project} from './projection.js'

// Choose the mix from the route's home tile, not the viewer's location.
// A car keeps the same body and paint when passing between districts.
const centres=[[24.734286,59.43847],[26.7066249,58.3736865],[28.1990496,59.3684526]].map(project)
function mix(id){
  const [x,z]=id.split(',',2).map(Number)
  if(Math.hypot(x-600,z)<1500)return [3,9,10]
  if(centres.some(([u,v])=>Math.hypot(x-u,z-v)<6500))return [1,4,8]
  return [1,2,12]
}

// Body style and paint of a traffic car, picked from its id. Sports cars are rare.
const paints={
  Sport:[0xe01f26,0xffc800,0xf26a1b,0x1d1f24],
  SUV:[0x2f4a3c,0x3a3f47,0xd9dde0,0x6b2230],
  Estate:[0x7d8a94,0x4b5f52,0x8a6f4e,0x2f4468]
}
export function bodywork(id){
  let h=7
  for(const c of id)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0
  h=Math.imul(h^h>>>15,0x2c1b3c6d)>>>0;h^=h>>>13
  const [sport,suv,estate]=mix(id)
  const n=(h>>>0)%16,type=n<sport?'Sport':n<suv?'SUV':n<estate?'Estate':'Car'
  return {type,color:paints[type]?.[(h>>>8)%4]}
}

const key=([x,z])=>x+','+z
const unit=(a,b)=>{
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  return {len,dx:(b[0]-a[0])/len,dz:(b[1]-a[1])/len}
}

// Street segments joined wherever two polylines share a vertex.
export function network(ways){
  const nodes=new Map()
  const join=(k,edge)=>{if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(edge)}
  for(const {line,width} of ways){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],len=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(len<.1)continue
      const edge={a,b,width,len}
      join(key(a),edge);join(key(b),edge)
    }
  }
  return nodes
}
export function edgeBetween(nodes,a,b){
  return (nodes.get(key(a))||[]).find(e=>key(e.b)===key(b)||key(e.a)===key(b))
}

// A route out from one segment: at every junction take some other street
// that fits, chosen by the seed so that every client picks the same one.
// The route ends at a dead end or once it is long enough.
export function walk(nodes,first,from,seed,fit,maxLength){
  const to=key(first.a)===key(from)?first.b:first.a
  const legs=[{from,to,width:first.width,len:first.len}]
  let edge=first,total=first.len
  while(total<maxLength){
    const at=legs.at(-1).to
    const options=(nodes.get(key(at))||[]).filter(e=>e!==edge&&fit(e))
    if(!options.length)break
    edge=options[(seed+legs.length*31)%options.length]
    const next=key(edge.a)===key(at)?edge.b:edge.a
    legs.push({from:at,to:next,width:edge.width,len:edge.len});total+=edge.len
  }
  return legs
}

// A point beside a leg: d metres along it, side metres to its right. Facing
// along (dx,dz) with y up, the right-hand side is (-dz,dx), as in Estonia's
// right-hand traffic.
function beside(leg,d,side){
  const {dx,dz}=unit(leg.from,leg.to)
  return [leg.from[0]+dx*d-dz*side,leg.from[1]+dz*d+dx*side]
}
const reverse=leg=>({...leg,from:leg.to,to:leg.from})
// Half circle around the end of a leg from its right lane to its left lane.
// The third element marks a turning point, which the sampler drives slowly.
function uturn(leg,lane){
  const {dx,dz}=unit(leg.from,leg.to),points=[]
  for(let i=1;i<8;i++){
    const q=Math.PI*i/8,s=lane*Math.cos(q),f=lane*Math.sin(q)
    points.push([leg.to[0]-dz*s+dx*f,leg.to[1]+dx*s+dz*f,1])
  }
  return points
}

// The closed path of one car: out on the right lane, a half circle at the far
// end, back on the other lane and a half circle home.
export function carPath(legs,lane){
  const back=legs.map(reverse).reverse(),points=[]
  for(const leg of legs)points.push(beside(leg,0,lane),beside(leg,leg.len,lane))
  points.push(...uturn(legs.at(-1),lane))
  for(const leg of back)points.push(beside(leg,0,lane),beside(leg,leg.len,lane))
  points.push(...uturn(back.at(-1),lane))
  points.push(points[0])
  return points
}
// A walker keeps to one pavement and simply turns around at both ends.
// extra moves the path further from the road, for animals near the walls.
export function walkerPath(legs,extra=0){
  const side=leg=>-(leg.width/2+.65+extra),points=[]
  for(const leg of legs)points.push(beside(leg,0,side(leg)),beside(leg,leg.len,side(leg)))
  for(const leg of legs.map(reverse).reverse())points.push(beside(leg,0,-side(leg)),beside(leg,leg.len,-side(leg)))
  points.push(points[0])
  return points
}

// Where something is on a closed path at a time, with the heading eased
// across corners. Turning points are driven at the slower speed.
export function sampler(points,speed,turnSpeed=speed*.45){
  const edges=[];let total=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],{len,dx,dz}=unit(a,b)
    if(len<1e-6)continue
    const secs=len/((a[2]||b[2])?turnSpeed:speed)
    edges.push({a,len,dx,dz,secs,at:total});total+=secs
  }
  const count=edges.length,blend=2.2
  return {seconds:total,at(time){
    const t=((time%total)+total)%total
    let i=0
    while(i<count-1&&t>=edges[i].at+edges[i].secs)i++
    const e=edges[i],d=Math.min(e.len,(t-e.at)/e.secs*e.len)
    // Near a vertex the heading is halfway between the two edges and eases
    // to this edge's own direction over the blend distance or half the edge.
    const half=Math.min(blend,e.len/2)
    let hx=e.dx,hz=e.dz
    const toward=(other,f)=>{
      const mx=hx+(other.dx-hx)*f,mz=hz+(other.dz-hz)*f
      if(Math.hypot(mx,mz)>.3){hx=mx;hz=mz}
    }
    if(d<half)toward(edges[(i-1+count)%count],.5*(1-d/half))
    else if(e.len-d<half)toward(edges[(i+1)%count],.5*(1-(e.len-d)/half))
    return {x:e.a[0]+e.dx*d,z:e.a[1]+e.dz*d,heading:Math.atan2(hx,hz)}
  }}
}
