// B1192 (M125): traffic jams form by themselves. How many cars are out on a road by the hour and the road's class (the
// rush hours fill the main roads into and out of the centre, the night empties every street), how a car follows the one
// ahead (a reaction delay, a kept gap, gentle acceleration: stop-and-go waves come out of that), the traffic lights at
// the busy junctions (two phases, the main road the longer green) and how a queue at a light grows while more come than
// the green lets through and melts away once the rush is over. A delivery van now and then stops in its lane for a
// while, a bottleneck the traffic behind has to go round (spacing.js detour). Pure, for jams.js, road-art.js and the tests.

import {lanesOf,laneOffset} from './traffic.js'
import {seen} from './cycle-ways-rules.js'
import {parkSeen} from './half-parking-rules.js'
import {late,finish} from './build-steps.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
// A number from 0 up to 1 for each whole number, the same for every player.
export const unit=n=>{let h=Math.imul((n|0)^0x7f4a7c15,0x9e3779b1);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return (h>>>0)/4294967296}
export function hash(s){
  let h=2166136261
  for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}

// ---- Which roads. The main roads into and out of Tallinn's centre by name; any other road as loud as 70 dB on the
// noise maps (busy-rules.js) is an arterial road; the rest are streets.
export const MAIN=new Set(['Pärnu mnt','Tartu mnt','Narva mnt','Peterburi tee','Paldiski mnt','Laagna tee'])
export function roadClass(way){
  if(!way)return 'street'
  if(way.name&&MAIN.has(way.name))return 'main'
  return way.noise>=70?'arterial':'street'
}

// ---- When. A curve over the day of city minutes: [hour, value] points, linear between them, round the clock.
const curve=points=>minutes=>{
  const h=((minutes/60)%24+24)%24
  for(let i=1;i<points.length;i++)if(h<=points[i][0]){const [a,u]=points[i-1],[b,v]=points[i];return u+(v-u)*(h-a)/(b-a)}
  return points[0][1]
}
// The ordinary traffic of every street, 1 its busy day: next to nothing in the small hours.
export const day=curve([[0,.3],[2,.18],[4,.15],[5.5,.3],[6.5,.65],[7.5,1],[12,.9],[16.5,1],[19,.85],[21,.6],[23,.4],[24,.3]])
// The rush hours, 7:30–9:30 and 16:30–18:30, with half an hour to fill and half an hour to empty each side.
export const RUSH=[[7.5,9.5],[16.5,18.5]]
export function rush(minutes){
  const h=((minutes/60)%24+24)%24
  let r=0
  for(const [a,b] of RUSH)r=Math.max(r,clamp((h-(a-.5))/.5)*clamp(((b+.5)-h)/.5))
  return r
}
// How many more cars a road of each class takes at the height of the rush, on top of its ordinary one.
export const extra={main:5,arterial:2,street:.1}
// The share of the ordinary rush on a weekend.
export const weekendRush=.3
// B1543: a main road and an arterial one carry steady traffic all day long, not only in the rush: so many more cars on
// top of their ordinary one while the day curve is up, from none at .4 (late evening and night) to all of it from .9
// (the working day). Weekends too: shopping and visits. Out of the same curve, so it cannot drift away from it.
export const steady={main:1,arterial:.6,street:0}
export const daytime=minutes=>clamp((day(minutes)-.4)/.5)
// The traffic on a road now: 1 its ordinary busy day, up to 6 on a main road in the rush (near the player), near .2 at night.
export function density(minutes,cls='street',weekend=false){
  return day(minutes)+daytime(minutes)*(steady[cls]??0)+rush(minutes)*(extra[cls]??extra.street)*(weekend?weekendRush:1)
}

// ---- Who. Every car of a stretch gets a need: k and a fraction from its seed (k = 0 the stretch's ordinary car, 1 and
// 2 the main roads' rush hour ones). It drives while its need is below the density of its road now.
export const need=(seed,k)=>k+unit(seed*13+k)
// The rush hour cars a stretch of road starts with on top of its ordinary ones.
export const rushCars=cls=>cls==='main'?5:cls==='arterial'?2:0
// B1543: a tile's rush hour cars (its extraFor) shared out along its main and arterial roads by length, so that all of
// them get some, not the first ones listed all: a stretch of `metres` takes its share of the budget (total: the metres of
// such road on the tile, each weighed by rushCars of its class, as the stretch's own), what is left over carries on to
// the next stretch (state.owed), never more than rushCars(cls) at once and never more than the budget in all.
export function allot(state,budget,metres,cls,total){
  if(!(total>0)||!(budget>0))return 0
  state.owed=(state.owed||0)+budget*metres*rushCars(cls)/total
  const n=Math.max(0,Math.min(rushCars(cls),Math.floor(state.owed+1e-9)))
  state.owed-=n
  return n
}
// At most so many rush hour cars a tile, and so many cars out of all the loaded tiles, by the quality tier (0 the best).
// B1921: every tier builds the best tier's rush cars and room, so the cars are the same for everybody; only the cap goes by
// the tier, and only past ALIKE metres.
// The rush hour cars are spent where the player is: only those whose stretch lies within NEAR m of the player come out
// (they go again past FAR), so the queues are where someone sees them and the far tiles keep their ordinary traffic.
const tier=(list,level)=>list[Math.max(0,Math.min(list.length-1,level|0))]
// B1543: a little more of both on the better tiers, where the far cars cost one draw together (far-cars.js); the
// slowest tier keeps what it had. room: the ordinary cars a tile's main and arterial roads may start past its busy count.
export const extras=[42,34,26,16,10],caps=[170,140,110,84,60],room=[14,10,7,4,0]
export const NEAR=250,FAR=300
// B1543: metres of a main or arterial road between the stretches that start cars where it is cut into short pieces.
export const STRETCH=30
// B1921: within so many metres of the player which cars are out goes by the hour alone, on every tier alike.
export const ALIKE=170
export const close=(d,on)=>d<(on?FAR:NEAR)
export const extraFor=level=>tier(extras,level),capFor=level=>tier(caps,level),roomFor=level=>tier(room,level)
// The share of their need cars may have to be out, so that no more than `most` are (as throng-rules.js gate).
export function gate(ratios,most){
  let n=0
  for(const r of ratios)if(r<1)n++
  if(n<=most)return 1
  return ratios.filter(r=>r<1).sort((a,b)=>a-b)[Math.max(0,most)]
}

// ---- How a car follows. The intelligent driver model: v0 its own speed, A a gentle acceleration, B a comfortable
// braking, T the time gap it keeps, S0 the room it keeps standing (on top of clearance()'s own margin). gap: the free
// metres ahead (spacing.js clearance), lead: the speed of whatever is there (0 for a standing one or a stop line).
export const A=1.5,B=2.5,T=1.3,S0=1.2
// A standing car starts only REACT seconds after the way ahead opened, the reaction delay of each driver (by seed).
export const react=seed=>.6+unit(seed*5+1)*.8
// Whether a car stands stuck behind something (for spacing.js patience and detour, and the horn).
export const STUCK=S0+.25
export const stuck=(gap,v)=>gap<STUCK&&v<.3
// state: {wait} of the car, kept between frames, so nothing is made each frame. Returns the new speed.
// B1189: drive is the driver's way (drivers-rules.js driver): its time gap and acceleration.
export function follow(state,v,dt,gap,lead=0,v0=7,delay=1,drive=null){
  if(dt<=0)return v
  const free=Number.isFinite(gap),t=T*(drive?.gap??1),a=A*(drive?.accel??1)
  const want=free?S0+Math.max(0,v*t+v*(v-lead)/(2*Math.sqrt(a*B))):0
  const s=Math.max(.05,gap+.05)
  let acc=a*(1-(v/v0)**4-(free?(want/s)**2:0))
  // Standing: wait for the driver to react before setting off.
  if(v<.2){
    if(acc<=0)state.wait=0
    else if((state.wait+=dt)<delay)return 0
  }else state.wait=0
  // Never harder than an emergency stop, never further than the gap in one frame (no car drives through the one ahead).
  acc=Math.max(-9,acc)
  return clamp(v+acc*dt,0,Math.min(v0,Math.sqrt(10*Math.max(0,gap)),Math.max(0,gap)/dt))
}

// ---- The lights. A junction has them where at least three roads meet, its leading road a main or an arterial one and
// a road crossing it 7 m or more wide that is busy itself (60 dB or more on the noise maps, or arterial). Two phases: the
// arms along the leading road (the axis) and the crossing arms. A cycle of CYCLE s: the axis' green, AMBER s amber, CLEAR
// s all red, the cross green, amber and all red. The offset in the cycle comes from the leading road's name, so the nodes
// of one big junction (dual carriageways) keep to one phase.
export const CYCLE=64,AMBER=3,CLEAR=2,SPLIT={main:.6,arterial:.55}
export const BUSY=60
export function signalled(arms){
  if(arms.length<3)return false
  const lead=leading(arms)
  if(lead.cls==='street')return false
  return arms.some(a=>phaseOf(a,lead)===1&&a.width>=7&&(a.cls!=='street'||a.noise>=BUSY))
}
// The arm whose road leads the junction: main before arterial, then the wider, the louder, the name.
const rank={main:2,arterial:1,street:0}
export function leading(arms){
  return arms.reduce((b,a)=>!b||rank[a.cls]>rank[b.cls]||rank[a.cls]===rank[b.cls]&&(a.width>b.width||a.width===b.width&&(a.name||'')<(b.name||''))?a:b,null)
}
// Which phase an arm belongs to: 0 along the axis (either way), 1 across it. dx, dz: unit vectors from the node out.
export const phaseOf=(arm,axis)=>Math.abs(arm.dx*axis.dx+arm.dz*axis.dz)>.6?0:1
export const offsetOf=name=>hash('foor:'+(name||''))%CYCLE
// 'green', 'amber' or 'red' for a phase at the shared time t (seconds).
export function light(t,phase,offset=0,split=.6,cycle=CYCLE){
  const u=((t+offset)%cycle+cycle)%cycle,first=split*cycle
  const s=phase?u-first:u,len=phase?cycle-first:first
  if(s<0||s>=len)return 'red'
  return s<len-AMBER-CLEAR?'green':s<len-CLEAR?'amber':'red'
}
// How far before the stop line a car still goes on: at amber one that could not stop comfortably goes on, at red only
// one whose bumper is already over the line. Metres from the car's middle (spacing.js clearance `stop`).
export const GO={amber:11,red:2.6}
// The stop line: so far back from the node, out of the box of the crossing roads, never past 40 % of a short arm.
export const stopBack=(cross,len)=>Math.min(cross/2+2.5,len*.4)
// Arms shorter than this lie inside a big junction (the links between dual carriageways): no stop line on them.
export const LINK=20

// The lights of the nodes of a street network (traffic.js network) for which own(x, z) holds: a list of
// {x, z, name, offset, split, arms: [{phase, points, pole: {x, z, a}}]}, points the stop line's lane middles ({x, z, y, stop}) on each arm a car
// can come in by. y is set by the caller (the ground there).
export const stopLines=(...a)=>finish(stopping(...a))
export function* stopping(nodes,own=()=>true){ // B1982: in steps
  let met=0
  const out=[],cars=list=>(list||[]).filter(e=>e.width>=5)
  // An arm out from node key k along edge e, on through the nodes where only the street goes on, up to 60 m: its
  // pieces, each with its edge, its end at the node side (near), its far end and where it starts along the arm.
  const reach=(e,k)=>{
    const segs=[];let run=0,edge=e,at=k
    for(;;){
      const fwd=edge.ka===at,near=fwd?edge.a:edge.b,far=fwd?edge.b:edge.a
      segs.push({edge,near,far,start:run});run+=edge.len
      const nk=fwd?edge.kb:edge.ka,there=cars(nodes.get(nk))
      if(run>=60||there.length!==2)break
      edge=there[0]===edge?there[1]:there[0];at=nk
      if(segs.some(s=>s.edge===edge))break
    }
    return {segs,run}
  }
  // The point d metres out along an arm, the piece it lies on and the heading in towards the node there.
  const along=({segs},d)=>{
    const s=segs.find(s=>d<s.start+s.edge.len)||segs.at(-1),len=s.edge.len,f=Math.min(1,(d-s.start)/len)
    return {s,x:s.near[0]+(s.far[0]-s.near[0])*f,z:s.near[1]+(s.far[1]-s.near[1])*f,hx:(s.near[0]-s.far[0])/len,hz:(s.near[1]-s.far[1])/len}
  }
  for(const [k,edges] of nodes){
    // B1734: most nodes are bends of one street, never lit: signalled() asks for three arms.
    if(!(++met&31)&&late())yield
    if(typeof k!=='string')continue
    let wide=0;for(let i=0;i<edges.length;i++)if(edges[i].width>=5)wide++
    if(wide<3)continue
    const [x,z]=edges[0].ka===k?edges[0].a:edges[0].b
    if(!own(x,z))continue
    if(late())yield
    const arms=[]
    for(const e of cars(edges)){
      const r=reach(e,k),p=along(r,Math.min(r.run,15)),d=Math.hypot(p.x-x,p.z-z)||1
      arms.push({e,r,run:r.run,dx:(p.x-x)/d,dz:(p.z-z)/d,width:e.width,cls:roadClass(e.way),name:e.way?.name,noise:e.way?.noise,in:!e.oneway||e.ka!==k})
    }
    if(!signalled(arms))continue
    const lead=leading(arms),axis={dx:lead.dx,dz:lead.dz},list=[]
    for(const arm of arms)arm.phase=phaseOf(arm,axis)
    for(const arm of arms){
      if(!arm.in||arm.run<LINK)continue
      const cross=Math.max(7,...arms.filter(a=>a.phase!==arm.phase).map(a=>a.width)),back=stopBack(cross,arm.run)
      const {s,x:sx,z:sz,hx,hz}=along(arm.r,back),e=s.edge
      const leg={from:s.far,to:s.near,width:e.width,oneway:e.oneway,lanes:e.lanes,cycle:seen(e,s.far),park:parkSeen(e,s.far)},points=[] // B1618
      // The lane middles across the arm, to the right of the heading in: (-hz, hx), as traffic.js beside().
      for(let n=lanesOf(leg),j=0;j<n;j++){
        const side=laneOffset(leg,j)
        points.push({x:sx-hz*side,z:sz+hx*side,y:0,stop:GO.red,hx,hz})
      }
      // B1192: the pole with the light for this arm stands on the kerb at the stop line, its lamps towards the cars.
      const kerb=arm.width/2+.7
      // B1190: the stop line itself, for the player's red light check (signals-rules.js crossed): its middle, the
      // heading in and the reach of its lanes to the right of the middle (lo..hi).
      const sides=points.map(q=>(q.x-sx)*-hz+(q.z-sz)*hx),line={x:sx,z:sz,hx,hz,lo:Math.min(...sides)-1.8,hi:Math.max(...sides)+1.8}
      list.push({phase:arm.phase,points,line,pole:{x:sx-hz*kerb,z:sz+hx*kerb,a:Math.atan2(-hx,-hz),width:arm.width,over:!!e.way?.bridge}})
    }
    if(!list.length)continue
    // B1190: the carriageways out from the node (where a walker is on the road), the crossing road's class, and
    // the walk heads: a pair on the kerbs of each arm's crossing, at its corner of the junction, facing across.
    const crossArms=arms.filter(a=>a.phase===1),crossCls=leading(crossArms)?.cls??'street'
    const roads=arms.map(a=>({dx:a.dx,dz:a.dz,width:a.width,phase:a.phase,len:Math.min(a.run,30)}))
    const walks=[]
    for(const arm of arms){
      if(arm.run<LINK)continue
      const cross=Math.max(7,...arms.filter(a=>a.phase!==arm.phase).map(a=>a.width)),d=Math.min(cross/2+1.2,arm.run*.4)
      for(const side of [1,-1]){
        const k=side*(arm.width/2+.9),hx=arm.dx*d-arm.dz*k,hz=arm.dz*d+arm.dx*k
        // Facing the other kerb: across the arm, towards -side.
        walks.push({phase:arm.phase,x:x+hx,z:z+hz,a:Math.atan2(arm.dz*side,-arm.dx*side),over:!!arm.e.way?.bridge})
      }
    }
    const box=Math.max(...arms.map(a=>a.width))/2+3
    out.push({x,z,name:lead.name,offset:offsetOf(lead.name),split:SPLIT[lead.cls]??SPLIT.arterial,arms:list,
      lead:lead.cls,cross:crossCls,axis:{dx:lead.dx,dz:lead.dz},roads,walks,box})
  }
  return out
}

// ---- Queues. A lane at a light lets out SAT cars a second while green; a queue (cars) grows while more come than that.
// inflow: cars a second, green: whether it is green now. Returns the queue after dt seconds.
export const SAT=.5
export function queueStep(q,inflow,green,dt,sat=SAT){
  const out=green?Math.min(sat,q/dt+inflow):0
  return Math.max(0,q+(inflow-out)*dt)
}
// What a lane's light can let through on average, in cars a second.
export const capacity=(split,cycle=CYCLE,sat=SAT)=>sat*Math.max(0,split*cycle-AMBER-CLEAR)/cycle
// The cars a second that come to one lane of a road at an hour: its density (spread over its lanes) times what an
// ordinary busy road brings a lane.
export const BASE=.06
export const inflow=(minutes,cls,weekend)=>BASE*density(minutes,cls,weekend)

// ---- Delivery vans. Every fourth van stops in its lane now and then: HALT s out of every VISIT s, at its own time.
export const VISIT=420,HALT=50
export function halted(seed,t){
  if(unit(seed*3+7)>=.25)return false
  const u=((t+unit(seed*11)*VISIT)%VISIT+VISIT)%VISIT
  return u<HALT
}

// ---- The horn. A car stuck for more than IMPATIENT s honks every few seconds (by seed) instead of every 11 s.
export const IMPATIENT=20
export const impatientGap=seed=>4+Math.abs(seed|0)%4
