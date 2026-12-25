// B1630 (docs/architecture-review.md step 11): who may write a city ride ('ride:<id>' in the city's room state).
// Before this any page could move, change or delete any car there: the only guard was the room's revision
// (server/msg/world.mjs change) and the shape (server/state.mjs validState); `owner` was the page's own claim.
//
// What a ride entry is (public/rides.js and the pages listed below): a vehicle standing in the city for everybody.
// `owner` on it is the connection id of whoever is driving it now; every page hides the parked car while that
// player is online and draws the driver instead. Dismounting writes the entry again without `owner`. There are no
// personal cars in the game: any parked car may be driven off by anyone (that is the theft).
//
// The ride lifecycle, by the page that writes it:
//   create   getting into a parked car of the map (rides.js E prompt), stealing a traffic car (rides.js steal),
//            the camp's supply lorry (camps.js), the won motorcade SUV (motorcade.js), with owner: the creator drives;
//            a traffic car wrecked by a blast (blows.js) or flattened by the tank (tank.js), a map car first knocked,
//            shot or pushed (rides.js shove/bump, weapons-play.js tyre, trucks.js dozer), the boss's car and the
//            Varbola lads' cars put back home (bosscar.js, varbola-court.js), test hooks (breakables, jasper park):
//            without owner, nobody's car.
//   write    the driver: dismounting (position, damage, battery, deck). Its keeper (the last driver's identity):
//            Kapajev's steps, the ferry's skip with one's cars on the deck, anything. Anyone: a knock or a shove by
//            a car (position within metres, damage up), a shot tyre, a blast's dents and glass, the tank's flattening
//            (damage only up), the €15 repair of a wreck, the boss's and the lads' cars back to their bays, Kapajev's
//            steps on a car in his box, and getting in (take-over).
//   delete   Jasper buying the car in his bay (server/msg/jasper.mjs, a server flow); the debt collector taking the
//            debtor's car (inkasso.js: the debtor's page nulls its own car); Kapajev's last step (kapajev.js: the
//            page nulls the car in his box); the whole room when the last player leaves (server.mjs).
//   rolling  B1809: a car its driver jumped out of keeps that driver as its owner until it stands (rollaway.js), then
//            their page writes it without; if they are gone by then, the server does (msg/position.mjs park).
// Passengers (seats.js) and riders of buses, trams and ferries never write a ride entry and get no rights here.
//
// The server's record per ride: keeper (the identity, 'id:'+uid, B1368, or 'conn:'+id before it, of whoever last
// drove it; null for nobody's car), driver (the connection id it set as owner), made (how it came: 'drive' or
// 'public'), last (the connection that last wrote it). The rules, for each 'ride:' key of one change:
//   owner     set by the server: a claim (an owner different from the one before) becomes the writer's connection id;
//             an owner kept from before stays; nothing else the page says counts.
//   driver    the live driver (its connection online and still the owner) may write anything, dismount included.
//   keeper    the identity that last drove it may write anything to it while nobody drives it, null included.
//   take-over a claim on a car nobody drives, the rest of it as it was (position within 30 m, damage not mended)
//             and the writer within 60 m of it: allowed; the writer becomes driver and keeper. Driven by someone
//             else: refused ('driven').
//   damage    anyone, on a car nobody drives: only damage fields, and only up (wear, tyre bits, panes, lamps, dents,
//             flattened, sunk) and how it slid (slid, B1996: shoved-rules.js) or fell over (fell, B1997: topple-rules.js); with a move of at most 20 m (a knock or shove), by a writer within 60 m of it.
//   repair    anyone, on a wreck (wear 3): wear and tyres to 0, glass and lamps whole, nothing else.
//   home      anyone: the boss's car and the Varbola lads' cars, exactly as their rules park them at home.
//   kapajev   anyone within 15 m: a car standing in Kapajev's box keeps its place and only its wear and tyres
//             change, or it is taken away (null) when it is one he takes.
//   create    anyone: a key not in the state. With a claim the writer drives it and is its keeper; without, nobody's.
//   delete    (null) only by its keeper, by Kapajev's box as above, or by the server's own flows (Jasper).
// Anything else is refused ('stranger', 'delete', 'takeover').
//
// RIDES_SERVER (modeOf):
//   shadow (default)  refused writes are counted and logged (ride-refused, one line a minute per kind) and still let
//                     through, as before; the owner is set by the server either way (it never changes an honest page).
//   on                a change with a refused ride is dropped whole, and the writer gets the room's state back
//                     ({key,state,retry}), as for a revision that moved on: its page puts the car back.
//   off               none of this: as before.
// A summary of the counters (ride-shadow) every 10 minutes and at shutdown; a test server tells them
// ({rides:{test:'counts'}} -> {ridesTest:{counts}}, server/msg/rides.mjs).
import {validSlid} from '../public/shoved-rules.js'
import {validFell} from '../public/topple-rules.js'
import {log,throttle} from './log.mjs'
import {bossCar,parked as bossParked} from '../public/bosscar-rules.js'
import {cars as lads,parked as ladParked} from '../public/varbola-court-rules.js'
import {inside as inBox,takes} from '../public/kapajev-rules.js'

export const modeOf=env=>env==='on'||env==='off'?env:'shadow'
export const whoOf=p=>p.uid?'id:'+p.uid:'conn:'+p.id

// The fields a hit may change, each only up; and how they compare.
const DAMAGE=new Set(['wear','tyres','glass','lamps','crush','crushed','sank'])
const pane=(g,i)=>((g||0)>>2*i)&3
const up={
  wear:(a,b)=>(b||0)>=(a||0),
  tyres:(a,b)=>((a||0)&~(b||0))===0,
  lamps:(a,b)=>((a||0)&~(b||0))===0,
  glass:(a,b)=>[0,1,2,3].every(i=>pane(b,i)>=pane(a,i)),
  crushed:(a,b)=>!a||!!b,
  sank:(a,b)=>!a||a===b
}
// Whether field k only went up from was to v. Dents count from 0 again on a car with almost no wear (crushAdd).
const rises=(k,was,v)=>k==='fell'?v.fell==null||validFell(v.fell,v)&&Math.hypot(v.fell.from[0]-(was.x||0),v.fell.from[2]-(was.z||0))<=20:k==='slid'?v.slid==null||validSlid(v.slid,v)&&Math.hypot(v.slid.way[0][0]-(was.x||0),v.slid.way[0][1]-(was.z||0))<=20:DAMAGE.has(k)&&(k==='crush'?(was.wear||0)<.5||!Array.isArray(was.crush)||Array.isArray(v.crush)&&was.crush.every((x,i)=>v.crush[i]>=x):
  up[k](was[k],v[k]))
const blank=v=>v===undefined||v===null||v===0||v===false||Array.isArray(v)&&v.every(x=>x===0)
const same=(a,b)=>a===b||blank(a)&&blank(b)||JSON.stringify(a)===JSON.stringify(b)
// The fields that differ between two entries, owner left out.
function changed(a,b){
  const out=[]
  for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})]))if(k!=='owner'&&!same(a?.[k],b?.[k]))out.push(k)
  return out
}
const far=(a,b)=>Math.hypot((a.x||0)-(b.x||0),(a.z||0)-(b.z||0))
const homes=new Map([[bossCar.id,bossParked()],...lads.map(c=>[c.id,ladParked(c)])])

// online(id): whether a connection with that id is still there (server.mjs peers).
export function rideKeeper({mode='shadow',online=()=>false,refusedLog=throttle(60000)}={}){
  const recs=new Map() // ride id → {keeper,driver,made,last}
  const counts={mode,writes:0,allowed:{},refused:{},passed:0,dropped:0,fixed:0,deleted:0,errors:0}
  const bump=(o,k)=>{o[k]=(o[k]||0)+1}
  let reported=''
  // The connection driving it now: the owner on the entry, when the server set it so and it is still online.
  function driverOf(id,v){
    const o=v?.owner,r=recs.get(id)
    if(!Number.isSafeInteger(o)||!online(o))return 0
    return !r||r.driver===o?o:0
  }
  // One ride key's write: {kind, why?} (why set when refused).
  function rule(p,id,was,v){
    const driver=driverOf(id,was),r=recs.get(id),me=whoOf(p)
    if(v===null){
      if(!was)return {kind:'none'}
      if(driver)return driver===p.id?{kind:'driver'}:{kind:'delete',why:'driven'}
      if(r?.keeper&&r.keeper===me)return {kind:'keeper'}
      if(takes(was)&&inBox(was)&&far(p,was)<=15)return {kind:'kapajev'}
      return {kind:'delete',why:'delete'}
    }
    const claim=v.owner!=null&&v.owner!==was?.owner
    if(!was)return {kind:claim?'create-drive':'create'}
    if(driver)return driver===p.id?{kind:'driver'}:{kind:'driven',why:'driven'}
    if(r?.keeper&&r.keeper===me)return {kind:'keeper'}
    const diff=changed(was,v),deck=!!(was.deck||v.deck)
    if(claim){
      const moved=diff.filter(k=>k!=='x'&&k!=='z'&&k!=='a'&&k!=='deck'&&!rises(k,was,v))
      if(moved.length||!deck&&far(was,v)>30||far(p,v)>60)return {kind:'takeover',why:'takeover',field:moved[0]||'x'}
      return {kind:'takeover'}
    }
    const home=homes.get(id)
    if(home&&Object.keys(v).every(k=>k==='owner'||Object.hasOwn(home,k))&&!changed(home,v).length)return {kind:'home'}
    if(was.wear===3&&diff.every(k=>['wear','tyres','glass','lamps'].includes(k))&&!v.wear&&!v.tyres&&!v.glass&&!v.lamps)return {kind:'repair'}
    if(takes(was)&&inBox(was)&&far(p,was)<=15&&diff.every(k=>k==='wear'||k==='tyres'))return {kind:'kapajev'}
    const bad=diff.find(k=>!(rises(k,was,v)||k==='x'||k==='z'||k==='a'))
    if(bad)return {kind:'stranger',why:'stranger',field:bad}
    if(diff.some(k=>k==='x'||k==='z'||k==='a')){
      if(!deck&&(far(was,v)>20||far(p,was)>60))return {kind:'stranger',why:'stranger',field:'x'}
      return {kind:'knock'}
    }
    return {kind:'damage'}
  }
  const me={
    counts,mode,
    // A change (m.change) to the city's values: {change, drop, rides} or null when it has no ride in it. change is
    // the change with the owners the server sets; drop says to refuse it whole (mode on); rides goes to commit.
    judge(p,values,change,now){
      let out=null,refused=null
      for(const [key,v] of Object.entries(change)){
        if(!key.startsWith('ride:')||v!==null&&(typeof v!=='object'||Array.isArray(v)))continue
        const id=key.slice(5),was=values[key]||null
        out||={change:{...change},drop:false,rides:[]}
        const r=rule(p,id,was,v)
        counts.writes++
        let next=v
        if(v&&v.owner!=null&&v.owner!==was?.owner){
          if(v.owner!==p.id)counts.fixed++
          next={...v,owner:p.id}
        }
        out.change[key]=next
        out.rides.push({id,was,v:next,kind:r.kind})
        if(r.why){
          bump(counts.refused,r.why);refused||=r
          refusedLog.hit('warn','ride-refused',{conn:p.id,name:p.name||undefined,ride:id.slice(0,40),field:r.field,why:r.why,
            kind:r.kind,mode},'ride-refused:'+r.why)
        }else bump(counts.allowed,r.kind)
      }
      if(refused){if(mode==='on'){out.drop=true;counts.dropped++}else counts.passed++}
      return out
    },
    // The change went into the state: the records follow it.
    commit(j,p){
      if(!j||j.drop)return
      for(const {id,v,was} of j.rides){
        if(v===null){recs.delete(id);continue}
        const r=recs.get(id)||{keeper:null,driver:0,made:was?'public':v.owner!=null?'drive':'public',last:0}
        r.last=p.id
        if(v.owner===p.id&&was?.owner!==p.id||v.owner===p.id&&r.driver!==p.id){
          // One car at a time: whatever else this connection drove is let go.
          for(const q of recs.values())if(q!==r&&q.driver===p.id)q.driver=0
          r.driver=p.id;r.keeper=whoOf(p)
        }else if(r.driver===p.id&&v.owner!==p.id)r.driver=0 // got out
        if(homes.has(id)&&v.owner==null&&!r.driver)r.keeper=null // back in its bay: nobody's again
        recs.set(id,r)
      }
    },
    // A server flow took it away (Jasper).
    gone(id){if(recs.delete(id))counts.deleted++},
    // The room was emptied.
    clear(){recs.clear()},
    record:id=>recs.get(id)||null,
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','ride-shadow',{...counts,allowed:JSON.stringify(counts.allowed),refused:JSON.stringify(counts.refused)})
      return true
    },
    guard(fn){
      try{return fn()}
      catch(e){counts.errors++;refusedLog.hit('error','ride-error',{error:String(e?.message||e).slice(0,120)},'ride-error');return null}
    }
  }
  return me
}
