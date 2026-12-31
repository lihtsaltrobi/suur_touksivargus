// Measured road and rail heights at crossings the elevation model gets wrong (server/grades.json, from
// ALS point clouds). A tile gets the lines near it as {kind,width,blend,line:[[x,z,H]…],bridge}, H in
// metres above sea level. A road line carries the road surface and cuts the ground down to it; a rail
// line carries the track bed, raises the ground to it and stays level over its bridge; an open one (B1415,
// a default from OSM bridge tags) raises nothing under the deck. A deck line
// (B1421) is a road carried over others on a viaduct and its ramps: the OSM ways running along it take its
// height, and the ground and every road crossing under it keep their own. A ground line (B1424) raises the
// ground to it, like a rail bed without the rails: the plateau at a bridge abutment the elevation model rounds off.
// A bed line (B2261) is a railway track's smooth profile (server/rail-smooth.mjs): what all the others begin from beside the rails.
// A stair line (B2157, server/stairs.mjs) is a mapped stair as it is walked: its ground came with it, as a patch whose points are the
// corners of the page's own ground mesh (nodes; null: as it was), so the line itself changes no ground.
// A yard line (B1813) lays the ground and the tracks beside a railway platform on its slope.

// Side slopes of a cut or an embankment are 1:1 and reach at most 8 m out. Under a road the ground lies just
// below it and stays level one ground cell (city.js, 3.1 m) past the corridor, so no slope pokes through.
const fall=8,slope=1,sink=.15,shoulder=4.5,ledge=2.5
// B1425: a default cut under a short bridge has a narrower shoulder, so the abutment road keeps its height.
const edge=g=>g.shoulder??shoulder
// B1906: broad [from, to, more, steep]: between those metres of a road line its level floor is `more` metres wider on each
// side, eased in over 25 m, and its wall `steep` to 1, so that it does not reach the streets above: where the pavements and cycle paths of its carriageways reach past it they climbed the wall.
const most=g=>g.half+(g.broad?.[2]||0),halfAt=(g,s)=>g.broad?g.half+g.broad[2]*soft(Math.min(s-g.broad[0],g.broad[1]-s)/25):g.half

// Game heights and the length along each line, once per tile.
export function prepare(grades,datum){
  if(grades?.some(g=>g.net!=null))grades=[...grades].sort((a,b)=>(b.net??1e9)-(a.net??1e9)) // B2263: the bigger highway comes last, over the others
  return (grades||[]).map(g=>{
    if(g.kind==='patch')return {...g,h:g.h.map(h=>h===null?null:h-datum)}
    let s=0
    const line=g.line.map(([x,z,h],k)=>{if(k)s+=Math.hypot(x-g.line[k-1][0],z-g.line[k-1][1]);return [x,z,h-datum,s]})
    // B1415: an open rail line (a default over an OSM bridge) leaves the ground under its deck alone.
    const span=g.open&&g.bridge?g.bridge.map(([x,z])=>nearest(line,x,z).s).sort((a,b)=>a-b):null
    // B1606: the line's bounding box, so shape() passes over the lines far from a ground vertex without a search.
    const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
    return {...g,line,length:s,half:g.width/2,span,box}
  })
}

// The closest point of a line: distance, height and distance along it.
// B1686: one object for the answer, not one for each nearer segment on the way (the most garbage of a tile's build).
// B1674: a road's line has over a hundred points, asked for ten thousand times a second in a drive: a long one is looked
// through by its boxes of RUN pieces (runsOf), the same answer to the last bit. A line is never changed once it is asked about.
const RUN=8,LONG=2*RUN,runs=new WeakMap()
function runsOf(line){
  let r=runs.get(line);if(r)return r
  const box=[],n=line.length
  for(let i=1;i<n;i+=RUN){
    let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity,px=NaN,pz=NaN
    for(let k=i;k<Math.min(n,i+RUN);k++){
      const [p,q]=line[k-1],[u,v]=line[k]
      if((u-p)*(u-p)+(v-q)*(v-q)<1e-4)continue
      if(px!==px){px=p;pz=q}
      a=Math.min(a,p,u);b=Math.min(b,q,v);c=Math.max(c,p,u);d=Math.max(d,q,v)
    }
    box.push(a,b,c,d,px,pz)
  }
  runs.set(line,r=Float64Array.from(box));return r
}
let away=new Float64Array(64)
function nearestLong(line,x,z){
  const box=runsOf(line),n=box.length/6
  if(away.length<n)away=new Float64Array(n*2)
  let most=Infinity // some piece is as near as this
  for(let k=0,j=0;k<n;k++,j+=6){
    const px=box[j+4]
    if(px!==px){away[k]=Infinity;continue}
    const u=x<box[j]?box[j]-x:x>box[j+2]?x-box[j+2]:0,v=z<box[j+1]?box[j+1]-z:z>box[j+3]?z-box[j+3]:0,p=x-px,q=z-box[j+5],m=p*p+q*q
    away[k]=u*u+v*v;if(m<most)most=m
  }
  let bd=Infinity,bu=0,bv=0,bf=0,at=0
  for(let k=0;k<n;k++){
    if(away[k]===Infinity||away[k]>most+1e-6)continue
    for(let i=k*RUN+1,to=Math.min(line.length,i+RUN);i<to;i++){
      const a=line[i-1],b=line[i],ax=a[0],az=a[1],dx=b[0]-ax,dz=b[1]-az,len2=dx*dx+dz*dz
      if(len2<1e-4)continue
      const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),u=x-ax-dx*f,v=z-az-dz*f,d=u*u+v*v
      if(d<bd){bd=d;bu=u;bv=v;bf=f;at=i}
    }
    if(bd<most)most=bd
  }
  if(!at)return null
  const a=line[at-1],b=line[at]
  return {d:Math.hypot(bu,bv),h:a[2]+(b[2]-a[2])*bf,s:a[3]+(b[3]-a[3])*bf}
}
export function nearest(line,x,z){
  if(line.length>LONG&&x===x&&z===z)return nearestLong(line,x,z)
  let bd=Infinity,bu=0,bv=0,bh=0,bs=0,found=false // bd: squared, Math.hypot only for the answer (B1771)
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],ax=a[0],az=a[1],dx=b[0]-ax,dz=b[1]-az,len2=dx*dx+dz*dz
    if(len2<1e-4)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),u=x-ax-dx*f,v=z-az-dz*f,d=u*u+v*v
    if(!found||d<bd){found=true;bd=d;bu=u;bv=v;bh=a[2]+(b[2]-a[2])*f;bs=a[3]+(b[3]-a[3])*f}
  }
  return found?{d:Math.hypot(bu,bv),h:bh,s:bs}:null
}

// The line's height at the closest point, eased into the ground model over its ends.
export function level(g,x,z,base,reach){
  const p=nearest(g.line,x,z)
  if(!p||p.d>reach)return null
  // blend [start, end]: B1421, a deck line that meets another deck does not ease down at that end.
  const [a,b]=Array.isArray(g.blend)?g.blend:[g.blend,g.blend],w=Math.min(1,a>0?p.s/a:1,b>0?(g.length-p.s)/b:1)
  // B1927: base may be a function of the line, asked only where the line eases into the ground (streets.js under()).
  if(typeof base==='function')base=w<1?base(g):0
  return {d:p.d,h:base+(p.h-base)*w,w,s:p.s}
}

// B1939: how far (0-1) a point beside a smoothed profile, d metres off its line, belongs to a bridge's ramp closer by: the other
// carriageway's, which the profile's verge pulled down in a step. 0 on a street that has both.
const banked=(grades,x,z,d)=>{
  let most=0
  for(const g of grades)if(g.kind==='ground'&&g.default&&!g.smooth&&!far(g,x,z,g.half+2)){const p=nearest(g.line,x,z);if(p&&p.d<g.half+2)most=Math.max(most,Math.min(1,(d-p.d)/2,(g.half+2-p.d)/2,(g.length-p.s)/12))}
  return most
}
// Track bed at a point inside a rail corridor, or null; the higher of two.
// Road surface inside a road corridor and its shoulder, or null. Where corridors overlap, or a corridor
// meets the ground at its shoulder, the heights blend, so no strip laid across the seam has a step in it.
// B1939: ground: the ground as it is drawn there, when known: the road never lies under it. Where a smoothed profile eases out
// over higher ground both the ground and the road on it were eased, the road twice, and grass lay on it.
// Whether surface() of a road has anything to say there: a road's profile whose box comes near.
export function byRoad(grades,x,z){
  for(let i=0;i<grades.length;i++){const g=grades[i];if(g.kind==='road'&&!g.walk&&!g.over&&!far(g,x,z,most(g)+edge(g)))return true}
  return false
}
export function surface(grades,kind,x,z,base,drawn){
  const ground=drawn??base
  let y=null,sum=0,weight=0,net=false
  for(const g of grades){
    if(g.net!=null){if(kind==='road'&&!g.over&&!far(g,x,z,g.half+edge(g)))net=true;continue}
    if(g.kind!==kind||g.walk||far(g,x,z,kind==='rail'?g.half:most(g)+edge(g)))continue
    if(kind==='rail'){const p=level(g,x,z,base,g.half);if(p&&(y===null||p.h>y))y=p.h;continue}
    // B1505: a smoothed road profile (server/road-smooth.mjs) eases into the ground as the game has it, ramps included.
    const p=level(g,x,z,g.smooth?ground:base,most(g)+edge(g)),half=p?halfAt(g,p.s):0
    if(!p||p.d>half+edge(g))continue
    const w=Math.min(1,(half+edge(g)-p.d)/edge(g))
    // B958: a smoothed profile's verge never pulls a bank beside it (the ramp of the other carriageway's bridge) down:
    // across the verge it eases from the profile to the ground where that stands higher.
    const v=g.smooth?Math.min(1,Math.max(0,(p.d-g.half)/edge(g))):0,t=v>0&&v<1?Math.max(v,banked(grades,x,z,p.d)*Math.min(1,v*8)):v
    sum+=w*(p.h+Math.max(0,ground-p.h)*t);weight+=w
  }
  if(kind==='rail'||!weight&&!net)return y
  let h=weight?ground+(sum/weight-ground)*Math.min(1,weight):ground
  if(net){h=highways(grades,x,z,h,0);if(!weight&&!reached)return null}
  return drawn===undefined?h:Math.max(h,ground)
}

// B2263: the highways' own profiles (net: their rank; server/highway-profile.mjs) laid over a height y: the road's as it is without
// them, or the ground's, which lies `sunk` under the road. Within the carriageway and its verge it is the profile itself, up or down;
// across the shoulder it eases into what there is, a bank falling 1:1 and a cutting's wall rising 1:1 past it, but up to the bank of
// a bridge (`bank`) within the shoulder. The lines come the biggest road last, so a lesser one meets it at its height. Road and
// ground go by the same rule, so that no edge of the road hangs over the grass or lies under it. On one road's own asphalt the verge
// of another beside it (the other carriageway, a metre higher) says nothing.
const VERGE=2,own=(g,d)=>Math.min(1,Math.max(0,(g.half-VERGE+1.5-d)/1.5))
// A bridge without a measured deck (over) has the profile too: the street on it lies there (streets.js span()), and the ground under it
// stays `clear` lower, but nothing is raised to it.
const clear=.4,skirt=3.4
// The height there, null past its ends, undefined where there is no such bridge.
export const overHighway=(grades,x,z)=>{let best=null;for(const g of grades||[])if(g.over&&g.net!=null&&!far(g,x,z,g.half+1)){const p=nearest(g.line,x,z);if(p&&p.d<=g.half+1&&(!best||p.d<best.d))best={...p,out:(p.s<.01||p.s>g.length-.01)&&p.d>.3}}return best?best.out?null:best.h:undefined}
let reached=false,asphalt=0 // whether the last point asked for was on one, and how far on its carriageway (0-1)
export const byHighway=(grades,x,z)=>{for(const g of grades||[])if(g.net!=null&&!g.over&&!far(g,x,z,g.half)&&nearest(g.line,x,z)?.d<g.half)return true;return false}
function highways(grades,x,z,y,sunk,bank=-Infinity){
  let cover=0,first=0,second=0,at=null;reached=false
  const close=[]
  for(const g of grades)if(g.net!=null&&!g.over){
    const wide=g.half+edge(g);if(far(g,x,z,wide+fall))continue
    const p=nearest(g.line,x,z);if(!p||p.d>wide+fall)continue
    const mine=own(g,p.d);close.push([g,p,mine])
    if(mine>first){second=first;first=mine;at=g}else if(mine>second)second=mine
  }
  asphalt=first
  for(const [g,p,mine] of close){
    const wide=g.half+edge(g)
    // An end: at a bridge the ground stops with the road (cap), a free one eases out along it (blend).
    let along=1
    for(const k of [0,1]){
      const s=k?g.length-p.s:p.s
      if(g.blend?.[k]>0)along=Math.min(along,s/g.blend[k])
      if(g.cap?.[k]&&s<.01){
        const e=g.line[k?g.line.length-1:0],q=g.line[k?g.line.length-2:1],l=Math.hypot(e[0]-q[0],e[1]-q[1])||1
        along=Math.min(along,1-((x-e[0])*(e[0]-q[0])+(z-e[1])*(e[1]-q[1]))/l/2)
      }
    }
    if(along<=0)continue
    along=soft(along)
    const h=p.h-sunk,out=Math.max(0,p.d-g.half),past=Math.max(0,p.d-wide),w=Math.min(1,Math.max(0,(wide-p.d)/edge(g)))
    let up=past*slope+(out-past)*cover
    if(bank>h&&out)up=Math.max(up,(bank-h)*Math.min(1,out/edge(g)))
    const c=Math.max(h-out*slope,Math.min(h+up,y))
    along*=1-(g===at?second:first)*(1-mine)
    y+=(c+(h-c)*w-y)*along
    if(w>0){reached=true;cover=Math.max(cover,w*along)}
  }
  if(!sunk)return y
  // No grass over an edge: within a cell of the ground's mesh of a road's asphalt it does not stand over that road, be it the other
  // carriageway's verge.
  for(const [g,p] of close)if(p.d<g.half-VERGE+skirt&&y>p.h-sunk&&!(g.cap&&(p.s<.01||p.s>g.length-.01)))y+=(p.h-sunk-y)*soft(Math.min(1,g.blend[0]>0?p.s/g.blend[0]:1,g.blend[1]>0?(g.length-p.s)/g.blend[1]:1))
  for(const g of grades)if(g.over&&g.net!=null&&!far(g,x,z,g.half+edge(g))){const p=nearest(g.line,x,z);if(p&&p.d<g.half+edge(g)&&p.s>.01&&p.s<g.length-.01)y=Math.min(y,p.h-clear*Math.min(1,p.s/3,(g.length-p.s)/3)-.03+Math.max(0,p.d-g.half))}
  return y
}

// The ground: raised under rail beds and ground lines with sloped sides, then cut down along roads. A road
// cut wins, so a rail bridge spans the gap a road runs through; only on the cut's side slopes a ground line
// holds (B1424), so the wall under a bridge abutment stands straight and the deck meets the ground at its end.
const far=(g,x,z,r)=>!!g.box&&(x<g.box[0]-r||x>g.box[2]+r||z<g.box[1]-r||z>g.box[3]+r)
export function shape(grades,x,z,base){
  for(const g of grades)if(g.kind==='patch')base=patched(g,x,z,base)
  base=beds(grades,x,z,base,true);const rails=bedded
  let y=base,bank=-Infinity
  // B1467: a walk line also fills the ground up to it, so stairs over a hollow stand on a bank.
  for(const g of grades)if(g.kind==='rail'||g.kind==='ground'||g.walk&&g.kind!=='stair'){
    if(far(g,x,z,g.half+fall))continue
    const p=level(g,x,z,base,g.half+fall)
    if(!p||g.span&&p.s>g.span[0]&&p.s<g.span[1])continue
    const h=p.h-Math.max(0,p.d-g.half)*slope
    y=Math.max(y,h)
    if(g.kind==='ground')bank=Math.max(bank,h)
  }
  y=yards(grades,x,z,y)
  const raised=y
  let net=false
  for(const g of grades)if(g.kind==='road'){
    if(far(g,x,z,most(g)+edge(g)+fall))continue
    if(g.net!=null){net=true;continue}
    const p=level(g,x,z,g.smooth?raised:base,most(g)+edge(g)+fall),half=p?halfAt(g,p.s):0
    if(!p||p.d>half+edge(g)+fall)continue
    // B958: across a smoothed profile's verge a ground line comes in too, eased from the profile's edge: the ramp of
    // a bridge beside it.
    const cut=p.h-sink*p.w+Math.max(0,p.d-half-edge(g))*(g.broad?1+(g.broad[3]-1)*(half-g.half)/g.broad[2]:slope),v=g.smooth?Math.min(1,Math.max(0,(p.d-half)/edge(g))):p.d>half+edge(g)?1:0,t=g.smooth&&v>0&&v<1&&bank>cut?Math.max(v,banked(grades,x,z,p.d)*Math.min(1,v*8)):v
    // B2261: a smoothed road comes up (or down) to the rails it crosses, it does not dig them out.
    const low=bank>cut?cut+(bank-cut)*t:cut
    y=Math.min(y,g.smooth&&rails&&raised>low?low+(raised-low)*rails:low)
  }
  if(net){y=highways(grades,x,z,y,sink,bank);if(rails&&raised>y)y+=(raised-y)*rails*soft((1.8-raised+y)/.4);else if(rails)y-=(y-raised)*rails*(1-asphalt)} // up to the rails it crosses, not to those over it, nor over a track beside it
  // B1777: and along a deck a car wide where the model or an embankment beside it stands over it: the grass lay on the
  // branch of a fork that comes down to the ground. A deck in the air is far over the ground and cuts nothing.
  // B1939: a default deck too: the ground at its end, or between its ends, stood over it. Not a street's ramp: it eases into
  // the bare model, under the bank it may lie on.
  // B1901: and along a path's own cutting (cut, server/foot-ramps.mjs), to its very height.
  for(const g of grades)if(g.kind==='deck'&&(g.cut||g.width>=5&&!g.ramp)){
    if(far(g,x,z,g.half+ledge+fall))continue
    const p=level(g,x,z,base,g.half+ledge+fall)
    if(!p)continue
    // B1906: at an end it comes up under the deck's very road: the street that goes on from there lies on the ground, and
    // lay `sink` lower, with a strip of grass across it in the step.
    const low=g.cut?.03:g.default?lapped:lapped+(sink-lapped)*soft(Math.min(p.s,g.length-p.s)/6)
    if(p.h<y+low)y=Math.min(y,p.h-low*p.w+Math.max(0,p.d-g.half-ledge)*slope)
    if(!g.cut&&!g.default)y=lap(g,x,z,y,p)
  }
  return y
}
// B1906: ground up to `lift` lower than the end of a deck a car wide comes up to it there, eased out along the street that
// goes on. Where the deck ends higher than that it ends in the air, or at another deck, and the ground stays.
const lapped=.01,lift=.6
function lap(g,x,z,y,p){
  const gap=p.h-lapped-y
  if(gap<=0||gap>=lift)return y
  const ends=Array.isArray(g.blend)?g.blend:[g.blend,g.blend],n=g.line.length-1
  for(const k of [0,1]){
    if(ends[k]>0)continue
    const e=g.line[k?n:0],q=g.line[k?n-1:1],l=Math.hypot(e[0]-q[0],e[1]-q[1])||1,ux=(e[0]-q[0])/l,uz=(e[1]-q[1])/l
    const on=(x-e[0])*ux+(z-e[1])*uz,off=Math.abs((x-e[0])*uz-(z-e[1])*ux)
    if(on<-8||on>12)continue
    y+=gap*soft((on+8)/4)*soft((12-on)/8)*soft((g.half+ledge+4-off)/4)*soft((lift-gap)/.2)
    break
  }
  return y
}

// B2261: the ground along a railway track: the track's own smooth height, up or down, over its bed, eased out over `shy` metres to the
// sides. Tracks side by side have one height where they are, so it does not matter which comes first. ground: not under a bridge.
const shy=5
let bedded=0 // how much of the last point asked for was a track's own bed, 0-1
export function beds(grades,x,z,base,ground=false){
  bedded=0
  for(const g of grades)if(g.kind==='bed'&&!(ground&&g.over)&&!far(g,x,z,g.half+shy)){
    const p=nearest(g.line,x,z);if(!p||p.d>g.half+shy)continue
    const w=soft((g.half+shy-p.d)/shy);base+=(p.h-base)*w;if(w>bedded)bedded=w
  }
  return base
}
// B1813: the ground and the tracks beside a railway platform made even with it (platform-rules.js yard()): the line's own
// height, up or down, over its width, eased out over 6 m to the sides and `blend` metres at its ends.
const verge=6,soft=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export function yards(grades,x,z,base){
  for(const g of grades)if(g.kind==='yard'){
    const p=nearest(g.line,x,z);if(!p||p.d>g.half+verge||p.s<.01||p.s>g.length-.01)continue
    base+=(p.h-base)*soft((g.half+verge-p.d)/verge)*soft(p.s/g.blend)*soft((g.length-p.s)/g.blend)
  }
  return base
}

// B1467: a patch of measured ground in cells of step metres ({x,z,step,cols,rows,h} game heights row by row from
// the north-west corner), eased into the elevation model over its edge metres.
export function patched(g,x,z,base){
  if(g.nodes){const i=Math.round((x-g.x)/g.step),j=Math.round((z-g.z)/g.step);return i<0||j<0||i>=g.cols||j>=g.rows?base:g.h[j*g.cols+i]??base} // B2157
  const u=(x-g.x)/g.step,v=(z-g.z)/g.step,W=g.cols-1,H=g.rows-1
  if(u<0||v<0||u>W||v>H)return base
  const i=Math.min(W-1,Math.floor(u)),j=Math.min(H-1,Math.floor(v)),a=u-i,b=v-j,h=(di,dj)=>g.h[(j+dj)*g.cols+i+di]
  const y=h(0,0)*(1-a)*(1-b)+h(1,0)*a*(1-b)+h(0,1)*(1-a)*b+h(1,1)*a*b
  const w=Math.min(1,Math.min(u,v,W-u,H-v)*g.step/g.edge)
  return base+(y-base)*w*w*(3-2*w)
}
// Whether a point lies within reach of a line's corridor and side slopes, plus r: there the ground
// bends between the elevation model's samples, so what lies on it is cut finer.
export function graded(grades,x,z,r=0){
  return grades.some(g=>{
    if(g.kind==='stair')return false // B2157: its patch says so
    if(g.kind==='patch')return x>g.x-r&&z>g.z-r&&x<g.x+g.step*(g.cols-1)+r&&z<g.z+g.step*(g.rows-1)+r
    if(g.kind==='bed')return !g.over&&!far(g,x,z,g.half+shy+r)&&nearest(g.line,x,z)?.d<g.half+shy+r
    const p=nearest(g.line,x,z);return p&&p.d<most(g)+edge(g)+fall+r
  })
}

// The deck of each rail bridge: its two ends, track bed height, and width.
export function bridges(grades){
  return grades.filter(g=>g.kind==='rail'&&g.bridge).map(g=>{
    const [a,b]=g.bridge.map(([x,z])=>nearest(g.line,x,z))
    return {from:g.bridge[0],to:g.bridge[1],y:Math.max(a.h,b.h),width:g.width,id:g.id}
  })
}

// B1467: the heights of the walk lines (stairs and their landings) a point stands on. Two flights of a switchback can
// lie one over the other; footing() takes the one within a step of the feet.
export function walks(grades,x,z){
  const out=[]
  for(const g of grades)if(g.walk&&!far(g,x,z,g.half+.21)){const p=nearest(g.line,x,z);if(p&&p.d<=g.half+.2)out.push(p.h)}
  return out
}
// B1421: the measured deck height at a point within reach (half its width) of a deck line, or null.
export function deckLevel(g,x,z,base,reach=g.half){return level(g,x,z,base,reach)?.h??null}
// B1777: where measured decks a car wide part or join they lie over each other, each with its own measured height a hand
// or two from the other's. There they are one surface: the mean of all of them, each weighed by how far inside its
// corridor the point is, so it eases from one deck to the next; a deck more than `apart` metres over or under is another
// level and left out.
const apart=1.6,mates=new WeakMap()
function near(grades,g){
  let m=mates.get(g)
  if(m?.grades===grades)return m.list
  const list=g.kind!=='deck'||g.width<5||!g.box?[]:grades.filter(q=>q!==g&&q.kind==='deck'&&q.width>=5&&q.box&&
    q.box[0]<g.box[2]+q.half+g.half&&q.box[2]>g.box[0]-q.half-g.half&&q.box[1]<g.box[3]+q.half+g.half&&q.box[3]>g.box[1]-q.half-g.half)
  mates.set(g,{grades,list})
  return list
}
export function common(grades,g,x,z,base,reach=g.half){
  const own=level(g,x,z,base,reach),others=own?near(grades,g):[]
  // B1927: a street's ramp never lies under the ground it comes down to, which may lean across it.
  const over=h=>g.ramp&&typeof base==='function'?Math.max(h,base(g)):h
  if(!own)return null
  if(!others.length)return over(own.h)
  let sum=0,weight=0
  for(const q of others){
    const r=q.half+1
    if(x<q.box[0]-r||x>q.box[2]+r||z<q.box[1]-r||z>q.box[3]+r)continue
    const p=level(q,x,z,base,r)
    if(!p||(g.ramp||q.ramp)&&(p.s<.01||p.s>q.length-.01))continue // B1927: a street's ramp begins where its deck ends
    const w=(r-p.d)*Math.min(1,Math.max(0,(apart-Math.abs(p.h-own.h))*2))
    sum+=w*(p.h-own.h);weight+=w
  }
  return over(weight?own.h+sum/(weight+Math.max(.05,g.half+1-own.d)):own.h)
}
// The heights of every deck over a point. wide(g,x,z,d): whether g reaches out to x,z, d metres off its line, though that
// is past its corridor (B1777: the pavements it carries and the filled wedge between two decks, deck-ribbon.js).
export function decks(grades,x,z,base,wide){
  const out=[]
  for(const g of grades)if(g.kind==='deck'){
    if(g.box){const r=g.half+(wide?6:0);if(x<g.box[0]-r||x>g.box[2]+r||z<g.box[1]-r||z>g.box[3]+r)continue}
    let h=common(grades,g,x,z,base)
    if(h==null&&wide){const p=nearest(g.line,x,z);if(p&&p.d<g.half+6&&wide(g,x,z))h=common(grades,g,x,z,base,Infinity)}
    if(h!=null)out.push(h)
  }
  return out
}
// Whether a point lies under (or on) a deck line's footprint, plus r: no tree or prop stands there,
// it would grow through the deck or out of a ramp wall.
export function underDeck(grades,x,z,r=1){
  return grades.some(g=>g.kind==='deck'&&nearest(g.line,x,z)?.d<=g.half+r)
}
// B1425: a deck's abut [start, end]: the metres at each end where a way heading along it rides it though the way
// runs on past the line. A default deck runs 8 m on over each abutment, which the ground mesh cannot draw as a
// wall next to the road under it; a measured one over an underpass the OSM ways are not split at. A way
// crossing under it does not ride.
const heading=(line,x,z)=>{
  let best=null
  for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az,len2=dx*dx+dz*dz
    if(len2<1e-4)continue
    const f=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/len2)),d=Math.hypot(x-ax-dx*f,z-az-dz*f),l=Math.sqrt(len2)
    if(!best||d<best.d)best={d,u:dx/l,v:dz/l,x:ax+dx*f,z:az+dz*f}
  }
  return best
}
// B1927: a street's own ramp (server/street-ramps.mjs) carries that street alone, not one that runs beside it on the ground:
// its line lies on the way's, but for what the page rounds off a bend.
const owners=new WeakMap()
export function madeFor(g,way){
  let ways=owners.get(g);if(!ways)owners.set(g,ways=new WeakMap())
  let is=ways.get(way)
  if(is===undefined){
    const line=(way.mapped||way.line||[]).map(([x,z])=>[x,z,0,0])
    ways.set(way,is=way.width>=4&&!way.bridge&&!way.passage&&(g.planned||g.line).every(([x,z])=>nearest(line,x,z)?.d<1.2))
  }
  return is
}
// B1927: where the page pushes two branches of a fork apart (road-joins.js) such a ramp goes with its street, so that its slab and
// parapets run along the street's edges. Once for a tile's streets, before anything is built on them (city.js).
export function followStreets(grades,ways){
  // B2284: a ramp measured no wider than its lanes (apart, server/grades.json) has no pavements.
  if(grades?.some(g=>g.apart))for(const w of ways)if(w.width>=4&&carrier(grades,w)?.apart)w.bare=true
  for(const g of grades||[])if(g.ramp&&!g.followed){
    const mine=ways.filter(w=>madeFor(g,w)),way=mine.find(w=>w.mapped)
    if(!mine.length)continue
    g.followed=true
    if(!way)continue
    let s=0
    const line=way.line.map(([x,z],k)=>{if(k)s+=Math.hypot(x-way.line[k-1][0],z-way.line[k-1][1]);return [x,z,0,s]}),old=g.line,total=g.length
    const a=nearest(line,...old[0]).s,b=nearest(line,...old.at(-1)).s
    if(Math.abs(b-a)<total*.7||Math.abs(b-a)>total*1.4)continue
    const at=(l,v)=>{let k=1;while(k<l.length-1&&l[k][3]<v)k++;const [p,q]=[l[k-1],l[k]],f=q[3]>p[3]?(v-p[3])/(q[3]-p[3]):0;return p.map((e,i)=>e+(q[i]-e)*f)}
    const f=[...old.map(p=>p[3]/total),...line.map(p=>(p[3]-a)/(b-a)).filter(v=>v>0&&v<1)].sort((p,q)=>p-q).filter((v,k,l)=>!k||v-l[k-1]>.2/total)
    s=0;g.planned=old // B1982: madeFor() goes by it, also in a tile worker, which has not asked before
    g.line=f.map(v=>{const [x,z]=at(line,a+(b-a)*v);return [x,z,at(old,v*total)[2],0]}).map((p,k,l)=>{if(k)s+=Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]);p[3]=s;return p})
    g.length=s;g.abut=[s+1,s+1]
    const xs=g.line.map(p=>p[0]),zs=g.line.map(p=>p[1]);g.box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
  }
}
export function abutment(grades,way,x,z){
  let ramp=null,near=Infinity
  for(const g of grades){
    if(g.kind!=='deck'||!g.abut||g.foot&&way.width>=4)continue // B1892: no car on a path's ramp
    if(g.ramp){
      // The closest of the street's own, also a little out where its fork is pushed apart, and beside its very start,
      // which lies on the deck: the corner between the deck's square end and a branch lay on the ground.
      if(!madeFor(g,way))continue
      const p=nearest(g.line,x,z)
      if(p&&p.d<near&&p.d<g.half+9&&p.s<g.length-.01&&(p.s>.01||p.d<heading(way.line,x,z).d+.05)){near=p.d;ramp=g}
      continue
    }
    const p=nearest(g.line,x,z)
    // Kerbs and pavements too, a few metres out.
    const r=g.half+(g.foot||way.width<4&&!way.bridge?.3:3) // B1892: a path beside a deck is on it only within its edge
    // B1927: a path's ramp also right beside its very start, where the path's corner fell to the ground at the bridge's end.
    if(p&&p.s<.01&&g.foot&&p.d<=r&&way.width<4&&p.d<heading(way.line,x,z).d+.05)return g
    if(!p||p.d>r||p.s<.01||p.s>g.length-.01||p.s>g.abut[0]+.5&&p.s<g.length-g.abut[1]-.5)continue // not past its ends, the bridge ends too
    const a=heading(g.line,x,z),b=heading(way.line,x,z)
    // B1927: of a default deck only a street whose middle is on it: the other carriageway beside it, down on the ground, was
    // lifted where its kerb came near, up to 3 m.
    if(b&&b.d<r&&(!g.default||g.foot||way.width<4||nearest(g.line,b.x,b.z).d<g.half-.5)&&Math.abs(a.u*b.u+a.v*b.v)>.7)return g
  }
  return ramp
}
// B1545: the deck a line (a tram track) runs along at a point: inside the deck's corridor, between its ends and
// heading along it. Unlike carrier() the rest of the line need not lie on the deck, so a track that runs on past
// where a viaduct's ramp begins rides the ramp; a track crossing under the deck does not.
export function deckAlong(grades,line,x,z){
  const b=heading(line,x,z)
  if(!b)return null
  for(const g of grades){
    if(g.kind!=='deck'||g.foot||g.ramp)continue
    const p=nearest(g.line,x,z)
    if(!p||p.d>g.half||p.s<.01||p.s>g.length-.01)continue
    const a=heading(g.line,x,z)
    if(Math.abs(a.u*b.u+a.v*b.v)>.7)return g
  }
  return null
}
// The deck line a way rides on: every point of the way within its corridor and every piece of it
// along the line, so a road crossing under it or running beside it at the ground stays down.
// B1777: by its line as mapped: a branch pushed off its fork's stem (road-joins.js) left its deck's corridor, lost the
// deck and lay on the ground under it, a bare slab above.
const rides=new WeakMap()
export function carrier(grades,way){
  if(!way?.line||way.line.length<2)return null
  const known=rides.get(way)
  if(known&&known.grades===grades)return known.g
  const line=way.mapped||way.line
  let found=null
  for(const g of grades){
    if(g.kind!=='deck'||g.ramp&&!madeFor(g,way))continue
    if(!line.every(([x,z])=>nearest(g.line,x,z)?.d<=g.half))continue
    const along=line.slice(1).every(([u,v],i)=>{
      const [x,z]=line[i],len=Math.hypot(u-x,v-z)
      if(len<1)return true
      const a=nearest(g.line,x+(u-x)*.45,z+(v-z)*.45),b=nearest(g.line,x+(u-x)*.55,z+(v-z)*.55)
      return Math.abs(b.s-a.s)>=.1*len*.7 // within about 45 degrees of the line
    })
    if(along){found=g;break}
  }
  rides.set(way,{grades,g:found})
  return found
}
