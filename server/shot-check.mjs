// B1626 (docs/architecture-review.md step 7): the server's own look at every gun shot, in SHADOW MODE. Before this the
// server checked a shot only for range (+25 m) and that it did not come right after a jump (server/msg/hits.mjs). Now
// each shot is also checked for
//   rate   faster than the gun fires (weapons.js delay, the page's own gap between two shots),
//   gun    a gun the shooter's gear record (B1623, server/gear.mjs) does not hold,
//   ammo   more shots since the page last reported its gear than that report's rounds for the gun (plus packs and
//          purchases the server handed over since),
//   kept   a gear report whose rounds did not go down by the shots the server saw (rounds that never run out),
//   from   a shot that starts far from where the server has the shooter,
//   dir    a hit whose shot does not end at the target's spot on the server (a hit behind the shooter or to the side),
//   head   a head hit whose shot ends far from head height (feed.js neck/crown),
//   noshot a further player hit (shotgun pellets) with no shot of this player just before it.
// A flag is counted and logged (shot-check, one line a minute per kind, with how many were left out); nothing is
// refused that was not refused before. SHOT_CHECK=off turns the checks (and leap.mjs's grant lines) off.
//
// ENFORCE (not part of B1626; doc step 8, AUTH_SHOTS=enforce): a flagged hit would be dropped instead of sent on. Turn it
// on only after the shot-shadow counters from live play show honest players are (almost) never flagged: the doc asks
// for under 1 % of shots with any flag and its two-browser check (tests/check.mjs) at zero; each kind looked at on its
// own: rate and from should be ~0 outside network stalls over tol.stall, dir and head well under 1 % of hits (a car or
// a jumping target is the honest cause to look for), gun and ammo ~0 once the gear-diff lines of B1623 are near zero
// too (they share the record), kept ~0 outside tabs resumed from before B1623.
import {weapons,roundsOf} from '../public/weapons.js'
import {neck,crown} from '../public/feed.js'
import {inTower} from '../public/sniper-rules.js'
import {cleanGear,GUNS} from '../public/gear-rules.js'
import {topSpeed} from './leap.mjs'
import {log,throttle} from './log.mjs'

// The tolerances, and why:
//   stall    seconds of shots that may arrive at once: the rate is measured on server receive time, so a network stall
//            of up to this long, whose shots then arrive together, is not flagged. Steady fire faster than the gun
//            drains it within about a second (20 shots a second from the pistol: the fifth to eighth shot).
//   from     metres the shot's start may be from the shooter's server spot: base plus lag seconds at the shooter's top
//            speed (leap.mjs topSpeed), since the shot and the last position packet are not sent at the same moment.
//   hit      metres the hit shot's end may be from the target's server spot: base (the hit's own width, rounding) plus
//            lag seconds at the target's speed: the shooter sees the target behind the present (interp.js 100 ms,
//            plus both players' latency). On foot foot m/s (a sprint with room to spare); a driver's own reported speed
//            (+25 %, at least foot, at most its ride's top speed); a pilot, sailor or passenger at the top speed. As an
//            angle this tolerance grows at close range, so only a shot that clearly points elsewhere is flagged.
//   head     metres below neck and above crown a head hit's height may be off by (a jump, a step, a seat).
//   rest     ms a further player hit (its shot's traces already sent) may come after the shot.
//   tower    metres round Pikk Hermann within which the Snaiper is the tower's own rifle (sniper.js, its own rounds).
export const tol={stall:1,from:{base:3,lag:.5},hit:{base:3,lag:.6,foot:10},head:1.5,rest:500,tower:2}

export const modes=['shadow','off']
export const modeOf=env=>env==='off'?'off':'shadow'

// Fire rate as a bucket of seconds: a shot costs its gun's delay, the bucket fills with receive time and holds at most
// tol.stall plus that delay. A page that waits delay seconds before each shot (weapons-play.js shoot) never empties it
// unless its shots are held up for over tol.stall and then arrive together. r: {credit, at} kept per connection.
export function rateStep(r,w,now){
  const d=weapons[w].delay,top=tol.stall+d
  const credit=Math.min(top,(r.credit??top)+(r.at==null?0:Math.max(0,now-r.at)/1000))-d
  r.at=now
  if(credit<0){r.credit=0;return {over:true,short:-credit}}
  r.credit=credit
  return {over:false,short:0}
}

const ray6=r=>Array.isArray(r)&&r.length===6&&r.every(Number.isFinite)
// How fast the target may have moved from where the shooter saw it (see tol.hit).
export function speedOf(q){
  if(q.heli||q.boat||q.bus||q.seat)return topSpeed(q)
  if(q.ride)return Math.min(topSpeed(q),Math.max(tol.hit.foot,Math.abs(Number.isFinite(q.speed)?q.speed:0)*1.25))
  return tol.hit.foot
}
export const fromTol=p=>tol.from.base+topSpeed(p)*tol.from.lag
export const hitTol=q=>tol.hit.base+speedOf(q)*tol.hit.lag
// How far the shot (trace [x,y,z,X,Y,Z]) starts from the shooter's spot, on the ground plane.
export const fromOff=(ray,p)=>Math.hypot(ray[0]-p.x,ray[2]-p.z)
// The ray (bullet or pellet) that ends nearest the target, its distance there and the angle (degrees) between the shot
// and the line from its start to the target.
export function nearest(rays,q){
  let best=null
  for(const r of rays){
    const miss=Math.hypot(r[3]-q.x,r[5]-q.z)
    if(!best||miss<best.miss)best={ray:r,miss}
  }
  if(best){
    const [x,,z,X,,Z]=best.ray,a=Math.atan2(X-x,Z-z),b=Math.atan2(q.x-x,q.z-z)
    best.deg=Math.round(Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*180/Math.PI)
  }
  return best
}
// Whether a head hit's shot ends near head height on the target as the server has it.
export const headFits=(ray,q)=>{const h=ray[4]-q.y;return h>=neck-tol.head&&h<crown+tol.head}
// The gear record the shots are held against: the connection's last accepted report (plus what the server handed over
// since), or at its start the identity's kept record (server/gear.mjs c.gear).
export const recordOf=c=>c.gear?.most||c.gear?.base||null
// Shots of one gun past the rounds the record holds for it.
export const pastRounds=(record,spent,w)=>spent>roundsOf(record,w)

const r2=n=>Math.round(n*10)/10
// The live side: per-connection state in c.shots, the counters, the log.
export function shotChecker({diffLog=throttle(60000)}={}){
  const counts={shots:0,hits:0,flagged:0,reports:0,kinds:{},skips:{bad:0,calm:0,nogear:0,tower:0},errors:0}
  let reported=''
  const flag=(p,kind,fields)=>{
    counts.kinds[kind]=(counts.kinds[kind]||0)+1
    diffLog.hit('warn','shot-check',{conn:p.id,name:p.name||undefined,kind,...fields,mode:'shadow'},'shot-check:'+kind)
    return kind
  }
  const state=c=>c.shots??={rate:{},spent:Array(GUNS).fill(0),last:null}
  return {
    counts,
    // Runs a check so that a fault in it is counted and logged but never reaches the packet (a handler that throws
    // three times closes its connection, server.mjs): shadow code must not change play.
    guard(fn){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','shot-check-error',{error:String(e?.message||e).slice(0,120)},'shot-check-error');return []}
    },
    // One city event from p (server/msg/hits.mjs), looked at before anything refuses it. target: the player it names
    // (or null), calm: p's position is held or has just jumped (leap.mjs calm), so it is not where the page is. Returns
    // the kinds flagged, [] when it looks honest or is not a gun shot.
    shot(c,p,e,target,now,calm){
      const out=[],traced=ray6(e.trace),w=e.w
      if(!traced&&(e.hit==null||!target))return out
      if(!Number.isInteger(w)||w<0||w>=GUNS){counts.skips.bad++;return out}
      const s=state(c)
      let rays=null
      if(traced){
        rays=[e.trace,...(Array.isArray(e.traces)?e.traces.slice(0,8).filter(ray6):[])]
        counts.shots++
        s.last={at:now,rays}
        const r=rateStep(s.rate,w,now)
        if(r.over)out.push(flag(p,'rate',{w,short:Math.round(r.short*100)/100}))
        if(w===3&&inTower(p.x,p.z,tol.tower))counts.skips.tower++ // the tower's rifle: not the arsenal's, its own rounds
        else{
          const rec=recordOf(c)
          if(!rec)counts.skips.nogear++
          else if(!rec.owned.includes(w))out.push(flag(p,'gun',{w}))
          else if(pastRounds(rec,++s.spent[w],w))out.push(flag(p,'ammo',{w,spent:s.spent[w],have:roundsOf(rec,w)}))
        }
        if(calm)counts.skips.calm++
        else{const d=fromOff(e.trace,p),t=fromTol(p);if(d>t)out.push(flag(p,'from',{w,d:r2(d),tol:r2(t)}))}
      }
      if(e.hit!=null&&target){
        counts.hits++
        if(calm){if(!traced)counts.skips.calm++}
        else{
          const from=rays||(s.last&&now-s.last.at<=tol.rest?s.last.rays:null)
          if(!from)out.push(flag(p,'noshot',{w}))
          else{
            const n=nearest(from,target),t=hitTol(target)
            if(n.miss>t)out.push(flag(p,'dir',{w,miss:r2(n.miss),tol:r2(t),deg:n.deg}))
            else if(e.head===true&&!headFits(n.ray,target))out.push(flag(p,'head',{w,h:r2(n.ray[4]-target.y)}))
          }
        }
      }
      if(out.length)counts.flagged++
      return out
    },
    // A gear report from p (server/msg/gear.mjs, before server/gear.mjs takes it as the new record): each gun's rounds
    // should be at most the record's less the shots seen since. Then the count starts again from the new record.
    report(c,p,claim){
      const g=cleanGear(claim),s=c.shots
      if(!g||!s)return []
      counts.reports++
      const rec=recordOf(c),out=[]
      if(rec)for(let w=0;w<GUNS;w++){
        const spent=s.spent[w],left=Math.max(0,roundsOf(rec,w)-spent)
        if(spent&&roundsOf(g,w)>left)out.push(flag(p,'kept',{w,claim:roundsOf(g,w),left,spent}))
      }
      s.spent.fill(0)
      if(out.length)counts.flagged++
      return out
    },
    // One summary line when anything was counted since the last one (server.mjs, every 10 minutes and at shutdown).
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t;log('info','shot-shadow',{...counts,kinds:JSON.stringify(counts.kinds),skips:JSON.stringify(counts.skips)})
      return true
    }
  }
}
