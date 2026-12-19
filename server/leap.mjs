// B1369: how far a player may move between two snapshots, and which far jumps the server grants.
// A city move is paid from a bank of seconds at the state's top speed, so lag bursts pass and a
// teleport does not. A granted jump (room door, transit stop, hospital, police station, fast
// travel landing, debug/test server) is taken at once; any other jump is held at the last accepted
// spot until the client has stayed there for settle ms. After either, pickups and hits wait calm ms.
import {vehicles} from '../public/motion.js'
import {skiing} from '../public/ski.js'

export const leap={bank:2,grace:.15,step:3,settle:1500,calm:1000,back:300,land:80,line:80}
// Top speed (m/s) a state can honestly reach, with room for downhill, boost and passengers.
export function topSpeed(s){
  if(s.heli)return 70
  if(s.boat)return 45
  if(s.bus||s.seat)return 80
  if(skiing(s.ride))return 45
  const v=vehicles[s.ride]
  return v?Math.max(20,v.speed*1.6):20
}
// free: grant every jump (debug and test servers); landings: [{x,z}] fast-travel and respawn
// spots; onLine(bus,x,z): whether a rider of that timetabled vehicle may step off there.
export function leapGuard({free=false,landings=[],onLine=()=>false}={}){
  const landed=(x,z)=>landings.some(q=>Math.hypot(q.x-x,q.z-z)<=leap.land)
  const grant=(g,now)=>{g.calm=now+leap.calm;g.bank=0;g.pend=null;return 'jump'}
  // B1620: the spot the server itself gave back in the who reply (server/players.mjs, g.home), once, within a minute.
  const home=(g,x,z,now)=>{
    const h=g.home
    if(!h||now>h.until||Math.hypot(x-h.x,z-h.z)>leap.land)return false
    g.home=null;return true
  }
  return {
    // g: this connection's guard state; prev: the accepted player; next: {room,x,y,z,ride,seat,bus,heli,boat}.
    // 'ok' and 'jump' accept next, 'held' keeps prev's room and position.
    step(g,prev,next,now,venue){
      const dt=g.t==null?0:Math.max(0,now-g.t)/1000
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
        if(free||near(g.left)||near(venue)||landed(next.x,next.z))return grant(g,now)
      }else{
        const d=Math.hypot(next.x-prev.x,next.z-prev.z)
        if(d/top<=g.bank+leap.grace){
          g.bank=Math.max(-leap.grace,g.bank-d/top);g.pend=null
          return 'ok'
        }
        if(free||landed(next.x,next.z)||home(g,next.x,next.z,now)||[prev.bus,next.bus].some(b=>b&&onLine(b,next.x,next.z)))return grant(g,now)
      }
      // Unexplained: others keep seeing the old spot until the client stays at the new one.
      const p=g.pend
      if(p&&Math.hypot(next.x-p.x,next.z-p.z)<=leap.step+top*(now-p.t)/1000)Object.assign(p,{x:next.x,z:next.z,t:now})
      else g.pend={x:next.x,z:next.z,t:now,since:now}
      if(now-g.pend.since>=leap.settle)return grant(g,now)
      return 'held'
    },
    // Pickups, robberies and hits wait while a jump is held and for a moment after one.
    calm:(g,now)=>!!g&&(now<(g.calm||0)||!!g.pend)
  }
}
