import {project} from './projection.js'

// Choose the mix from the route's home tile, not the viewer's location.
// A car keeps the same body and paint when passing between districts.
const centres=[[24.734286,59.43847],[26.7066249,58.3736865],[28.1990496,59.3684526]].map(project)
// Whether a tile lies outside the towns, by the id of one of its cars.
export const country=id=>{const [x,z]=id.split(',',2).map(Number);return centres.every(([u,v])=>Math.hypot(x-u,z-v)>=6500)}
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

// Street segments joined wherever two polylines share a vertex. far: a street past the tile, for routes only.
export function network(ways){
  const nodes=new Map()
  const join=(k,edge)=>{if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(edge)}
  for(const {line,width,oneway,lanes,far} of ways){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],len=Math.hypot(b[0]-a[0],b[1]-a[1])
      if(len<.1)continue
      const edge={a,b,width,len,oneway:!!oneway,lanes:lanes||0,far:!!far}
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
  const leg=(e,from,to)=>({from,to,width:e.width,len:e.len,oneway:e.oneway,lanes:e.lanes})
  const legs=[leg(first,from,to)]
  let edge=first,total=first.len
  while(total<maxLength){
    const at=legs.at(-1).to
    const options=(nodes.get(key(at))||[]).filter(e=>e!==edge&&fit(e))
    if(!options.length)break
    edge=options[(seed+legs.length*31)%options.length]
    const next=key(edge.a)===key(at)?edge.b:edge.a
    legs.push(leg(edge,at,next));total+=edge.len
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

// B1043: the lane along each leg as [start,end]. Where one leg turns into the next, both lanes end at
// the point where they cross, so a car turning right does not overshoot the corner and come back to it.
function inLane(legs,off,closed=false){
  const ends=legs.map(l=>[beside(l,0,off(l)),beside(l,l.len,off(l))])
  for(let i=0;i<ends.length-(closed?0:1);i++){
    const j=(i+1)%ends.length,p=meet(ends[i],ends[j])
    if(p&&j!==i){ends[i][1]=p;ends[j][0]=p}
  }
  return ends
}
// Where two lanes cross, if it is close to where they end and start.
function meet([a,b],[c,d]){
  const ux=b[0]-a[0],uz=b[1]-a[1],vx=d[0]-c[0],vz=d[1]-c[1],lu=Math.hypot(ux,uz),lv=Math.hypot(vx,vz)
  if(lu<1e-6||lv<1e-6)return null
  const cross=ux*vz-uz*vx
  // Straight on or turning right back: keep both ends as they are.
  if(Math.abs(cross)/lu/lv<.05||(ux*vx+uz*vz)/lu/lv<-.8)return null
  const f=((c[0]-a[0])*vz-(c[1]-a[1])*vx)/cross,g=((c[0]-a[0])*uz-(c[1]-a[1])*ux)/cross
  const p=[a[0]+ux*f,a[1]+uz*f]
  if(f<.05||g>.95||Math.hypot(p[0]-b[0],p[1]-b[1])>8)return null
  return p
}
// The closed path of one car: out on the right lane, a half circle at the far
// end, back on the other lane and a half circle home.
export function carPath(legs,lane){
  const back=legs.map(reverse).reverse(),points=[]
  points.push(...inLane(legs,()=>lane).flat())
  points.push(...uturn(legs.at(-1),lane))
  points.push(...inLane(back,()=>lane).flat())
  points.push(...uturn(back.at(-1),lane))
  points.push(points[0])
  return points
}
// B950: lanes. A one-way carriageway has them all in one direction, others half each way.
export function lanesOf({width,oneway,lanes}){
  const room=Math.max(1,Math.floor((width+.4)/(oneway?3:6)))
  const told=oneway?lanes:Math.floor(lanes/2)
  return Math.min(4,told?Math.min(told,room):Math.max(1,oneway?Math.min(2,room):width>=12?Math.min(2,room):1))
}
// Metres to the right of the centre line for a car that likes lane pick (0 is the rightmost).
export function laneOffset(leg,pick){
  const n=lanesOf(leg),k=pick%n
  if(leg.oneway)return ((n-1)/2-k)*Math.min(3.4,leg.width/n)
  return n===1?1.52:leg.width/2/n*(n-k-.5)
}
// The way a car may leave a junction: any two-way street, or a one-way street from its start.
const legal=at=>e=>!e.oneway||key(e.a)===at
// Turn rules where carriageways meet: a car may not turn back sharper than about 135°, neither from the
// edge it came on nor from the way it was heading up to 60 m back (`ref`). That stops a turn from one
// carriageway of a split into the other, back into its own turn lane, and a U-turn made of two left turns
// over a short link inside a junction. Only where nothing else leaves (a dead end of the data) may it turn back.
const farEnd=(e,at)=>key(e.a)===at?e.b:e.a,BACK=60
const dirOf=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
// Where an edge leads: 20 m on along the street, through nodes that only join two pieces of it.
function ahead(nodes,at,e){
  let q=farEnd(e,at),run=e.len,edge=e,k=at
  while(run<20){
    const list=(nodes?.get(key(q))||[]).filter(x=>x.width>=4)
    if(list.length!==2)break
    const next=list.find(x=>x!==edge);if(!next)break
    k=key(q);q=farEnd(next,k);run+=next.len;edge=next
  }
  return q
}
// B1353: all cars on one tile use the same road network. At the same
// end of an edge the immediate and 20 m directions never change. The
// decision whether to take that turn still depends on the car's route.
const directions=new WeakMap()
function exitDirection(nodes,at,p,e,far){
  if(!nodes)return dirOf(p,farEnd(e,at))
  let cache=directions.get(nodes)
  if(!cache){cache=new Map();directions.set(nodes,cache)}
  let ends=cache.get(e)
  if(!ends){ends=new Map();cache.set(e,ends)}
  let entry=ends.get(at)
  if(!entry){entry={near:dirOf(p,farEnd(e,at))};ends.set(at,entry)}
  return far?(entry.far??=dirOf(p,ahead(nodes,at,e))):entry.near
}
export function sane(from,at,edges,refs=[],nodes=null,p=at.split(',').map(Number)){
  if(!from)return edges
  const din=dirOf(from,p)
  const back=(d,e,far=false)=>{const o=exitDirection(nodes,at,p,e,far);return d[0]*o[0]+d[1]*o[1]<=-.7}
  const ok=edges.filter(e=>!back(din,e)&&!refs.some(r=>r&&(back(r,e)||back(r,e,true))))
  if(ok.length)return ok
  // Nothing but turning back on the way the car came: the street goes on that way. At a dead end, back.
  const plain=edges.filter(e=>!back(din,e))
  return plain.length?plain:edges
}
// The reference headings after driving from a to b: the one at the start of this stretch of BACK metres
// and of the stretch before, so a turn back is caught even where a new stretch starts in the middle of it.
export function heading([ref,run,older],a,b){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  return !ref||run+len>BACK?[dirOf(a,b),len,ref]:[ref,run+len,older]
}
// The search runs over (node, where the car came from), so the turn rule holds at every junction on it.
function wayHome(nodes,end,start,fit,limit,came=null,ref=[null,0,null],links=true){
  const angle=d=>d?Math.round(Math.atan2(d[0],d[1])*4/Math.PI):'',bin=r=>angle(r[0])+'/'+angle(r[2]),goal=key(start)
  const s0=key(end)+'|'+(came?key(came):'')+'|'+bin(ref),best=new Map([[s0,0]]),from=new Map(),open=new Map([[s0,[end,came,ref]]])
  while(open.size){
    let state,low=Infinity
    for(const k of open.keys())if(best.get(k)<low){low=best.get(k);state=k}
    if(low>limit)return null
    const [p,prev,r]=open.get(state),at=key(p);open.delete(state)
    if(at===goal){
      const legs=[]
      for(let k=state;from.has(k);k=from.get(k).state)legs.unshift(from.get(k).leg)
      return legs
    }
    const reach=(q,cost,leg,back=p)=>{
      const h=back?heading(r,p,q):[null,0,null],k=key(q)+'|'+(back?key(back):'')+'|'+bin(h)
      if(low+cost<(best.get(k)??Infinity)){best.set(k,low+cost);from.set(k,{state,leg});open.set(k,[q,back,h])}
    }
    const exits=(nodes.get(at)||[]).filter(e=>fit(e)&&legal(at)(e)),out=sane(prev,at,exits,[r[0],r[2]],nodes,p)
    for(const e of out){const q=key(e.a)===at?e.b:e.a;reach(q,e.len,{from:p,to:q,width:e.width,len:e.len,oneway:e.oneway,lanes:e.lanes})}
    // A link only where the data really ends: never across a junction, nor where only the streets past
    // the tile (far) seem to end.
    const here=nodes.get(at)||[]
    if(!exits.length&&links&&here.length<3&&!here.every(e=>e.far))for(const [k,edges] of nodes){
      if(k===at||!edges.some(e=>fit(e)&&e.oneway&&key(e.a)===k))continue
      const q=edges.find(e=>e.oneway&&key(e.a)===k).a,d=Math.hypot(q[0]-p[0],q[1]-p[1])
      if(d<32)reach(q,d*3,{from:p,to:q,len:d,link:true},null)
    }
  }
  return null
}
// The way out of one car's trip: as walk() goes, but only in legal directions.
export function outward(nodes,first,from,seed,fit,maxLength){
  const start=key(from)===key(first.a)?first.a:first.b
  const step=(e,at)=>{const back=key(e.a)!==key(at);return {from:at,to:back?e.a:e.b,width:e.width,len:e.len,oneway:e.oneway,lanes:e.lanes}}
  const legs=[step(first,start)]
  let edge=first,total=first.len,ref=heading([null,0,null],legs[0].from,legs[0].to)
  while(total<maxLength){
    const at=legs.at(-1).to,options=sane(legs.at(-1).from,key(at),(nodes.get(key(at))||[]).filter(e=>e!==edge&&fit(e)&&legal(key(at))(e)),[ref[0],ref[2]],nodes)
    if(!options.length)break
    edge=options[(seed+legs.length*31)%options.length]
    legs.push(step(edge,at));total+=edge.len;ref=heading(ref,at,legs.at(-1).to)
  }
  return legs
}
// A round trip over streets where some are one-way: out, then home by the shortest legal way.
// null when the map has no way home.
export function circuit(nodes,legs,fit){
  const start=legs[0].from
  // Too deep into one-way streets: try again from an earlier junction. A way home without a link (a U-turn
  // across to the other carriageway where the data ends) is better, even from further back.
  for(const links of [false,true])for(let n=legs.length;n>0;n=n>6?n-3:n-1){
    const home=wayHome(nodes,legs[n-1].to,start,fit,1500,legs[n-1].from,undefined,links)
    if(home)return [...legs.slice(0,n),...home]
  }
  return null
}
// B1043: a loop instead of turning back mid-street. From a junction on the way out, the shortest way home
// over other streets than the ones driven out, so the car comes round the block and rejoins its first street
// without a U-turn. Tries the last few junctions, latest first. null when no such loop is near.
export function ring(nodes,legs,fit,limit=900){
  const start=legs[0].from
  for(let n=legs.length,tries=0;n>0&&tries<4;n--){
    if((nodes.get(key(legs[n-1].to))||[]).filter(fit).length<3)continue
    tries++
    const used=new Set(legs.slice(0,n).map(l=>edgeBetween(nodes,l.from,l.to)))
    const home=wayHome(nodes,legs[n-1].to,start,e=>fit(e)&&!used.has(e),limit,legs[n-1].from)
    if(home?.length&&!home.some(l=>l.link))return [...legs.slice(0,n),...home]
  }
  return null
}
// Where a trip with no loop turns back: at a junction or a real dead end, never between two pieces of
// one street. The trip first carries on to the end of the street it is on, up to 400 m more, else it is
// cut back to its last junction.
export function turnPoint(nodes,legs,fit){
  const ways=at=>(nodes.get(key(at))||[]).filter(fit),out=[...legs]
  for(let more=0;more<400;){
    const last=out.at(-1),here=ways(last.to)
    if(here.length!==2)return out
    const edge=edgeBetween(nodes,last.from,last.to),next=here.find(e=>e!==edge)
    if(!next)return out
    const to=key(next.a)===key(last.to)?next.b:next.a
    out.push({from:last.to,to,width:next.width,len:next.len,oneway:next.oneway,lanes:next.lanes});more+=next.len
  }
  for(let n=legs.length;n>1;n--)if(ways(legs[n-1].to).length!==2)return legs.slice(0,n)
  return legs
}
// Half circle from p to q that bulges the way the car was heading.
function swing(p,q,dx,dz){
  const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,r=Math.hypot(q[0]-p[0],q[1]-p[1])/2,points=[]
  for(let i=1;i<8;i++){const t=Math.PI*i/8;points.push([mx+(p[0]-mx)*Math.cos(t)+dx*r*Math.sin(t),mz+(p[1]-mz)*Math.cos(t)+dz*r*Math.sin(t),1])}
  return points
}
// The closed path of a circuit, each leg in the car's own lane. A leg straight back along the same
// street and a link to the other carriageway are turned in a half circle.
export function circuitPath(legs,pick){
  const real=legs.filter(l=>!l.link&&l.len>.1),points=[],off=l=>laneOffset(l,pick),ends=inLane(real,off,true)
  real.forEach((leg,i)=>{
    const next=real[(i+1)%real.length],[a,b]=ends[i]
    points.push(a,b)
    const {dx,dz}=unit(leg.from,leg.to),n=unit(next.from,next.to)
    if(dx*n.dx+dz*n.dz<-.8)points.push(...swing(b,beside(next,0,laneOffset(next,pick)),dx,dz))
  })
  points.push(points[0])
  return points
}
// Where one traffic car drives at any time. Two-way streets keep the plain trip out and back. With
// one-way streets on the way it is a legal round trip. A one-way street with no way home on the map is
// driven to its end, and after a few seconds out of sight (gone) the car starts over.
export function drive(nodes,first,from,seed,fit,maxLength,speed){
  const pick=seed*7+3>>2,plain=walk(nodes,first,from,seed,fit,maxLength)
  const there=legs=>legs.some(l=>lanesOf(l)>1)?circuitPath([...legs,...legs.map(reverse).reverse()],pick):carPath(legs,1.52)
  if(!plain.some(l=>l.oneway)){
    const loop=ring(nodes,plain,e=>fit(e)&&!e.oneway)
    return sampler(loop?circuitPath(loop,pick):there(turnPoint(nodes,plain,e=>fit(e)&&!e.oneway)),speed)
  }
  const legs=outward(nodes,first,from,seed,fit,maxLength),round=circuit(nodes,legs,fit)
  if(round)return sampler(circuitPath(round,pick),speed)
  if(!first.oneway)return sampler(there(walk(nodes,first,from,seed,e=>fit(e)&&!e.oneway,maxLength)),speed)
  const trip=sampler(legs.flatMap(l=>[beside(l,0,laneOffset(l,pick)),beside(l,l.len,laneOffset(l,pick))]),speed)
  const seconds=trip.seconds+6,start=trip.at(0),end=trip.at(trip.seconds-1e-6)
  let previous,phase
  return {seconds,at(time,watched){
    if(!watched||previous===undefined||time<previous)phase=((time%seconds)+seconds)%seconds
    else{
      // Stop at the open end until the player looks away. The start can
      // come into view during the six second gap, so check both crossings.
      const next=phase+(time-previous)
      if(phase<trip.seconds&&next>=trip.seconds&&watched(end)){
        previous=time;phase=trip.seconds-1e-6
        return {...end,stopped:true}
      }
      phase=next>=seconds&&watched(start)?seconds:next%seconds
    }
    previous=watched?time:undefined
    return phase<trip.seconds?trip.at(phase):{...start,gone:true}
  }}
}
// Where the dashed lines between lanes go, in metres from the centre line.
export function laneMarks(way){
  const n=lanesOf(way),w=way.width
  if(way.oneway)return Array.from({length:n-1},(_,i)=>(i+1-n/2)*Math.min(3.4,w/n))
  return Array.from({length:2*n-1},(_,i)=>(i+1-n)*w/2/n)
}
// Where a walker can keep beside a leg, best first: its own pavement, closer to the kerb, then the other
// pavement. On a path it may also use the middle.
function lanesFor({width},extra,last){
  const far=width/2+.65+extra,list=width<4?[far,far*.6,0]:[far,far+.9,width/2+.15,width/2-.5]
  const own=list.map(s=>-s),other=list.map(s=>s)
  return last>0?[...other,...own]:[...own,...other]
}
// How far from p towards q the way is free, in metres.
function freeFor(p,q,hit){
  const len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.ceil(len/.5))
  for(let i=0;i<=n;i++)if(hit(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n))return i?len*(i-1)/n:-1
  return len
}
const open=(points,hit)=>points.every((p,i)=>!i||freeFor(points[i-1],p,hit)>=Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])-1e-9)
// A walker keeps to the pavements and simply turns around at both ends. hit(x,z) tells where a wall
// stands (B1010): the walker changes side or goes round by the junction, and turns back where nothing
// is free. null when there is no room to walk at all.
// extra moves the path further from the road, for animals near the walls.
export function walkerPath(legs,extra=0,hit=()=>false){
  const out=[];let last=-1,length=0
  for(const leg of legs){
    const at=out.at(-1),lanes=lanesFor(leg,extra,last)
    const ways=lanes.flatMap(s=>{
      const a=beside(leg,0,s),b=beside(leg,leg.len,s)
      if(!at)return [{s,a,b,via:[]}]
      const via=[[],[leg.from]].find(v=>open([at,...v,a],hit))
      return via?[{s,a,b,via}]:[]
    })
    const whole=ways.find(o=>open([o.a,o.b],hit))
    if(whole){out.push(...whole.via,whole.a,whole.b);last=whole.s;length+=leg.len;continue}
    // As far as the wall, and from there back again. A trip may also start beyond a wall.
    let best=null
    for(const o of ways){
      const go=freeFor(o.a,o.b,hit)-.6
      if(go>(best?.go??2.5))best={go,points:[...o.via,o.a,beside(leg,go,o.s)]}
    }
    if(!at)for(const o of ways){
      const go=freeFor(o.b,o.a,hit)-.6
      if(go>(best?.go??2.5)+(best?.on?0:1))best={go,on:true,s:o.s,points:[beside(leg,leg.len-go,o.s),o.b]}
    }
    if(best){out.push(...best.points);length+=best.go}
    if(!best?.on)break
    last=best.s
  }
  if(length<2.5)return null
  return [...out,...out.slice(0,-1).reverse()]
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
  let i=0
  return {seconds:total,at(time){
    const t=((time%total)+total)%total
    // Most frames stay on the same edge. Seek by time after a wrap or a jump.
    if(t<edges[i].at||i+1<count&&t>=edges[i+1].at){
      let lo=0,hi=count
      while(lo+1<hi){
        const mid=(lo+hi)>>1
        if(edges[mid].at<=t)lo=mid
        else hi=mid
      }
      i=lo
    }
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
