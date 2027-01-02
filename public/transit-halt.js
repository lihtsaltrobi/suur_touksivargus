// B2238: this page looks whether somebody is on the road before a bus, trolleybus, tram or coach near its player, and says so; the
// server tells everybody how it is held (server/msg/late.mjs), and transit-late.js where it is from then on. Asked by city.js with
// what the traffic sees already, each vehicle about five times a second. Nothing is sent while nobody is in the way.
import {G,p,w,net,town,onSetup,testApi} from './game.js'
import {nearbyPeople} from './spacing.js'
import {laneSide,parseId,start} from './transit.js'
import {lates,lateOf,next,put,tidy,holding,softly,ownTime,speedShare,KEEP,BRAKE,RAILS} from './transit-late.js'
import {lay,ahead,onFoot,closing,urgent,looks,need,vehicleAhead,share,onward,WIDE,BROAD,ASLANT,BODY,SPACE,FAR} from './transit-halt-rules.js'
import {claim} from './shared-cars-rules.js'
import {seatOf} from './seats.js'
import * as sound from './sound.js'

const NEAR=220,EVERY=4,CLEAR=.8 // m from the player; pictures between two looks; s the way is free before it goes on
export const held={stops:0,behind:0,sent:0,got:0,refused:0,bells:0}
const near=[],early=[],mine=new Map() // early: told before the lines were here; mine: the vehicles this page holds: {seen: when somebody was in the way last, said, rung}
let beat=0,asked=false,swept=0
const say=(v,now,on,hard,to=0,car=0)=>{
  const t=Math.round(now*1000),e=lateOf(v.r,v.dep),rec=next(v.r,v.dep,e||null,{t,on,until:on?t+KEEP*1000:t,hard,to,car})
  if(on&&!rec&&!holding(v.r,v.dep,now))return false
  if(rec)put(v.r,v.dep,rec,now)
  if(net.online){held.sent++;net.send({late:{id:v.id,t,on:on?1:0,hard:hard?1:0,...to&&{to},...car&&{car}}})}
  return true
}
// One page speaks for the people before a vehicle: the player nearest to it; everybody for themselves too.
function leads(v){
  const c=claim(p,v.x,v.z)
  for(const q of w.others)if(q.room==='city'&&!seatOf(q)){const d=claim(q,v.x,v.z);if(d<c||d===c&&q.id<net.id)return false}
  return true
}
const ring=v=>{held.bells++;sound[v.kind===4?'tramBell':'horn'](Math.hypot(v.x-p.x,v.z-p.z),{x:v.x,y:v.y+2,z:v.z})}
// m to the first one in the way, Infinity for nobody.
function before(v,far,live,obstacles,all){
  const side=laneSide(v.r,v.d,v.k.side),fx=-Math.sin(v.a),fz=-Math.cos(v.a),r=far+v.k.length/2+2;let best=Infinity
  lay(v.r,v.d,side,far)
  nearbyPeople(obstacles,v.x+fx*v.k.length/2,v.z+fz*v.k.length/2,r,near)
  for(let i=0;i<near.length;i++){
    const o=near[i];if(!onFoot(o)||!all&&o!==p||Math.abs(o.y-v.y)>2.2)continue
    const m=ahead(o.x,o.z);if(m<best)best=m
  }
  near.length=0
  if(all&&lates.size)for(const u of live){
    // One behind another that was held up on the same street: on time they never meet.
    if(u===v||u.k.rail||Math.abs(u.x-v.x)>60||Math.abs(u.z-v.z)>60||!lateOf(u.r,u.dep)&&!lateOf(v.r,v.dep)||Math.cos(u.a-v.a)<.5)continue
    for(let k=0;k<u.pieces.length;k++){const s=u.pieces[k],m=ahead(s.x,s.z,BODY)-2.6;if(m<best&&m>-2&&closing(m,v.speed,u.speed))best=Math.max(0,m)}
  }
  return best
}
// B2388: the vehicle nearest before one, and how it goes: m: metres, u: m/s it drives on, waits: in a queue itself. What the traffic sees, without what is no body.
const lead={m:Infinity,u:0,waits:false}
function vehicles(v,obstacles){
  lead.m=Infinity
  const far=Math.min(FAR,looks(v.speed)+6),fx=-Math.sin(v.a),fz=-Math.cos(v.a)
  lay(v.r,v.d,laneSide(v.r,v.d,v.k.side),far)
  nearbyPeople(obstacles,v.x+fx*v.k.length/2,v.z+fz*v.k.length/2,far+5,near)
  for(let i=0;i<near.length;i++){
    const o=near[i];if(!o.ride||o.claim||o.stop!==undefined||o.sweep!==undefined||o.a===undefined||Math.abs(o.y-v.y)>2.2)continue
    const m=vehicleAhead(o.x,o.z,o.a,o.half,(o.half>3||o.hard&&o.type?BROAD:WIDE)+ASLANT*Math.abs(Math.sin(o.a-v.a)));if(m>=lead.m)continue
    lead.m=m;lead.u=Math.max(0,(o.v??o.pace??o.speed??0)*Math.cos(o.a-v.a));lead.waits=!!o.queued
  }
  near.length=0
  return lead
}
export function heed(obstacles,live){
  if(w.game||p.room!=='city')return
  beat++
  const now=town.transit.clock?.();if(!now)return
  if(!net.online)asked=false
  else if(!asked){asked=true;net.send({late:{ask:1}})}
  if(early.length&&town.transit.network.routes.length)net.onLate(early.splice(0))
  if(lates.size&&now-swept>1||now<swept){swept=now;tidy(now)}
  for(const v of live){
    if(v.k.rail||v.r.special||!G.busHeld?.(v.id)&&(v.seat+beat)%EVERY||Math.abs(v.x-p.x)>NEAR||Math.abs(v.z-p.z)>NEAR||v.state==='end'||v.state==='wait'&&v.wait>2&&!G.busHeld?.(v.id))continue
    // B2443: this page's player takes it: it goes nowhere.
    if(G.busHeld?.(v.id)){const h=mine.get(v.id);if(!h?.taken||now-h.said>=4){const ok=say(v,now,true,v.speed>1,0,2);mine.set(v.id,{seen:now,said:ok?now:now-3.5,rung:now,taken:true})};continue}
    const h=mine.get(v.id),on=holding(v.r,v.dep,now),all=!!h||leads(v)
    const m=before(v,on||v.wait>0?SPACE+2:looks(v.speed),live,obstacles,all)
    if(on){
      if(m===Infinity&&h?.car){followed(v,h,now,obstacles);continue}
      if(m<Infinity){
        if(h){h.seen=now;h.car=false}
        const hard=v.speed>1&&urgent(m,v.speed)&&softly(v.r,v.dep,now) // another one, nearer
        if(hard||(h?now-h.said:4)>=4){mine.set(v.id,{seen:now,said:now,rung:h?.rung??now});say(v,now,true,hard)}
        const k=mine.get(v.id);if(k&&now-k.rung>5){k.rung=now;ring(v)}
      }else if(h&&now-h.seen>CLEAR){mine.delete(v.id);say(v,now,false,false)}
      continue
    }
    if(h)mine.delete(v.id)
    if(m===Infinity||v.wait<=0&&m>need(v.speed)+.5){if(all)follow(v,now,obstacles);continue}
    if(say(v,now,true,urgent(m,v.speed))){held.stops++;mine.set(v.id,{seen:now,said:now,rung:now-3})}
    else if(!(now-v.rang<3)){v.rang=now;held.refused++;ring(v)} // late as it may be: it rings, and goes
  }
}
// B2388: behind a vehicle: as fast as that one drives, standing while it stands. heard: what was said of it last.
const brakes=v=>v.kind===4?BRAKE*RAILS:BRAKE
const tell=(v,now,to,hard)=>{if(!say(v,now,true,hard,to,1))return false;const h=mine.get(v.id);mine.set(v.id,{seen:now,said:now,rung:h?.rung??now,car:true,to,since:h?.since??now});return true}
function follow(v,now,obstacles){
  const q=vehicles(v,obstacles);if(q.m===Infinity)return
  const to=v.wait>0?q.m<1.5&&q.u<1?0:1:share(q.m,v.speed,q.u,speedShare(v.r,v.dep,now),brakes(v))
  if(to<1&&tell(v,now,to,q.m<v.speed*v.speed/2/brakes(v)+v.speed*.2))held.behind++
}
function followed(v,h,now,obstacles){
  const q=vehicles(v,obstacles),rate=speedShare(v.r,v.dep,now)
  const to=onward(q.m,v.speed,q.u,rate,brakes(v))
  if(to<1||q.m<6&&q.u<2)h.seen=now
  if(to<1&&(Math.abs(to-h.to)>.15&&now-h.said>(to<h.to?.2:.7)||now-h.said>=4))tell(v,now,to,to<h.to&&q.m<v.speed*v.speed/2/brakes(v)+1)
  else if(to>=1&&now-h.seen>CLEAR){mine.delete(v.id);say(v,now,false,false)}
  // It hoots at one that stands there, not at a queue before a light.
  if(v.speed<.3&&!q.waits&&q.m<5&&now-h.since>6&&now-h.rung>7){h.rung=now;ring(v)}
  if(v.speed>1)h.since=now
}
onSetup(()=>{
  town.transit.heed=heed
  net.onLate=list=>{
    const now=town.transit.clock?.();if(!now||!Array.isArray(list))return
    for(const [id,s] of list){
      const at=parseId(id),r=at&&town.transit.network.routes[at.index];if(!r){early.push([id,s]);continue}
      held.got++
      const v=town.transit.live.find(v=>v.id===id),e=lateOf(r,at.k)
      if(e&&e.t===s.t&&e.until===s.until&&e.lag===s.lag)continue // as this page had it
      put(r,at.k,s,v&&(v===G.passenger||Math.hypot(v.x-p.x,v.z-p.z)<300)?now:undefined)
    }
  }
})
testApi({transitHalt:{held,lates,lateness:id=>{const at=parseId(id),r=town.transit.network.routes[at.index],now=town.transit.clock();return now-start(r,at.k)-ownTime(r,at.k,now)}}})
