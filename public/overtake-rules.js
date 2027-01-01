// B1191 (M124): overtaking and lane changes. A traffic car held up behind a slower or standing vehicle on a road with
// more than one lane its way looks at the lane beside it: room enough ahead and behind for the speeds (gapOk), and the
// lane is worth it (worth). It blinks on that side, moves over in 1.5–3 s on a smooth curve with a little yaw
// (lateral, yawOf) and later comes back to its own lane. On a two-lane road with traffic both ways it only overtakes
// a slow or standing vehicle when the opposing lane is clear for the whole pass (passNeed); never into opposing traffic
// on a road with more lanes each way, never inside a junction or within 25 m before a stop line (inZone). Some drivers
// are impatient (temper): a shorter wait, a smaller gap, a quicker move; the same for every player by the car's seed,
// and decided on the shared clock's half seconds. Pure, for overtake.js, road-art.js and the tests; nothing here is
// made per frame (the scan writes into an object made once).

import {unit,B} from './jams-rules.js'
import {lanesOf,laneOffset} from './traffic.js'
import {seen} from './cycle-ways-rules.js'
import {parkSeen} from './half-parking-rules.js'
import {driver,impatient,IMPATIENT} from './drivers-rules.js'
import {late,finish} from './build-steps.js'
import {into} from './small-lists.js'

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))

// ---- Who drives how: the driver of drivers-rules.js (B1189), the same on every page. An impatient one (temper from
// IMPATIENT, about a third) waits less, accepts a smaller gap and moves over quicker; within each group the hotter the
// temper, the more so. wait: seconds held up before it looks for a way past, head: the time gap (s) it accepts to the
// cars in the other lane, dur: seconds the move over takes, signal: seconds it blinks before moving, stay: seconds at
// least in the other lane before going back, sight: margin on the clear distance an overtake needs.
export const HOT=1-IMPATIENT
export function temper(seed){
  const hot=impatient(seed),t=driver(seed).temper,u=hot?(1-t)/(1-IMPATIENT):1-t/IMPATIENT
  return hot?{hot,temper:t,wait:.6+u*.9,head:.55+u*.25,dur:1.5+u*.5,signal:.5+u*.3,stay:2+u*3,sight:1.05}
    :{hot,temper:t,wait:2+u*2.5,head:.9+u*.5,dur:2.1+u*.9,signal:.9+u*.5,stay:5+u*6,sight:1.3}
}

// ---- When it counts as held up: a vehicle ahead within SEE m of free road, slower than SLOW of the car's own speed,
// not a queue at a light and not a stop line. An overtake on a two-way road only past one slower than PASS_SLOW.
export const SEE=12,SLOW=.75,PASS_SLOW=.6
export const slowLead=(lead,gap,v0)=>!!lead&&!!lead.ride&&!lead.queued&&lead.stop===undefined&&!lead.claim&&gap<SEE&&(lead.v||0)<SLOW*v0

// ---- Gap acceptance. front, back: the free metres (bumper to bumper) to the nearest vehicle ahead and behind in the
// lane it would go to, vf, vb their speeds, v its own. Never under MIN_GAP, plus the time gap of its temper, plus the
// room to brake comfortably (B of jams-rules.js) from a closing speed.
export const MIN_GAP=2
export const needFront=(v,vf,head)=>MIN_GAP+v*head+Math.max(0,v-vf)**2/(2*B)
export const needBack=(v,vb,head)=>MIN_GAP+vb*head+Math.max(0,vb-v)**2/(2*B)
export const gapOk=(front,vf,back,vb,v,t)=>front>=needFront(v,vf,t.head)&&back>=needBack(v,vb,t.head)
// Worth it: the other lane gives clearly more room ahead, or a faster car ahead.
export const worth=(gap,vLead,front,vf)=>front>gap+6&&(front>25||vf>vLead+1)

// ---- The move over: from one lateral offset to another on half a cosine, u the share of the time gone (0..1); its
// rate in m/s, and the yaw that gives at speed v, never more than YAW.
export const DUR=[1.5,3],YAW=.12
export const lateral=(from,to,u)=>from+(to-from)*(1-Math.cos(Math.PI*clamp(u)))/2
export const lateralRate=(from,to,u,dur)=>u<=0||u>=1?0:(to-from)*Math.PI/2*Math.sin(Math.PI*u)/dur
export const yawOf=(rate,v)=>clamp(Math.atan2(rate,Math.max(v,3)),-YAW,YAW)
// m of road a move of d m over takes, steering gently (BEND: how much the way bends, 1/m).
const BEND=.25
export const roadFor=d=>Math.PI*Math.sqrt(Math.abs(d)/2/BEND)
// The indicator: 1.5 blinks a second, as the hazard lights (accident-rules.js).
export const blink=t=>((t*1.5)%1+1)%1<.5

// ---- Where no lane is changed. zones: [{x, z, r, line}], a junction a circle of r m, a stop line (line: true) its
// lane middle. True when the stretch from (x, z) along the heading (fx, fz) for reach m meets a junction, or comes
// within BEFORE m of a stop line, or the car is inside a junction already.
export const BEFORE=25
export function inZone(zones,x,z,fx,fz,reach){
  if(!zones)return false
  const far=reach+BEFORE+30
  for(let i=0;i<zones.length;i++){
    const q=zones[i],dx=q.x-x,dz=q.z-z
    if(dx>far||dx<-far||dz>far||dz<-far)continue
    const along=dx*fx+dz*fz,right=dz*fx-dx*fz
    if(q.line){if(Math.abs(right)<4&&along>-3&&along<reach+BEFORE)return true}
    else if(Math.abs(right)<q.r&&along>-q.r&&along<reach+q.r)return true
  }
  return false
}
// The zones of a street network (traffic.js network): every node where three or more car streets meet, and the stop
// lines of the lights (jams-rules.js stopLines). near(x, z): whether a node is kept (the tile and a margin round it).
export const zonesOf=(...a)=>finish(zoning(...a))
export function* zoning(nodes,signals=[],near=()=>true){
  const out=[];let met=0
  for(const [k,edges] of nodes){
    if(typeof k!=='string')continue
    if(!(++met&31)&&late())yield
    let n=0,w=0
    for(let i=0;i<edges.length;i++)if(edges[i].width>=5){n++;w=Math.max(w,edges[i].width)}
    if(n<3)continue
    const [x,z]=edges[0].ka===k?edges[0].a:edges[0].b // B1982: the node's place, not read out of its name
    if(near(x,z))out.push({x,z,r:w/2+4,line:false})
  }
  for(const s of signals)for(const arm of s.arms)for(const q of arm.points)out.push({x:q.x,z:q.z,r:0,line:true})
  return out
}

// ---- Overtaking on a two-way road: from 8 m behind the slow vehicle (len its length, vSlow its speed) to 8 m ahead of
// it, at the passing speed vp. time: seconds in the opposing lane (one more for moving out), own: metres the car
// covers, clear: metres the opposing lane must be free, with an oncoming car at vOn.
export const BOOST=1.25,ONCOMING=8
export function passNeed(vp,vSlow,len,own=4.6,vOn=ONCOMING){
  const rel=Math.max(1,vp-vSlow),time=(16+len+own)/rel+1,run=vp*time
  return {time,own:run,clear:run+vOn*time}
}

// ---- The lanes where a car is. e: an edge of traffic.js network near it, (x, z) the car, (fx, fz) its heading. Per
// edge and direction, made once: n lanes its way with their offsets right of the centre line (offs, 0 the rightmost)
// and those of the other way (opp, in the same frame, so below zero). out gets {info, k: its lane, right: where it is}.
const sideOf=(e,fwd)=>{
  const from=fwd?e.a:e.b,to=fwd?e.b:e.a
  const leg={from,to,width:e.width,oneway:e.oneway,lanes:e.lanes||0,cycle:seen(e,from),park:parkSeen(e,from)} // B1618
  const n=lanesOf(leg),offs=[]
  for(let j=0;j<n;j++)offs.push(laneOffset(leg,j))
  return {n,offs,from,dx:(to[0]-from[0])/e.len,dz:(to[1]-from[1])/e.len,oneway:e.oneway,width:e.width}
}
export function lanesAt(e,x,z,fx,fz,out){
  const fwd=(e.b[0]-e.a[0])*fx+(e.b[1]-e.a[1])*fz>=0
  if(e.oneway&&!fwd)return null
  const c=e.lanesSeen??=[null,null],s=fwd?0:1
  let info=c[s]
  if(!info){
    info=c[s]=sideOf(e,fwd)
    if(!e.oneway){const o=sideOf(e,!fwd);info.opp=o.offs.map(v=>-v)}else info.opp=[]
  }
  const right=(x-info.from[0])*-info.dz+(z-info.from[1])*info.dx
  let k=0
  for(let j=1;j<info.n;j++)if(Math.abs(info.offs[j]-right)<Math.abs(info.offs[k]-right))k=j
  out.info=info;out.k=k;out.right=right;out.edge=e
  return out
}
// A grid of a network's car streets (cell m square) to find the edge under a car quickly.
export const CELL=24
const cellKey=(i,j)=>i*131072+j
export const laneGrid=(...a)=>finish(gridding(...a))
// at: the middle of the tile it is for: only the streets on it, for it is asked of no other place (overtake.js tileAt()).
export function* gridding(nodes,cell=CELL,at=null){
  const map=new Map(),done=new Set();let n=0
  for(const [k,edges] of nodes){
    if(typeof k!=='string')continue
    if(!(++n&7)&&late())yield
    for(let l=0;l<edges.length;l++){
      const e=edges[l]
      if(e.width<5||done.has(e))continue
      done.add(e)
      const m=e.width/2+2,i0=Math.floor((Math.min(e.a[0],e.b[0])-m)/cell),i1=Math.floor((Math.max(e.a[0],e.b[0])+m)/cell)
      const j0=Math.floor((Math.min(e.a[1],e.b[1])-m)/cell),j1=Math.floor((Math.max(e.a[1],e.b[1])+m)/cell)
      if((i1-i0+1)*(j1-j0+1)>400||at&&(i1*cell+cell<at.x-150||i0*cell>at.x+150||j1*cell+cell<at.z-150||j0*cell>at.z+150))continue
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){into(map,cellKey(i,j),e)}
    }
  }
  return {cell,map}
}
// The edge a car at (x, z) heading (fx, fz) drives along: within its half width and a metre, lying along the heading.
export function edgeAt(grid,x,z,fx,fz){
  if(!grid)return null
  const list=grid.map.get(cellKey(Math.floor(x/grid.cell),Math.floor(z/grid.cell)))
  if(!list)return null
  let best=null,bd=Infinity
  for(const e of list){
    const ux=(e.b[0]-e.a[0])/e.len,uz=(e.b[1]-e.a[1])/e.len
    if(Math.abs(ux*fx+uz*fz)<.85)continue
    const px=x-e.a[0],pz=z-e.a[1],s=px*ux+pz*uz
    if(s<-1||s>e.len+1)continue
    const d=Math.abs(px*uz-pz*ux)
    if(d<=e.width/2+1&&d<bd){bd=d;best=e}
  }
  return best
}

// ---- What is in a lane off m to the right of the car (below zero to its left), within far m: the free metres to the
// nearest vehicle or person ahead (front, its speed vf; front2 the next one) and behind (back, vb) going its way or
// standing, and to the nearest oncoming one ahead (oncoming, vo). me: {x, y, z, a, half}; obstacles as spacing.js
// trafficObstacles pools them ({x, y, z, a, v, ride, flow, half}, tx, tz where a car blinking to change lanes goes).
// A vehicle counts in the lane while any of it reaches into it, or it is about to move into it. Overlapping gives a
// gap below zero.
export const LANE=2.6,PERSON=1.4
export function scanLane(obstacles,me,off,out,far=45){
  out.front=out.front2=out.back=out.oncoming=Infinity;out.vf=out.vb=out.vo=0
  const fx=-Math.sin(me.a),fz=-Math.cos(me.a)
  for(let i=0;i<obstacles.length;i++){
    const p=obstacles[i]
    if(p.stop!==undefined||p.seat>=0&&p.seat===me.seat)continue
    const dx=p.x-me.x,dz=p.z-me.z
    if(dx>far||dx<-far||dz>far||dz<-far||Math.abs((p.y??me.y)-me.y)>1.65||dx*dx+dz*dz<.01)continue // not itself
    const along=dx*fx+dz*fz
    let right=dz*fx-dx*fz
    if(p.tx!==undefined){const r=(p.tz-me.z)*fx-(p.tx-me.x)*fz;if(Math.abs(r-off)<Math.abs(right-off))right=r}
    if(Math.abs(right-off)>(p.ride?LANE:PERSON))continue
    const reach=(p.half??(p.ride?2.4:.4))+me.half
    if(p.flow&&p.a!==undefined&&Math.cos(p.a-me.a)<-.6){
      // Coming the other way: only ahead of the car counts, at the speed it comes.
      if(along>-reach){const g=along-reach;if(g<out.oncoming){out.oncoming=g;out.vo=p.v||0}}
      continue
    }
    if(along>=0){
      const g=along-reach
      if(g<out.front){out.front2=out.front;out.front=g;out.vf=p.v||0}
      else if(g<out.front2)out.front2=g
    }else{
      const g=-along-reach
      if(g<out.back){out.back=g;out.vb=p.v||0}
    }
  }
  return out
}

// ---- One car's lane changes. mover(seed) once per car; decide() then frame() each frame (cheap unless it is held up
// and its half second on the shared clock turned: each car at its own moment within it, by seed). shift: metres right
// of the lane its route has it in; sig: the indicator (-1 left, 1 right, 0 off); kind: '' in its own lane, 'lane' in
// the lane beside, 'pass' overtaking in the opposing lane, 'back' on the way back. It blinks first; when the move is
// due it looks once more (check) and stays where it is if the lane has filled meanwhile. yaw: radians to turn the
// body by; boost: the share of its speed while it passes. A standing car hardly moves sideways (frame).
export function mover(seed){
  return {seed,t:temper(seed),phase:unit(seed*23+9),shift:0,from:0,to:0,u:0,dur:2,start:0,sig:0,kind:'',was:'',checked:false,
    slowFor:0,slot:-1,settled:0,boost:1,yaw:0,last:-1,changes:0,passes:0,backs:0,aborts:0,cancels:0,why:''}
}
const S={},H={} // the scans of a decision, made once
function begin(m,now,to,kind,signal=m.t.signal){
  m.was=m.kind;m.from=m.shift;m.to=to;m.sig=to<m.shift?-1:1;m.start=now+signal;m.u=0;m.dur=clamp(m.t.dur,DUR[0],DUR[1])
  m.kind=kind;m.checked=false
}
function cancel(m){
  m.sig=0;m.kind=m.was;m.shift=m.from;m.cancels++
  if(m.kind!=='pass')m.boost=1
  return false
}
// Where the car is in its move at time now (s, the shared clock), its speed v: sets shift and yaw. The move runs by
// the shared clock, so every player sees it at the same place; only while blocked(d) says that moving d m over would
// run into something beside it does it wait (and its move later by as much).
export function frame(m,now,v,blocked){
  const dt=m.last<0?0:clamp(now-m.last,0,.8) // B1982: one far off is asked every half second or so (traffic-turns.js)
  m.last=now
  if(!m.sig||!m.checked){m.yaw=0;return m.shift}
  // B2388: wheels need road to get over: as far as it has rolled, not as long as it has wanted to.
  const road=roadFor(m.to-m.from),go=Math.max(1.5,v)*m.dur;if(now>m.start&&go<road)m.start+=dt*(1-go/road)
  m.u=clamp((now-m.start)/m.dur)
  const next=lateral(m.from,m.to,m.u)
  if(m.u<1&&blocked&&blocked(next-m.shift)){m.start+=dt;m.yaw=0;return m.shift}
  m.shift=next;m.yaw=yawOf(lateralRate(m.from,m.to,m.u,m.dur),v)
  if(m.u<1)return m.shift
  m.shift=m.to;m.yaw=0;m.sig=0;m.settled=m.start+m.dur
  if(m.kind==='back'){m.kind='';m.shift=0;m.boost=1}
  return m.shift
}
// Whether the move has begun (past the blinking).
export const moving=m=>!!m.sig&&m.checked
// B2388: m/s at which one that stood behind something pulls out, with `gap` m before it.
export const crawl=gap=>Math.max(0,Math.min(2.2,gap))
// The car back in its own lane at once (between trips, held by the game).
export function reset(m){m.shift=m.from=m.to=m.u=0;m.sig=0;m.kind=m.was='';m.slowFor=0;m.boost=1;m.yaw=0;m.checked=false}
// c: {x, y, z, a, half, v, v0, gap, lead} the car now, its free gap and what is ahead (spacing.js clearance, ahead.p).
// w: {obstacles, zones, road()} with road() the lanes where the car is (lanesAt) or null. Returns true when it started
// to blink for a move.
// Decisions are taken at the car's half seconds of the shared clock (slot), timed from them, and whether it is held up
// is counted in those half seconds, so no player's frame rate changes a choice.
export function decide(m,now,dt,c,w){
  if(m.sig&&!m.checked&&now>=m.start)return check(m,now,c,w)
  const slot=Math.floor(now*2+m.phase)
  if(slot===m.slot)return false
  const at=(slot-m.phase)/2,held=slowLead(c.lead,c.gap,c.v0)
  const gone=slot-m.slot;m.slowFor=held?gone===1||gone===2?m.slowFor+gone*.5:.5:0
  m.slot=slot
  if(m.sig&&m.kind!=='pass')return false
  if(m.kind==='')return held&&m.slowFor>=m.t.wait?away(m,at,c,w):false
  return back(m,at,c,w)
}
// Whether moving d m to the right now would put the car (me: {x, z, a, half}, 1 m each side of its middle) into
// something beside it that it does not already touch: a vehicle 2 m wide, a person, within their lengths.
export function sideBlocked(obstacles,me,d){
  const fx=-Math.sin(me.a),fz=-Math.cos(me.a),lo=Math.min(0,d)-1.15,hi=Math.max(0,d)+1.15
  for(let i=0;i<obstacles.length;i++){
    const p=obstacles[i]
    if(p.stop!==undefined||p.seat>=0&&p.seat===me.seat)continue
    const dx=p.x-me.x,dz=p.z-me.z
    if(dx>12||dx<-12||dz>12||dz<-12||dx*dx+dz*dz<.01||Math.abs((p.y??me.y)-(me.y??0))>1.65)continue
    const along=dx*fx+dz*fz
    if(Math.abs(along)>=me.half+(p.half??(p.ride?2.4:.4))+.3)continue
    const right=dz*fx-dx*fz,w=p.ride?1:.3
    if(right+w>-1&&right-w<1)continue // already alongside it: no help in stopping
    if(right+w>lo&&right-w<hi)return true
  }
  return false
}
const why=(m,s)=>{m.why=s;return false}
// The opposing lane off m to the right clear for an overtake past lead.
export function clearPass(m,c,w,off,lead){
  const need=passNeed(c.v0*BOOST,lead?lead.v||0:0,2*(lead?.half??2.4),2*c.half),t=m.t
  scanLane(w.obstacles,c,off,S,need.clear*t.sight+20)
  return S.oncoming>=need.clear*t.sight&&S.front>=need.own&&S.back>=needBack(c.v,S.vb,t.head)
}
// Just before the move: is the lane still free?
function check(m,now,c,w){
  m.checked=true
  const off=m.to-m.shift
  if(m.kind==='pass'){if(!clearPass(m,c,w,off,c.lead))return cancel(m);m.passes++;m.boost=BOOST;return true}
  if(m.kind==='back'&&m.was==='pass')return true // back in from an overtake goes when it must
  scanLane(w.obstacles,c,off,S)
  if(!gapOk(S.front,S.vf,S.back,S.vb,c.v,m.t))return cancel(m)
  if(m.kind==='lane')m.changes++;else m.backs++
  return true
}
function away(m,now,c,w){
  const r=w.road()
  if(!r)return why(m,'road')
  const {info,k}=r,fx=-Math.sin(c.a),fz=-Math.cos(c.a),t=m.t,lead=c.lead,vl=lead.v||0
  if(info.n>=2){
    let no='worth'
    if(inZone(w.zones,c.x,c.z,fx,fz,c.v*t.dur+10))return why(m,'zone')
    // Left first (overtaking is on the left), then right where the road has lanes that way.
    for(const j of [k+1,k-1]){
      if(j<0||j>=info.n)continue
      const off=info.offs[j]-info.offs[k]
      scanLane(w.obstacles,c,off,S)
      if(!worth(c.gap,vl,S.front,S.vf))continue
      if(!gapOk(S.front,S.vf,S.back,S.vb,c.v,t)){no='gap';continue}
      begin(m,now,m.shift+off,'lane');m.why=''
      return true
    }
    return why(m,no)
  }
  // A road with one lane each way: past only a slow or standing vehicle, with the opposing lane clear for the pass.
  if(info.oneway||info.n!==1||info.opp.length!==1||vl>=PASS_SLOW*c.v0)return why(m,'road')
  const off=info.opp[0]-info.offs[k],need=passNeed(c.v0*BOOST,vl,2*(lead.half??2.4),2*c.half)
  if(inZone(w.zones,c.x,c.z,fx,fz,need.own*t.sight))return why(m,'zone')
  if(!clearPass(m,c,w,off,lead))return why(m,'sight')
  // Room to come back in ahead of the slow one.
  scanLane(w.obstacles,c,0,H,need.own+20)
  if(H.front2<H.front+2*(lead.half??2.4)+2*c.half+8)return why(m,'room')
  begin(m,now,m.shift+off,'pass');m.why=''
  return true
}
function back(m,now,c,w){
  const r=w.road(),t=m.t,fx=-Math.sin(c.a),fz=-Math.cos(c.a),home=-m.shift
  if(m.kind==='pass'){
    // Something coming in the lane it passes in: back in wherever there is room (behind the slow one, if it has not
    // got alongside yet), else on past at speed. While it only blinks, it simply stays.
    scanLane(w.obstacles,c,0,S,90)
    const threat=S.oncoming<(c.v+Math.max(S.vo,ONCOMING))*3+10
    if(!m.checked){if(threat){m.aborts++;return cancel(m)}return false}
    scanLane(w.obstacles,c,home,H,45)
    if(threat&&H.front>.5&&H.back>=MIN_GAP){
      begin(m,now,0,'back',.3);m.aborts++;m.backs++
      return true
    }
    if(m.sig)return false
    const late=now-m.settled>passNeed(c.v0*BOOST,0,10).time*2+4
    if(gapOk(H.front,H.vf,H.back,H.vb,c.v,t)||late&&H.front>.5&&H.back>.5){begin(m,now,0,'back',.5);m.backs++;return true}
    return why(m,'room')
  }
  // The road ends its extra lanes, or the route's own lane moved under it: back as soon as there is room.
  const forced=!!r&&(r.info.n<2||r.right<r.info.offs[r.info.n-1]-1.6||r.right>r.info.offs[0]+1.6)
  if(!forced&&now-m.settled<t.stay)return false
  if(!forced&&inZone(w.zones,c.x,c.z,fx,fz,c.v*t.dur+10))return why(m,'zone')
  scanLane(w.obstacles,c,home,H)
  if(!gapOk(H.front,H.vf,H.back,H.vb,c.v,t))return why(m,'gap')
  // Back only into a lane that moves: not up behind the one it went round.
  if(!forced&&H.front<25&&H.vf<c.v-.5)return why(m,'worth')
  begin(m,now,0,'back')
  return true
}

// ---- Going round something standing (spacing.js detour), to m right of the lane at right m from the centre line:
// 'free' on a one-way road or while it keeps right of the centre line, 'never' over it where the road has more lanes
// each way, else 'sight': only with the opposing lane clear (clearPass) and outside the junctions (inZone).
export function mayRound(info,right,to,half=1){
  if(!info||info.oneway||right+to-half>=0)return 'free'
  return info.n>=2?'never':'sight'
}
