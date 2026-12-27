// B1615: Bolt and Wolt couriers on bicycles and kick scooters (couriers.js). Pure rules: how many ride by the hour and
// the eateries round about, the streets they may ride (the traffic's network(), traffic.js), the shortest way along
// them, where across a street they ride (a cycle lane if it has one, else the right edge of the right lane, clear of
// the cars at the kerb and those half on the pavement), the line itself (lanePath, as cars round their corners) and
// where on it a courier is after so many metres.
import {finish} from './build-steps.js'
import {network,laneOffset} from './traffic.js'
import {lanePath} from './lane-path.js'
import {seen,fits,laneAt} from './cycle-ways-rules.js'
import {parkSeen} from './half-parking-rules.js'

// ---- How many. The meals bring the orders: lunch and dinner most, a few in the afternoon and late evening.
const meals=[[0,.05],[1,0],[9,0],[10,.15],[11.5,.6],[12.5,1],[14,.6],[16,.35],[17.5,.8],[19,1],[21,.55],[23,.2],[24,.05]]
export function demand(minutes){
  const h=((minutes/60)%24+24)%24
  for(let i=1;i<meals.length;i++){const [a,u]=meals[i-1],[b,v]=meals[i];if(h<=b)return u+(v-u)*(h-a)/(b-a)}
  return 0
}
// At most this many round the camera by the sharpness tier (quality-rules.js, 0 the full picture).
export const most=[8,6,5,3,2]
export const mostFor=level=>most[Math.max(0,Math.min(most.length-1,level|0))]
// The couriers wanted round a place with `eateries` food places within `around` m: the centre at lunch gets them all,
// a suburb street with one café now and then one.
export const around=260
export function wanted(minutes,eateries,level=0){
  if(!eateries)return 0
  return Math.round(mostFor(level)*demand(minutes)*Math.min(1,.25+eateries/12))
}

// ---- The streets. Roads and streets (4 m and wider) and the cycle paths (way.bike, B1447); no footways or stairs.
export const rideable=way=>!!way&&(way.width>=4||!!way.bike)
// The network of the given ways, its edges once each and a grid of them for finding the nearest.
const CELL=40
// B1731: graphSteps does it piece by piece (about a tenth of a millisecond each) and returns the same.
export function* graphSteps(ways){
  const streets=ways.filter(rideable),nodes=new Map(),edges=[],seenEdge=new Set(),grid=new Map()
  for(let i=0;i<streets.length;i+=20){network(streets.slice(i,i+20),[],nodes);yield}
  for(const list of nodes.values())for(const e of list){
    if(seenEdge.has(e))continue
    if(edges.length%100===99)yield
    seenEdge.add(e);edges.push(e)
    const x0=Math.floor(Math.min(e.a[0],e.b[0])/CELL),x1=Math.floor(Math.max(e.a[0],e.b[0])/CELL)
    const z0=Math.floor(Math.min(e.a[1],e.b[1])/CELL),z1=Math.floor(Math.max(e.a[1],e.b[1])/CELL)
    for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const k=i+','+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(e)}
  }
  return {nodes,edges,grid}
}
export function graphOf(ways){
  const steps=graphSteps(ways)
  for(;;){const {done,value}=steps.next();if(done)return value}
}
// The nearest point on a rideable street within `most` m of x, z: {e, f (0 at e.a, 1 at e.b), x, z, d}, or null.
export function nearest(g,x,z,most=40){
  let best=null
  const r=Math.ceil(most/CELL),ci=Math.floor(x/CELL),cj=Math.floor(z/CELL),done=new Set()
  for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++)for(const e of g.grid.get(i+','+j)||[]){
    if(done.has(e))continue
    done.add(e)
    const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],l2=dx*dx+dz*dz
    const f=l2?Math.max(0,Math.min(1,((x-e.a[0])*dx+(z-e.a[1])*dz)/l2)):0,px=e.a[0]+dx*f,pz=e.a[1]+dz*f,d=Math.hypot(px-x,pz-z)
    if(d<=most&&(!best||d<best.d))best={e,f,x:px,z:pz,d}
  }
  return best
}
// A courier may ride against a one-way street (many allow bicycles both ways), but it rather goes round.
export const AGAINST=2.5
const costOf=(e,fromA)=>e.len*(e.oneway&&!fromA?AGAINST:1)
// A small binary heap of [cost, key].
export function heap(){
  const a=[]
  return {get size(){return a.length},push(c,k){a.push([c,k]);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}},
    pop(){const top=a[0],last=a.pop();if(a.length){a[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<a.length&&a[l][0]<a[m][0])m=l;if(r<a.length&&a[r][0]<a[m][0])m=r;if(m===i)break;[a[m],a[i]]=[a[i],a[m]];i=m}}return top}}
}
// One leg of a trip from `from` to `to` along edge e, as traffic.js legs are, with which way it runs the street.
export function legOf(e,from,to,fromA){
  const end=fromA?e.a:e.b
  return {from,to,len:Math.hypot(to[0]-from[0],to[1]-from[1]),width:e.width,oneway:e.oneway,lanes:e.lanes,cycle:seen(e,end),park:parkSeen(e,end),against:e.oneway&&!fromA,way:e.way}
}
// The shortest ride between two points of nearest(), at most `most` metres: a list of legs, or null. B1982: routing() is the
// same in steps, for whoever has no need of it in this picture: a search over the streets of a town took up to 50 ms.
export const route=(...a)=>finish(routing(...a))
const CORNERS=48 // looked at in one step
export function* routing(g,s,t,most=1200){
  if(!s||!t)return null
  const pt=q=>[q.x,q.z]
  if(s.e===t.e){
    const fromA=t.f>=s.f
    if(Math.abs(t.f-s.f)*s.e.len<.5)return []
    return [legOf(s.e,pt(s),pt(t),fromA)]
  }
  // From the start point to either end of its edge.
  const dist=new Map(),prev=new Map(),open=heap()
  const seed=(k,c,via)=>{if(c<(dist.get(k)??Infinity)){dist.set(k,c);prev.set(k,via);open.push(c,k)}}
  seed(s.e.ka,costOf(s.e,false)*s.f,{start:true,fromA:false})
  seed(s.e.kb,costOf(s.e,true)*(1-s.f),{start:true,fromA:true})
  const goal=new Map([[t.e.ka,{fromA:true,c:costOf(t.e,true)*t.f}],[t.e.kb,{fromA:false,c:costOf(t.e,false)*(1-t.f)}]])
  let best=Infinity,end=null,n=0
  while(open.size){
    if(++n%CORNERS===0)yield
    const [c,k]=open.pop()
    if(c>(dist.get(k)??Infinity)||c>=best||c>most)continue
    const g2=goal.get(k)
    if(g2&&c+g2.c<best){best=c+g2.c;end=k}
    for(const e of g.nodes.get(k)||[]){
      if(e===s.e||e===t.e)continue
      const fromA=e.ka===k,next=fromA?e.kb:e.ka
      if(next===k)continue
      seed(next,c+costOf(e,fromA),{e,fromA,from:k})
    }
  }
  if(end===null||best>most)return null
  yield
  // Back from the end node to the start.
  const legs=[],g2=goal.get(end),endNode=g2.fromA?t.e.a:t.e.b
  legs.push(legOf(t.e,endNode,pt(t),g2.fromA))
  let k=end
  for(;;){
    const v=prev.get(k)
    if(v.start){const node=v.fromA?s.e.b:s.e.a;legs.push(legOf(s.e,pt(s),node,v.fromA));break}
    const e=v.e,from=v.fromA?e.a:e.b,to=v.fromA?e.b:e.a
    legs.push(legOf(e,from,to,v.fromA))
    k=v.from
  }
  return legs.reverse().filter(l=>l.len>.05)
}
// Metres right of a leg's centre line where a courier rides: a painted cycle lane's middle; on a path right of its
// middle; against a one-way street near its kerb; else the right edge of the right lane (traffic.js laneOffset), which
// keeps clear of the cars at the kerb (B964) and those half on the pavement (B1618) as the moving cars do.
export function riderOffset(leg){
  if(leg.width<4)return Math.min(.5,leg.width/4)
  const c=leg.cycle
  if(c&&(c[0]===1||c[0]===2)&&fits(leg.width,c))return laneAt(leg.width,1)
  if(leg.against)return leg.width/2-.8
  return Math.max(0,Math.min(leg.width/2-.6,laneOffset(leg,0)+1.05))
}
// The line a courier rides along the legs: [[x, z], …].
export const rideLine=legs=>legs.length?lanePath(legs,riderOffset):[]
// A line with the place after d metres along it: {x, z, heading}, heading as traffic.js sampler() gives it (atan2 of the
// direction), eased over the last metre and a half before a corner.
export function track(points){
  const cum=[0]
  for(let i=1;i<points.length;i++)cum.push(cum[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const length=cum.at(-1)||0,n=points.length
  const dirAt=i=>Math.atan2(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1])
  return {points,length,at(d,out={}){
    if(n<2){out.x=points[0]?.[0]??0;out.z=points[0]?.[1]??0;out.heading=0;return out}
    d=Math.max(0,Math.min(length,d))
    let lo=0,hi=n-1
    while(lo+1<hi){const m=(lo+hi)>>1;if(cum[m]<=d)lo=m;else hi=m}
    while(lo<n-2&&cum[lo+1]-cum[lo]<1e-6)lo++
    const seg=cum[lo+1]-cum[lo]||1,f=(d-cum[lo])/seg,a=points[lo],b=points[lo+1]
    out.x=a[0]+(b[0]-a[0])*f;out.z=a[1]+(b[1]-a[1])*f
    let h=dirAt(lo)
    const left=cum[lo+1]-d
    if(left<1.5&&lo<n-2){const u=dirAt(lo+1),diff=Math.atan2(Math.sin(u-h),Math.cos(u-h));h+=diff*.5*(1-left/1.5)}
    out.heading=h
    return out
  }}
}
// The whole way from one point to another along the streets, as a track, or null.
export const ride=(...a)=>finish(riding(...a))
export function* riding(g,from,to,most=1200){
  const s=nearest(g,from[0],from[1],45);yield
  const t=nearest(g,to[0],to[1],45);yield
  const legs=yield* routing(g,s,t,most)
  if(!legs)return null
  yield
  const line=legs.length?rideLine(legs):[[s.x,s.z],[t.x,t.z]]
  return line.length>1?track(line):null
}
// Whether something (a car, {x, z}) stands in the way of a courier at x, z heading `heading`: within `reach` m ahead
// and less than `side` m to either side of its line.
export function blocked(x,z,heading,things,reach=4.2,side=1.25){
  const dx=Math.sin(heading),dz=Math.cos(heading)
  for(const q of things){
    const u=q.x-x,v=q.z-z
    if(Math.abs(u)>reach+1||Math.abs(v)>reach+1)continue
    const along=u*dx+v*dz,across=Math.abs(u*dz-v*dx)
    if(along>.4&&along<reach&&across<side)return true
  }
  return false
}
// ---- A courier's round: stand at the pickup, ride to the customer, stand at the door, by the shared clock (seconds).
// steps: [{stop: s} | {ride: track, speed}]; the place after `t` seconds of it: {x, z, heading, moving, done, step}.
export function where(steps,t,out={}){
  let left=Math.max(0,t),last=null
  for(let i=0;i<steps.length;i++){
    const s=steps[i]
    if(s.ride){
      const time=s.ride.length/s.speed
      if(left<time){s.ride.at(left*s.speed,out);out.moving=true;out.done=false;out.step=i;return out}
      left-=time;last=s
    }else{
      if(left<s.stop){
        if(last)last.ride.at(last.ride.length,out);else if(steps[i+1]?.ride)steps[i+1].ride.at(0,out);else if(s.at){out.x=s.at[0];out.z=s.at[1];out.heading=s.at[2]||0}
        out.moving=false;out.done=false;out.step=i;return out
      }
      left-=s.stop
    }
  }
  if(last)last.ride.at(last.ride.length,out)
  out.moving=false;out.done=true;out.step=steps.length
  return out
}
export const lengthOf=steps=>steps.reduce((n,s)=>n+(s.ride?s.ride.length/s.speed:s.stop),0)
