// B1192 (M125): traffic jams form by themselves (jams-rules.js). Every frame the red and amber lights of the loaded
// tiles put their stop lines among the traffic's obstacles (spacing.js clearance stops a car before one); twice a second
// the cars that have a need (road-art.js) are weighed against the density of their road for the city clock and weekday,
// within the quality tier's cap. A car comes back only where its route has it out of sight (car.entering) and goes away
// only out of sight, so nobody pops up or vanishes in front of anyone. city.js calls jams() every frame before the
// traffic moves; `jam` counts for the tests.
import {density,gate,capFor,close,ALIKE} from './jams-rules.js'
import {lights,signal,stateAt} from './signals.js'
import {walkOf,cycleOf,onRoad} from './signals-rules.js'
import {cityMinutes} from './clock.js'
import {weekday} from './piro-rules.js'
import {weekendDay} from './throng-rules.js'
import {housed,slow} from './car-mix-rules.js'
import {mappedNear} from './speeding-rules.js'
import {works} from './bin-lorries-rules.js'
import {G,net,town,onFrame,testApi,seldom} from './game.js'

// out: cars out; loaded: all the tiles' cars that have a need; lights: loaded junctions with lights; stops: stop line
// points standing at red or amber in the last frame; scale: the cap's share (1 while under it).
export const jam={out:0,loaded:0,lights:0,stops:0,cap:0,scale:1}
let next=0,force=false,pin=null,litAt=-1
// B1837: the stop lines the lights put up, kept for the frames between two looks at the junctions (LIT seconds).
const LIT=.15,lines=[],claims=[]
// B1190: the city minutes at a shared time t (s): the shared clock's, or the pinned ones while the test pins them.
export const minutesAt=t=>pin??cityMinutes(t*1000,net?.epoch)
const ratios=[]
// B1884: a moped car on a fast road, asked once a car.
const atHome=(t,car)=>slow(car.type)&&(car.housed??=housed(car.type,car.cls,mappedNear(t.ways,car.home.x,car.home.z)))
// tiles: the Map of loaded tiles (its values are walked more than once).
export function jams(tiles,time,px,pz,obstacles,watched,boxes,about){
  // B1190: the lights react (signals.js): each junction's cycle takes its split from the hour, flashes at night, has
  // walk heads, runners, turning cars that wait and the siren's claim. The stop lines at amber and red go among the
  // obstacles there.
  const weekend=weekendDay(net?.now?weekday(net.now(),net.epoch):3),from=obstacles.length
  if(time<litAt&&time>litAt-LIT-.01){
    for(const q of lines)obstacles.push(q)
    if(boxes)for(const b of claims)boxes.push(b)
  }else{
    const taken=boxes?.length||0
    lights(tiles,time,obstacles,boxes,minutesAt,weekend,about);litAt=time+LIT
    let stops=0
    lines.length=claims.length=0
    if(boxes)for(let i=taken;i<boxes.length;i++)claims.push(boxes[i])
    for(let i=from;i<obstacles.length;i++){lines.push(obstacles[i]);if(obstacles[i].stop!==undefined)stops++}
    jam.lights=signal.lights;jam.stops=stops
  }
  if(time<next&&time>next-2)return
  next=time+.5
  const minutes=G.minutes??720
  ratios.length=0
  for(const t of tiles.values())for(const car of t.cars){
    if(car.need==null)continue
    const d=density(minutes,car.cls,weekend)
    // A rush hour car (need 1 and more) only near the player (jams-rules.js close).
    const near=car.need<1||!car.home||close(Math.hypot(car.home.x-px,car.home.z-pz),car.on)
    car.ratio=car.type==='BinLorry'?near&&works(minutes)?.01:Infinity:d>0&&near&&!atHome(t,car)?car.need/d:Infinity // B2112: the bins are collected in the morning, busy or not
    ratios.push(car.ratio)
  }
  const most=capFor(G.quality),scale=gate(ratios,most)
  let out=0
  for(const t of tiles.values())for(const car of t.cars){
    if(car.need==null){out++;continue}
    // B1921: the tier's cap only thins out the cars further off; those close by are the same for everybody.
    const q=car.on===false?car.home:car.actor.position,want=car.ratio<(scale<1&&q&&Math.hypot(q.x-px,q.z-pz)<ALIKE?1:scale)
    if(car.on===undefined)car.on=want
    // Held by the game (stolen, chased, in an accident): left as it is.
    else if(want!==car.on&&!car.stolen&&!car.pursuit&&!car.crash&&!car.led){ // B1921: led: another page decides
      // Coming out: at once, but it shows only where its route is out of sight (road-art.js). Going: out of sight.
      if(want||force||!watched(car.actor.position))car.on=want
    }
    if(car.on)out++
  }
  force=false
  Object.assign(jam,{out,loaded:ratios.length,cap:most,scale})
}
// The test hook pins the city clock (as dev/debug.js does), and may weigh the cars again at once, also in sight.
onFrame(312,()=>{if(pin==null)return seldom;G.minutes=pin})
// Cars on near a point and how they move: count, standing, waiting in a queue, mean speed (m/s); per light within r,
// the cars queued within 70 m of it.
function stats(x,z,r=120){
  let cars=0,standing=0,queued=0,speed=0,lights=0,most=0
  const near=[]
  for(const t of town.tiles.values())for(const car of t.cars){
    const q=car.actor.position
    if(car.on===false||car.stolen||Math.hypot(q.x-x,q.z-z)>r)continue
    cars++;speed+=car.speed||0
    if((car.speed||0)<.5)standing++
    if(car.queued){queued++;near.push(q)}
  }
  for(const t of town.tiles.values())for(const s of t.signals||[])if(Math.hypot(s.x-x,s.z-z)<r){
    lights++
    let n=0
    for(const q of near)if(Math.hypot(q.x-s.x,q.z-s.z)<70)n++
    most=Math.max(most,n)
  }
  return {cars,standing,queued,meanSpeed:cars?speed/cars:0,lights,queueAtLight:most,minutes:G.minutes,...jam}
}
// The nearest loaded junction with lights to a point, of a road whose name matches `name` when given, for the check.
function nearestLight(x,z,name){
  let best=null,d=Infinity
  for(const t of town.tiles.values())for(const s of t.signals||[]){
    if(name&&!new RegExp(name).test(s.name||''))continue
    const e=Math.hypot(s.x-x,s.z-z);if(e<d){d=e;const arm=s.arms.filter(a=>a.phase===0).sort((a,b)=>b.points.length-a.points.length)[0]||s.arms[0];best={x:s.x,z:s.z,name:s.name,lead:s.lead,cross:s.cross,arms:s.arms.length,d:e,pole:arm.pole,phase:arm.phase,offset:s.offset,split:s.split}}
  }
  return best
}
// Per arm of the lights within r of a point: its pole and the cars queued within 50 m before its stop line.
function queues(x,z,r=120){
  const out=[],queued=[]
  for(const t of town.tiles.values())for(const car of t.cars)if(car.queued&&car.on!==false)queued.push(car.actor.position)
  for(const t of town.tiles.values())for(const s of t.signals||[])if(Math.hypot(s.x-x,s.z-z)<r)for(const arm of s.arms){
    const q=arm.points[0],fx=Math.sin(arm.pole.a),fz=Math.cos(arm.pole.a)
    let n=0
    for(const c of queued){const ax=c.x-q.x,az=c.z-q.z,along=ax*fx+az*fz;if(along>0&&along<50&&Math.abs(ax*fz-az*fx)<8)n++}
    out.push({x:s.x,z:s.z,pole:arm.pole,phase:arm.phase,offset:s.offset,split:s.split,queued:n,light:arm.shown})
  }
  return out.sort((a,b)=>b.queued-a.queued)
}
testApi({jams:{jam,queues,lightNow:l=>stateAt(l,net.now()/1000,l.phase,minutesAt,weekendDay(weekday(net.now(),net.epoch))).state,pin(minutes,now=true){pin=minutes;if(minutes!=null)G.minutes=minutes;next=0;force=!!now},stats,nearestLight}})
// B1190: the nearest loaded junction with lights to a point, as the check sees it: its plan for the cycle (mode, split,
// the minutes it was chosen at), each phase's light and walk, its walk heads shown, and the walkers within 40 m of it
// waiting at a kerb or on its crossings; with the counts of signals.js.
function junction(x,z){
  let best=null,d=Infinity
  for(const t of town.tiles.values())for(const s of t.signals||[]){const e=Math.hypot(s.x-x,s.z-z);if(e<d){d=e;best={s,t}}}
  if(!best)return null
  const {s}=best,time=net.now()/1000,weekend=weekendDay(weekday(net.now(),net.epoch))
  const phases=[0,1].map(ph=>{const tm=stateAt(s,time,ph,minutesAt,weekend);return {state:tm.state,into:tm.into,left:tm.left,walk:walkOf(cycleOf(time,s.offset).u,ph,s.plan)}})
  let waiting=0,crossing=0
  for(const u of town.tiles.values())for(const rec of u.walkers){const q=rec.actor.position;if(Math.hypot(q.x-s.x,q.z-s.z)>40||rec.on===false)continue;if(rec.kerb)waiting++;else if(onRoad(s,q.x,q.z))crossing++}
  return {x:s.x,z:s.z,d,name:s.name,lead:s.lead,cross:s.cross,offset:s.offset,mode:s.plan.mode,split:s.plan.split,k:s.plan.k,minutes:s.plan.minutes,
    phases,heads:(s.walks||[]).map(h=>h.shown),lamps:s.arms.map(a=>a.shown),walks:(s.walks||[]).length,waiting,crossing,
    lines:s.arms.map(a=>({phase:a.phase,line:a.line}))}
}
testApi({signals:{signal,junction}})
