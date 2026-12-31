// B1369: how far a player may move between two snapshots, and which far jumps the server grants.
// A city move is paid from a bank of seconds at the state's top speed, so lag bursts pass and a
// teleport does not. A granted jump (room door, transit stop, hospital, police station, fast
// travel landing, debug/test server) is taken at once; any other jump is held at the last accepted
// spot until the client has stayed there for settle ms. After either, pickups and hits wait calm ms.
// B1626 (doc step 7): every granted jump is counted by its reason and, with a log, written as a line (one a minute per
// reason; an unexplained one that settled, one a minute per connection), with a leap-shadow summary of the counters.
import {vehicles} from '../public/motion.js'
import {skiing} from '../public/ski.js'
import {onHorse} from '../public/riding-rules.js'
import {specOf,fastest} from '../public/plane-rules.js'
import {log as write} from './log.mjs'

export const leap={bank:2,grace:.15,step:3,settle:1500,calm:1000,back:300,land:80,line:80}
// Top speed (m/s) a state can honestly reach, with room for downhill, boost and passengers.
export function topSpeed(s){
  // B2151: a plane as fast as its own rules let it dive, with room; a helicopter and a jetpack as before.
  if(s.heli){const spec=specOf(s.heli.k);return spec?Math.max(70,fastest(spec)*1.1):70}
  if(s.boat)return 45
  if(s.deck)return 34 // B2079: running about on a ship under way
  if(s.bus||s.seat)return 80
  if(skiing(s.ride))return 45
  if(onHorse(s.ride))return 20 // B1800: a gallop is 11.5
  const v=vehicles[s.ride]
  return v?Math.max(20,v.speed*1.6):20
}
// The reasons a jump is granted: free (a debug or test server), door (out of a room near where one went in or near its
// door), landing (fast travel, respawn, release spots), home (the spot the who reply gave back), line (off a timetabled
// vehicle near its line), mission (to a checkpoint, B2011), lift (back up for a points flight, B1944), haul (the skip of a long haul and the way to its lorry, B2113), settle (unexplained, but the client stayed there for leap.settle ms).
export const reasons=['free','door','landing','home','line','lift','mission','haul','settle']
// free: grant every jump (debug and test servers); landings: [{x,z}] fast-travel and respawn
// spots; onLine(bus,x,z): whether a rider of that timetabled vehicle may step off there.
// carried(prev,since,next,now): whether both places are on one ferry under way (B2320: out at sea it goes some 60 m/s).
// log: a throttle (log.mjs) for the grant lines, or null for counters only (SHOT_CHECK=off, the pure tests).
export function leapGuard({free=false,landings=[],onLine=()=>false,carried=()=>false,log=null}={}){
  const landed=(x,z)=>landings.some(q=>Math.hypot(q.x-x,q.z-z)<=leap.land)
  const counts={...Object.fromEntries(reasons.map(k=>[k,0])),held:0}
  let reported=''
  // prev is the accepted player (server: p, with its conn id and name); d the jump's length when both ends are in the city.
  const grant=(g,now,why,prev,d)=>{
    const since=g.pend?.since
    g.calm=now+leap.calm;g.bank=0;g.pend=null
    counts[why]++
    const who={conn:prev.id,name:prev.name||undefined,d:d==null?undefined:Math.round(d)}
    // TODO(B1626 enforce, doc step 7 'Liikumise usutavus'): settle would no longer grant; the page gets {pos:{held}} and
    // hops back. Only once the leap-settle lines show which honest moves still end up here (the reasons above should
    // explain every honest jump) and those get a reason of their own.
    if(why==='settle')log?.hit('warn','leap-settle',{...who,held:since==null?undefined:now-since,mode:'shadow'},'leap-settle:'+prev.id)
    else if(why!=='free')log?.hit('info','leap',{why,...who},'leap:'+why)
    return 'jump'
  }
  // B1620: the spot the server itself gave back in the who reply (server/players.mjs, g.home), once, within a minute.
  // B1944: g.lift is the same for the glider's start in the air. B2011: g.mission for a mission's checkpoint.
  const home=(g,x,z,now,k='home')=>{
    const h=g[k]
    if(!h||now>h.until||Math.hypot(x-h.x,z-h.z)>leap.land)return false
    g[k]=null;return true
  }
  return {
    // g: this connection's guard state; prev: the accepted player; next: {room,x,y,z,ride,seat,bus,heli,boat}.
    // 'ok' and 'jump' accept next, 'held' keeps prev's room and position.
    step(g,prev,next,now,venue){
      const last=g.t??now,dt=g.t==null?0:Math.max(0,now-g.t)/1000
      g.t=now;g.bank=Math.min(leap.bank,(g.bank??leap.bank)+dt)
      if(!g.seen){g.seen=true;return 'ok'} // the spawn or resume spot
      if(next.room!=='city'){
        if(prev.room==='city')g.left={x:prev.x,z:prev.z}
        g.pend=null;return 'ok' // rooms use their own coordinates; hits and pickups are city-only
      }
      const top=Math.max(topSpeed(prev),topSpeed(next))
      if(prev.room!=='city'){
        // Out of a room: near where the player went in or near the venue's door.
        const near=q=>q&&Math.hypot(next.x-q.x,next.z-q.z)<=leap.back
        const why=free?'free':near(g.left)||near(venue)?'door':landed(next.x,next.z)?'landing':null
        if(why)return grant(g,now,why,prev)
      }else{
        const d=Math.hypot(next.x-prev.x,next.z-prev.z)
        if(d/top<=g.bank+leap.grace){
          g.bank=Math.max(-leap.grace,g.bank-d/top);g.pend=null
          return 'ok'
        }
        if(carried(prev,last,next,now)){g.pend=null;return 'ok'}
        const why=free?'free':landed(next.x,next.z)?'landing':home(g,next.x,next.z,now)?'home':home(g,next.x,next.z,now,'lift')?'lift':home(g,next.x,next.z,now,'mission')?'mission':home(g,next.x,next.z,now,'haul')?'haul':[prev.bus,next.bus].some(b=>b&&onLine(b,next.x,next.z))?'line':null
        if(why)return grant(g,now,why,prev,d)
      }
      // Unexplained: others keep seeing the old spot until the client stays at the new one.
      const p=g.pend
      if(p&&Math.hypot(next.x-p.x,next.z-p.z)<=leap.step+top*(now-p.t)/1000)Object.assign(p,{x:next.x,z:next.z,t:now})
      else{g.pend={x:next.x,z:next.z,t:now,since:now};counts.held++}
      if(now-g.pend.since>=leap.settle)return grant(g,now,'settle',prev,prev.room==='city'?Math.hypot(next.x-prev.x,next.z-prev.z):null)
      return 'held'
    },
    // Pickups, robberies and hits wait while a jump is held and for a moment after one.
    calm:(g,now)=>!!g&&(now<(g.calm||0)||!!g.pend),
    // The grants by reason and how many jumps were held; one summary line when they moved (server.mjs, every 10 minutes
    // and at shutdown).
    counts,
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t;write('info','leap-shadow',counts)
      return true
    }
  }
}
