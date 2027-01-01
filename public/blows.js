// B1398: fists, bullets and blasts against the things of the street and the vehicles. How much each one stands and
// what works on it is the table in thing-rules.js. A thing that is used up breaks for everyone (things.js). Damage to
// a vehicle is kept by whoever looks after it: a parked one in the shared state of the room, a driven one by its
// driver, a car of the traffic by the player who hits it, until it is a wreck and stands in the street for all.
import {things,hulls,takes,felt,worn,wearAfter,health,hurt,crossing,nearest,spec} from './thing-rules.js'
import {fell} from './things.js'
import {moves,reach} from './fists.js'
import {weapons} from './weapons.js'
import {wheelSpots} from './tyres.js'
import {hitAt,struck,gone,merge} from './glass-rules.js'
import {shards} from './glass-shards.js'
import {breakage} from './vehicles-art.js'
import {dropPatrol} from './police-play.js'
import {together} from './seats.js'
import {cabPaint} from './bolt-rules.js'
import {deckOf} from './ferry-rules.js'
import {toast} from './hud.js'
import * as sound from './sound.js'
import {WRECKED,state} from './hud-rules.js'
import {G,w,p,net,town,wreck,cab,distance,floor,onFrame,onEvent,testApi,seldom} from './game.js'

// What a shooter has done to a parked vehicle and not told the others yet: a burst of fire is one message.
const pending=new Map(),parts=new Map(),told=new Map() // B1149: id -> {glass, lamps} not told yet, and last told
let checked=0
const near=function*(far){
  for(const t of town.tiles.values())for(const q of t.things||[])if(!q.was&&q.solids.length&&distance(q)<far)yield {kind:q.kind,q,base:q.y,boxes:q.solids,at:q}
}
function* rides(far){
  const entry=(type,x,y,z,a,who)=>{
    const {size:[w,d],high}=hulls[type],box={x,z,w,d,h:y+high,c:Math.cos(a),s:Math.sin(a)}
    return {kind:type,base:y+.15,boxes:[box],at:{x,y,z},a,...who}
  }
  for(const v of G.rides)if(hulls[v.type]&&distance(v)<far)yield entry(v.type,v.x,floor(v.x,v.z),v.z,v.a,{ride:v})
  for(const q of w.others)if(hulls[q.ride]&&!q.chill&&distance(q)<far&&!together(q,p,net.id))yield entry(q.ride,q.x,q.y,q.z,q.a,{player:q})
  for(const t of town.tiles.values())for(const car of t.cars){
    const {position:q,rotation}=car.actor
    if(hulls[car.type]&&!car.stolen&&distance(q)<far)yield entry(car.type,q.x,q.y,q.z,rotation.y,{car})
  }
}
const shown=(kind,left)=>toast(spec(kind).name+' · '+(left>0?state(left):things[kind]?'katki':'romu'))
function bang({x,y,z}){const at={x,y,z};wreck.burst(at,p,G.elapsed);net.emit({wreck:at})}

// The player's own vehicle takes it. Returns the new wear.
export function batter(more){
  if(!hulls[p.ride]||cab.riding||!(more>0))return
  const was=p.wear||0
  p.wear=wearAfter(was,more)
  if(p.wear===was)return
  if(p.wear===3&&was<3){p.speed=0;bang(p);toast(WRECKED)}
  net.update()
}
// B2387: a car on a ferry's deck stays on it as a wreck too.
const aboard=(car,o)=>{const deck=car.aboard&&deckOf(o.at.x,o.at.z,o.a,net.now()/1000);return deck?{deck}:{}}
// Others' vehicles. A wreck out of the traffic becomes a parked one that anybody can repair.
function wear(o,more){
  if(!(more>0))return
  if(o.ride){
    const id=o.ride.id,was=(o.ride.wear||0)+(pending.get(id)||0)
    if(was>=3)return
    pending.set(id,(pending.get(id)||0)+more);flushing()
    const now=wearAfter(was,more)
    if(now===3){flush(id);bang(o.at)}
    return now
  }
  const {car}=o
  if((car.wear||0)>=3)return
  car.wear=wearAfter(car.wear,more)
  if(car.wear<3)return car.wear
  const id='traffic:'+car.id
  net.change({['ride:'+id]:{type:car.type,id,x:o.at.x,z:o.at.z,a:o.a,wear:3,tyres:car.tyres||0,...car.glass&&{glass:car.glass},...car.lamps&&{lamps:car.lamps},color:car.taxi?cabPaint(car.color):car.color,...car.taxi&&{taxi:true},...car.police&&{police:true},...car.mupo&&{mupo:true},...aboard(car,o)}},()=>{
    dropPatrol(car);town.steal(car.id);net.emit({stolen:car.id});bang(o.at)
  },()=>{car.wear=2.9})
  return 3
}
// B1149: one change of a ride in flight at a time, so two quick ones do not turn each other down; one the server turned
// down (the room moved on meanwhile) goes again with the next flush, a few times.
const tries=new Map(),flying=new Set()
function flush(id){
  if(flying.has(id))return
  const more=pending.get(id),v=G.rides.find(v=>v.id===id),broke=parts.get(id)
  pending.delete(id);parts.delete(id);if(broke)told.set(id,{...broke,at:G.elapsed})
  if(!v)return
  flying.add(id)
  net.change({['ride:'+id]:{...v,...more&&{wear:wearAfter(v.wear,more)},...broke}},()=>{flying.delete(id);tries.delete(id)},()=>{
    flying.delete(id)
    const n=(tries.get(id)||0)+1
    if(n>5)return tries.delete(id)
    tries.set(id,n)
    if(more)pending.set(id,(pending.get(id)||0)+more)
    if(broke)parts.set(id,merge(broke,parts.get(id)))
  })
}
const flushing=onFrame(207,()=>{
  if(!pending.size&&!parts.size)return seldom
  if(G.elapsed-checked<.4)return
  checked=G.elapsed
  for(const id of new Set([...pending.keys(),...parts.keys()]))flush(id)
})
// B1149: what a bullet meets where it enters a car's body (glass-rules.js hitAt): a code, or -1 for paint.
export function partHit(o,ray,t){
  const spot=wheelSpots[o.kind]
  if(!spot||!hulls[o.kind]||!(t>=0))return -1
  const [x,y,z,X,Y,Z]=ray,px=x+(X-x)*t-o.at.x,pz=z+(Z-z)*t-o.at.z,c=Math.cos(o.a),s=Math.sin(o.a)
  const [w,l]=hulls[o.kind].size
  return hitAt(w,l,spot[4],px*c-pz*s,y+(Y-y)*t-o.at.y,px*s+pz*c)
}
// The glass and lamps of a car the shooter looks after: a parked ride (told with the next flush) or a traffic car.
function breakParts(o,codes){
  // A parked ride's state may not be back from the server yet after the last flush: what was told just now counts too.
  const v=o.ride||o.car,id=o.ride?.id,sent=told.get(id),was=merge(v,o.ride?parts.get(id)||(G.elapsed-sent?.at<2?sent:undefined):undefined)
  const now=codes.reduce(struck,was)
  if(now.glass===was.glass&&now.lamps===was.lamps)return
  // A parked ride's shards fly on every client when its new state comes (rides.js), this one's too.
  if(o.ride){flushing();return parts.set(id,now)}
  for(const i of gone(was.glass,now.glass))shards({type:o.kind,...o.at,a:o.a},i)
  Object.assign(o.car,now);breakage(o.car.actor,now.glass,now.lamps)
}

// Bullets: rays as they were drawn, damage of one of them as in weapons.js. Each stops in the first thing it meets.
export function shot(rays,weapon){
  const far=weapons[weapon].range+5,all=[...near(far),...rides(far)],hits=new Map()
  for(const ray of rays){
    let best=null,at=Infinity
    for(const o of all)for(const b of o.boxes){const t=crossing(b,o.base,ray);if(t<at){at=t;best=o}}
    if(!best)continue
    const was=hits.get(best),code=partHit(best,ray,at)
    hits.set(best,{n:(was?.n||0)+1,angle:Math.atan2(ray[0]-ray[3],ray[2]-ray[5]),codes:code>=0?[...was?.codes||[],code]:was?.codes||[]})
  }
  for(const [o,{n,angle,codes}] of hits){
    const damage=weapons[weapon].damage*n
    if(o.player){net.emit({dent:{to:o.player.id,w:weapon,n,...codes.length&&{parts:codes.slice(0,8)}}});continue}
    if(codes.length&&!o.q)breakParts(o,codes)
    if(o.q)use(o,'bullet',damage,angle,2.5)
    else{const now=wear(o,worn(o.kind,'bullet',damage));if(now!==undefined)shown(o.kind,health({wear:now},o.kind))}
  }
}
function use(o,by,damage,angle,speed,quiet){
  const blow=felt(o.kind,by,damage)
  if(!blow)return
  if(hurt(o.q,blow)<=0)fell(o.q,angle,speed)
  if(!quiet)shown(o.kind,o.q.was?0:Math.max(1,health(o.q)))
}
// A punch or kick that met nobody lands on what stands there. True when there was something.
export function bash(move){
  let best=null,at=Infinity
  for(const o of [...near(6),...rides(6)])for(const b of o.boxes){
    if(b.h<p.y+.3||o.base>p.y+1.6)continue
    const q=nearest(b,p.x,p.z),d=Math.hypot(q.x-p.x,q.z-p.z)
    if(d<at&&reach(p,{...q,y:p.y},move)){best=o;at=d}
  }
  if(!best)return false
  const {made,name}=spec(best.kind)
  if(made==='wood')sound.thud(moves[move].strength+2)
  else sound.clang(12)
  if(!takes[made].fist)toast(name+' · rusikas ei mõju')
  else use(best,'fist',moves[move].damage,p.a,1.5+moves[move].strength*.5)
  return true
}
// A blast at x,y,z; damage(d) is what it does to a person d metres away. Everyone's own vehicle is its driver's
// matter, the rest is worked out by whoever caused the blast.
export function blown(at,damage,own,open=()=>true){
  const gap=b=>{const q=nearest(b,at.x,at.z);return Math.hypot(q.x-at.x,Math.max(0,at.y-b.h),q.z-at.z)}
  const power=o=>Math.max(...o.boxes.map(b=>damage(gap(b))))
  if(hulls[p.ride]&&!p.chill){
    const {size:[w,d],high}=hulls[p.ride],n=damage(gap({x:p.x,z:p.z,w,d,h:p.y+high,c:Math.cos(p.a),s:Math.sin(p.a)}))
    if(n&&open({x:p.x,y:p.y,z:p.z}))batter(worn(p.ride,'blast',n))
  }
  if(!own)return
  const close=o=>Math.hypot(o.at.x-at.x,o.at.z-at.z)<14
  for(const o of near(Infinity)){
    const n=close(o)&&power(o)
    if(!n||!open(o.at))continue
    const kilojoules=felt(o.kind,'blast',n)
    use(o,'blast',n,Math.atan2(at.x-o.at.x,at.z-o.at.z),Math.max(3,Math.min(13,Math.sqrt(300*kilojoules/things[o.kind].kg))),true)
  }
  for(const o of rides(Infinity)){
    const n=!o.player&&close(o)&&power(o)
    if(n&&open(o.at))wear(o,worn(o.kind,'blast',n))
  }
}
onEvent(124,e=>{
  const d=e.dent
  if(w.game||p.chill||d?.to!==net.id||!weapons[d.w])return
  if(!(Number.isInteger(d.n)&&d.n>0&&d.n<=(weapons[d.w].pellets||1)))return
  batter(worn(p.ride,'bullet',weapons[d.w].damage*d.n))
  // B1149: the glass and lamps the shooter saw the bullets meet.
  if(wheelSpots[p.ride]&&!cab.riding&&Array.isArray(d.parts)&&d.parts.length<=d.n&&d.parts.every(c=>Number.isInteger(c)&&c>=0&&c<8)){
    const was=p.glass||0;Object.assign(p,d.parts.reduce(struck,{glass:was,lamps:p.lamps||0}))
    for(const i of gone(was,p.glass))shards({type:p.ride,x:p.x,y:p.y,z:p.z,a:p.a},i)
    net.update()
  }
})
testApi({blows:{shot,bash,blown,batter,pending,parts,partHit,near:far=>[...near(far)],rides:far=>[...rides(far)]}})
