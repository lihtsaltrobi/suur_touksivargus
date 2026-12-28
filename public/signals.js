// B1190 (M123): the lights and junctions react (signals-rules.js). jams.js calls lights() every frame before the
// traffic moves: each junction's plan for its cycle (the split by the hour's rush, flashing amber at night), the lamps
// and the walk heads, the stop lines at amber and red (with the odd red light runner let through), the side road's
// give way at night, the walkers who wait at the kerb, the cars turning left that wait for a gap and those turning
// right that wait for walkers, and the road a car with its siren on claims. All of it from the shared clock and the
// cars' and walkers' own routes, so every player sees the same lights; nothing is counted per page.
import {GO,CYCLE,phaseOf} from './jams-rules.js'
import {below} from './vabaduse-rules.js' // B2067
import {shows,showWalk} from './jams-art.js'
import {plan,timing,walkOf,headPhase,kerb,KERB_MOST,runs,seedOf,turnOf,leftGo,arrival,oncoming,rightYield,
  RIGHT_MOST,giveWay,runsRed,sirenClaims,sirenBoxes,flashOn,onRoad,RUN_WINDOW} from './signals-rules.js'
import {holds,atKerb,LOOK} from './crossings-rules.js'
import {holds as signHolds,GIVE as SIGN_REACH} from './signs-rules.js'

// Counts for the tests and the check: junctions with lights, of them flashing, walkers waiting at a kerb and on a
// crossing, red light runners let through, cars waiting to turn left and right, cars with a siren.
// B978: zebras where the traffic gives way (unsignalled, or lights flashing at night), and of them those holding it now.
// B977: side roads with a give way or stop sign (signs-rules.js), and of them those whose line holds now.
export const signal={lights:0,flash:0,kerb:0,crossing:0,runners:0,left:0,right:0,sirens:0,zebras:0,yielding:0,signed:0,giving:0}
const turning=new Map(),held=new Map(),ran=new Set(),look=[],seen=[]
// B1720: the cars and walkers by tile, in maps and lists kept from frame to frame and pooled car records (no garbage).
const carsBy=new Map(),walkersBy=new Map(),carPool=[],nearList=[],around=[],none=[],walking=[],shown={state:'',into:.5,left:.5}
const key=(x,z)=>Math.round(x/300)*65536+Math.round(z/300)
let before=null
// The plan of a junction's cycle now: from the shared time and the junction alone, so every page gets the same. It is asked
// some seven times a second for each junction and is another one once a cycle (B1982: signals-rules.js plan() keeps the last).
export function planOf(s,time,minutesAt,weekend){
  s.plan=plan(time,s.offset,minutesAt,s.lead,s.cross,weekend,s.plan)
  return {pl:s.plan,u:s.plan.u}
}
// What a phase of a junction shows now.
export const stateAt=(s,time,phase,minutesAt,weekend)=>{const {pl,u}=planOf(s,time,minutesAt,weekend);return timing(u,phase,pl)}
// Holds a car: it brakes firmly to a crawl (road-art.js honours car.slow, as for an accident).
function hold(car,dt){
  const v=Math.max(.01,(car.speed||0)-6*dt)
  car.slow=car.slow?Math.min(car.slow,v):v
  held.set(car,car.slow)
}
const live=car=>car.on!==false&&!car.stolen&&!car.crash&&!car.pursuit&&car.actor.parent&&car.actor.position.y>-50
// B1730: the rounds over many cars and walkers are functions of their own. lights() is too long for the browser to
// compile well as a whole, and in slow code every sum of fractions leaves an object behind.
function within(cars,x,z,r,out){
  for(let i=0;i<cars.length;i++){const c=cars[i];if(Math.abs(c.x-x)<r&&Math.abs(c.z-z)<r)out.push(c)}
}
// The walkers near a zebra w: where each is by its route now and LOOK s later. The records are kept for the next one.
// B2094: one held back by a talk (road-art.js rec.still) and one who walks beside another are where they stand, not where the
// shared clock has them, and one catching up goes on at its own pace.
const lookPool=[],EDGE=12
function crossers(walkers,w,time){
  for(let i=0;i<walkers.length;i++){
    const rec=walkers[i],q=rec.actor.position
    if(Math.abs(q.x-w.x)>20||Math.abs(q.z-w.z)>20||rec.on===false||!rec.route||below(q.x,q.z,q.y))continue
    const still=rec.still!=null
    if(still&&rec.pace<.05&&rec.pace>-.05&&!rec.onRoad(q.x,q.z))continue // it talks on the pavement at the zebra's end: nobody waits for that
    const a=still||rec.mate?q:rec.route(time),b=rec.route(still?rec.still+rec.pace*LOOK:time+LOOK),o=lookPool[look.length]??={x:.5,z:.5,nx:.5,nz:.5}
    o.x=a.x;o.z=a.z;o.nx=b.x;o.nz=b.z;look.push(o)
  }
}
// B2094: of the zebra's own tile and, by its edge, of the ones beside it: a zebra reaches over the edge.
function lookOver(w,time){
  look.length=0
  for(let i=Math.round((w.x-EDGE)/300);i<=Math.round((w.x+EDGE)/300);i++)for(let j=Math.round((w.z-EDGE)/300);j<=Math.round((w.z+EDGE)/300);j++){
    const list=walkersBy.get(i*65536+j)
    if(list)crossers(list,w,time)
  }
  return look
}
function release(walkers){
  for(let i=0;i<walkers.length;i++){
    const rec=walkers[i]
    if(!rec.kerb||!rec.kerbAt)continue
    const q=rec.actor.position,s=rec.kerbAt
    if(Math.abs(q.x-s.x)>s.box+15||Math.abs(q.z-s.z)>s.box+15){rec.kerb=false;rec.kerbSince=null;rec.kerbAt=null}
  }
}
// Each of a tile's cars and walkers to the tile it is in now; a chase car's claim of the road goes to the obstacles.
let pooled=0,round=0
const into=(map,x,z,o)=>{const k=key(x,z);let l=map.get(k);if(!l)map.set(k,l=[]);l.push(o)}
function sortOut(t,obstacles,boxes){
  let sirens=0
  for(let i=0;i<t.cars.length;i++){
    const car=t.cars[i];car.round=round
    if(car.pursuit&&car.actor.parent){
      if(car.homing)continue // B1790: driving home from a chase, no siren
      // A chase car with its siren: the road ahead of it is claimed, it runs red itself.
      const q=car.actor.position,pieces=sirenClaims(q.x,q.y,q.z,car.actor.rotation.y)
      obstacles.push(...pieces);boxes?.push(...sirenBoxes(pieces));sirens++
    }else if(live(car)){
      const q=car.actor.position,r=carPool[pooled++]??={car:null,x:.5,z:.5,yaw:.5,speed:.5}
      r.car=car;r.x=q.x;r.z=q.z;r.yaw=car.actor.rotation.y;r.speed=car.speed||0
      into(carsBy,q.x,q.z,r)
    }
  }
  for(let i=0;i<t.walkers.length;i++){const rec=t.walkers[i],q=rec.actor.position;if(q.y>-50)into(walkersBy,q.x,q.z,rec)}
  return sirens
}
// about: lists of the cars and walkers on the map (B1982: city.js has them from the last frame), or else the tiles' own.
export function lights(tiles,time,obstacles,boxes,minutesAt,weekend,about=tiles.values()){
  const dt=before==null?0:Math.max(0,Math.min(.2,time-before));before=time
  for(const [car,v] of held)if(car.slow===v)car.slow=0
  held.clear()
  let lights=0,flash=0,waiting=0,crossing=0,left=0,right=0,sirens=0
  // The cars and walkers by the tile they are in now (not the tile whose street started them: a route of 120 m and
  // more crosses into the next tiles), so each junction sees all of them near it.
  const cars=carsBy,walkers=walkersBy
  for(const l of cars.values())l.length=0
  for(const l of walkers.values())l.length=0
  if(cars.size>64)cars.clear()
  if(walkers.size>64)walkers.clear()
  pooled=0;round++
  for(const t of about)sirens+=sortOut(t,obstacles,boxes)
  // A car keeps its whole tile in memory (its tick), so nothing here may outlive the tile: the records left over from
  // a busier frame let go of their cars, and a car that no tile has any more is not turning.
  for(let i=pooled;i<carPool.length&&carPool[i].car;i++)carPool[i].car=null
  for(const [car,st] of turning)if(car.round!==round||!car.actor.parent||Math.hypot(car.actor.position.x-st.s.x,car.actor.position.z-st.s.z)>st.s.box+5)turning.delete(car)
  for(const t of tiles.values()){
    if(!t.signals?.length)continue
    const tileCars=cars.get(key(t.x,t.z))||none,tileWalkers=walkers.get(key(t.x,t.z))||none
    for(const s of t.signals){
      lights++
      const pl=s.plan=plan(time,s.offset,minutesAt,s.lead,s.cross,weekend,s.plan),u=pl.u,night=pl.mode==='flash' // planOf()
      if(night)flash++
      const near=nearList;near.length=0
      within(tileCars,s.x,s.z,60,near)
      // The cars' lights and stop lines.
      const yieldSide=night&&giveWay(s,near)
      for(const arm of s.arms){
        const tm=timing(u,arm.phase,pl,CYCLE,shown)
        shows(arm,night?(flashOn(time)?'flash':'dark'):tm.state)
        if(night){
          if(arm.phase===1&&yieldSide)for(const q of arm.points){q.stop=GO.red;obstacles.push(q)}
          continue
        }
        if(tm.state==='green')continue
        const go=GO[tm.state]
        for(const q of arm.points)q.stop=go
        // A runner (by its seed and the cycle) that reaches the line in the first moments of the red goes on: its
        // lane's line lets it by, not the car behind it.
        if(arm.line&&(tm.state==='amber'||tm.into<RUN_WINDOW)){
          const {x,z,hx,hz,lo,hi}=arm.line
          for(const c of near){
            const dist=(x-c.x)*hx+(z-c.z)*hz,side=(c.x-x)*-hz+(c.z-z)*hx
            if(dist<=0||dist>35||side<lo-1||side>hi+1||-Math.sin(c.yaw)*hx-Math.cos(c.yaw)*hz<.8)continue
            if(!runs(runsRed(seedOf(c.car.id)),tm,dist,c.speed))continue
            let best=null,bd=Infinity
            for(const q of arm.points){const d=Math.abs((q.x-x)*-hz+(q.z-z)*hx-side);if(d<bd){bd=d;best=q}}
            if(best){best.stop=Math.max(best.stop,dist+1.5);ran.add(c.car.id+'@'+pl.k)}
          }
        }
        for(const q of arm.points)obstacles.push(q)
      }
      // The walk heads, and the walkers at the kerb and on the crossings.
      for(const h of s.walks||[])showWalk(h,walkOf(u,headPhase(h.phase),pl))
      const onIt=walking;onIt.length=0
      for(const rec of tileWalkers){
        const q=rec.actor.position
        if(Math.abs(q.x-s.x)>s.box+15||Math.abs(q.z-s.z)>s.box+15)continue
        if(rec.on===false||rec.talking||rec.still!=null||!rec.route){rec.kerb=false;continue}
        if(onRoad(s,q.x,q.z)){onIt.push(q);crossing++;rec.kerb=false;rec.kerbSince=null;continue}
        const next=rec.route(time+.8)
        const wait=kerb(s,q.x,q.z,next.x,next.z,u,pl)&&(!s.mid||atKerb(s,q.x,q.z)) // B978: at lights out on a street, only on its kerb
        if(wait){
          rec.kerbSince??=time
          rec.kerb=time-rec.kerbSince<KERB_MOST
          if(rec.kerb)waiting++
        }else{rec.kerb=false;rec.kerbSince=null}
        rec.kerbAt=s
      }
      // Cars turning in the junction box: left for a gap in the oncoming traffic, right for the walkers.
      for(const c of near){
        if(Math.hypot(c.x-s.x,c.z-s.z)>s.box)continue
        let st=turning.get(c.car)
        if(!st||st.s!==s)turning.set(c.car,st={s,yaw0:c.yaw,since:time})
        const turn=turnOf(st.yaw0,c.yaw)
        if(turn==='straight')continue
        const from=phaseOf({dx:Math.sin(st.yaw0),dz:Math.cos(st.yaw0)},s.axis),tm=timing(u,from,pl,CYCLE,shown)
        if(turn==='left'){
          const gaps=[]
          for(const o of near)if(o!==c&&oncoming(st.yaw0,o.yaw)&&Math.hypot(o.x-s.x,o.z-s.z)<50){
            const g=arrival(o.x,o.z,o.yaw,o.speed,s.x,s.z);if(g<Infinity)gaps.push(g)
          }
          if(!leftGo(gaps,tm.state,time-st.since)){hold(c.car,dt);left++}
        }else if(onIt.length&&time-st.since<RIGHT_MOST&&rightYield(c.x,c.z,c.yaw,onIt)){hold(c.car,dt);right++}
      }
    }
  }
  // B978: the traffic gives way at the zebras (crossings-rules.js holds): while a walker is on one, or will be within
  // LOOK s, by where its route has it on the shared clock, the stop points before it on both sides stand. Lights out
  // on a street rule their crossing, but at night, when they flash, it is a zebra.
  let zebras=0,yielding=0
  for(const t of tiles.values()){
    if(!t.yields?.length)continue
    for(const y of t.yields){
      if(y.lit&&y.lit.plan?.mode!=='flash'){y.holding=false;continue}
      zebras++
      const {w}=y
      y.holding=holds(w,lookOver(w,time))
      if(y.holding){yielding++;for(const q of y.points)obstacles.push(q)}
    }
  }
  // B977: the side roads with a give way or stop sign wait while the main road's traffic comes, and at a stop sign the
  // first car stands at the line first (signs-rules.js holds): from the cars' places and speeds and the shared time.
  let signed=0,giving=0
  for(const t of tiles.values()){
    if(!t.signRules?.length)continue
    const i=Math.round(t.x/300),j=Math.round(t.z/300);around.length=0
    for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)for(const c of cars.get(u*65536+v)||none)around.push(c)
    for(const r of t.signRules){
      signed++
      seen.length=0
      within(around,r.x,r.z,SIGN_REACH,seen)
      r.holding=signHolds(r,seen,time)
      if(r.holding){giving++;for(const q of r.points)obstacles.push(q)}
    }
  }
  // Walkers that left a junction's reach stop waiting.
  for(const t of tiles.values())release(t.walkers)
  if(ran.size>500)ran.clear()
  Object.assign(signal,{lights,flash,kerb:waiting,crossing,runners:ran.size,left,right,sirens,zebras,yielding,signed,giving})
}
