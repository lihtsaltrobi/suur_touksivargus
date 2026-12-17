// Measured road and rail heights at crossings the elevation model gets wrong (server/grades.json, from
// ALS point clouds). A tile gets the lines near it as {kind,width,blend,line:[[x,z,H]…],bridge}, H in
// metres above sea level. A road line carries the road surface and cuts the ground down to it; a rail
// line carries the track bed, raises the ground to it and stays level over its bridge.

// Side slopes of a cut or an embankment are 1:1 and reach at most 8 m out. Under a road the ground lies just
// below it and stays level one ground cell (city.js, 3.1 m) past the corridor, so no slope pokes through.
const fall=8,slope=1,sink=.15,shoulder=4.5

// Game heights and the length along each line, once per tile.
export function prepare(grades,datum){
  return (grades||[]).map(g=>{
    let s=0
    const line=g.line.map(([x,z,h],k)=>{if(k)s+=Math.hypot(x-g.line[k-1][0],z-g.line[k-1][1]);return [x,z,h-datum,s]})
    return {...g,line,length:s,half:g.width/2}
  })
}

// The closest point of a line: distance, height and distance along it.
export function nearest(line,x,z){
  let best=null
  for(let i=1;i<line.length;i++){
    const [ax,az,ah,as]=line[i-1],[bx,bz,bh,bs]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
    if(len2<1e-4)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),d=Math.hypot(x-ax-dx*f,z-az-dz*f)
    if(!best||d<best.d)best={d,h:ah+(bh-ah)*f,s:as+(bs-as)*f}
  }
  return best
}

// The line's height at the closest point, eased into the ground model over its ends.
function level(g,x,z,base,reach){
  const p=nearest(g.line,x,z)
  if(!p||p.d>reach)return null
  const w=g.blend>0?Math.min(1,Math.min(p.s,g.length-p.s)/g.blend):1
  return {d:p.d,h:base+(p.h-base)*w,w}
}

// Track bed at a point inside a rail corridor, or null; the higher of two.
// Road surface inside a road corridor and its shoulder, or null. Where corridors overlap, or a corridor
// meets the ground at its shoulder, the heights blend, so no strip laid across the seam has a step in it.
export function surface(grades,kind,x,z,base,ground=base){
  let y=null,sum=0,weight=0
  for(const g of grades){
    if(g.kind!==kind)continue
    if(kind==='rail'){const p=level(g,x,z,base,g.half);if(p&&(y===null||p.h>y))y=p.h;continue}
    const p=level(g,x,z,base,g.half+shoulder)
    if(!p)continue
    const w=Math.min(1,(g.half+shoulder-p.d)/shoulder)
    sum+=w*p.h;weight+=w
  }
  return kind==='rail'||!weight?y:ground+(sum/weight-ground)*Math.min(1,weight)
}

// The ground: raised under rail beds with sloped sides, then cut down along roads. A road
// cut wins, so a rail bridge spans the gap a road runs through.
export function shape(grades,x,z,base){
  let y=base
  for(const g of grades)if(g.kind==='rail'){
    const p=level(g,x,z,base,g.half+fall)
    if(p)y=Math.max(y,p.h-Math.max(0,p.d-g.half)*slope)
  }
  for(const g of grades)if(g.kind==='road'){
    const p=level(g,x,z,base,g.half+shoulder+fall)
    if(p)y=Math.min(y,p.h-sink*p.w+Math.max(0,p.d-g.half-shoulder)*slope)
  }
  return y
}

// Whether a point lies within reach of a line's corridor and side slopes, plus r: there the ground
// bends between the elevation model's samples, so what lies on it is cut finer.
export function graded(grades,x,z,r=0){
  return grades.some(g=>{const p=nearest(g.line,x,z);return p&&p.d<g.half+shoulder+fall+r})
}

// The deck of each rail bridge: its two ends, track bed height, and width.
export function bridges(grades){
  return grades.filter(g=>g.kind==='rail'&&g.bridge).map(g=>{
    const [a,b]=g.bridge.map(([x,z])=>nearest(g.line,x,z))
    return {from:g.bridge[0],to:g.bridge[1],y:Math.max(a.h,b.h),width:g.width,id:g.id}
  })
}
