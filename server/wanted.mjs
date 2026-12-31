// B1628 (docs/architecture-review.md step 9): the wanted level on the server. Before this it lived only in each page
// (w.wanted, main.js), the server never saw it and nobody else saw anyone's stars.
//
// Now the server keeps a level for each connection with the game's own rules (public/wanted-rules.js: raise, cool,
// forgive). The police chase itself (officers, vans, sight lines, the grab) stays in the chased player's page.
//
// Where the crimes come from:
//   server-seen  what the server judges or lets through itself: a shot that hit another player and a grenade or drone
//                bomb burst near one (hits.mjs event), a punch or kick at another player that it ruled within reach
//                (hits.mjs strike), a robbery it settled with money moved (hits.mjs rob). These count without the page:
//                the victim is the witness. They raise the level as 'seen' (escalate, a violent crime arms the police).
//                A kill counts through the hit that made it; the game has no extra step for a kill.
//   page         every crime that raised the page's own level ({crime:{k,how}}, wanted.js tell): what police or a
//                pedestrian saw (seen, call), an accident call (crash), vandalism (vandal), speeding or a red light
//                (ticket). Only known kinds and hows, at most tol.bucket.rate a second (burst tol.bucket.burst); the
//                server has no walls, so who saw what stays the page's word.
//   the same     a server-seen crime and a page report of the same kind within tol.pair of each other are one crime,
//                paired one to one, whichever came first, so a witnessed shot that hits is not counted twice.
//   ends         an arrest: the server's own with ARREST_SERVER=on for a page that asks it (server/arrest.mjs, B1629),
//                else the one the page reports ({crime:{arrest:true}}: shadow, off, pages from before); a death (the
//                snapshot's dead stamp, or the server's own with HEALTH_SERVER=on), a Kadrioru friend's favour (the
//                server grants it: msg/friends.mjs), and the level running down to 0 (escape).
// Cool-down: the level runs down at the rate for what the police see, as the page says it in each snapshot
// (pos.sight: seen 0.4 a second, search 1, lost 2.5, coming .25, game 0; a page from before says nothing: 1, or 0 outside the city).
// 'lost' is the fast one, so it is taken only when the player really is outside the ring round where the police last
// saw it (wanted-rules.js away), else counted (wanted-sight) and run as 'search'. A slower claim only hurts its sender.
// Reload: a closed connection's level is kept for the same identity for tol.memory (the page's own resume keeps it as
// long, resume.js), frozen like the page's, so a reload or a new tab does not clear it.
//
// WANTED_SERVER (wanted-rules.js modeOf):
//   shadow (default)  the server keeps its level, compares it with every snapshot's pos.wanted and counts and logs the
//                     difference (wanted-diff), one line a minute per cause. Others see the stars the page says
//                     (snapshot stars), as the page's own HUD; nothing in play changes.
//   on                for a page that says it can (who wanted:1): the server's level is the game's. It tells the page
//                     {wanted:{on,lv,k,armed}} at hello, at once after a crime the page did not report, and as a
//                     correction (at most once per tol.fix) when the page's level is more than tol.drift away; everyone
//                     sees the server's stars. A page from before is kept in shadow, as is every page in shadow.
//   off               none of this; no stars in the snapshot.
//
// B1629 (arrest, fine and confiscation on the server, server/arrest.mjs): level(p, now) is the server's chase ({lv,
// crime, armed, stars}, run down to now) that an arrest is checked against (accepted only while lv > 0), and
// clear(p, 'arrest', now) ends it. With ARREST_SERVER=on the {crime:{arrest}} report of a page that asks the server for
// its arrest is not taken (server/msg/wanted.mjs); shadow, off and pages from before keep it.
import {raise,cool,forgive,none,kinds,hows,sights,away,starsOf,keyOf,maxWanted,modeOf} from '../public/wanted-rules.js'
import {crimes} from '../public/chase.js'
import {looks,visible,learn,haste,fresh,any,keys as traitKeys,sources} from '../public/known-rules.js' // B2122
import {log,throttle} from './log.mjs'
export {modeOf}

// pair     ms within which a server-seen crime and a page report of the same kind are the same crime.
// grace    ms after the server's level changed in which a different page level is the news still on its way.
// drift    level seconds the page may be away from the server's without a difference.
// fix      ms between two corrections to one page ('on').
// memory   ms a closed connection's level is kept for the same identity (resume.js PLAIN).
// bucket   page crime reports: rate a second, burst.
export const tol={pair:12000,grace:1500,drift:1.5,fix:1000,memory:30*60000,bucket:{rate:15,burst:30}}
const r2=n=>Math.round(n*100)/100

// send(p, msg) to that player's socket.
// around(p): {plate, mates}: the id of the car they drive and how many of their brigade stand by (B2122).
export function wantedKeeper({mode='shadow',send=()=>{},around=()=>({}),diffLog=throttle(60000)}={}){
  const recs=new WeakMap(),memory=new Map()
  const counts={mode,server:{},page:{},paired:0,ends:{arrest:0,death:0,friend:0,escape:0},idle:0,diffs:{},fixes:0,told:0,
    refused:{kind:0,rate:0},sight:0,restored:0,reports:0,errors:0}
  let reported=''
  const rec=p=>{
    let r=recs.get(p)
    if(!r)recs.set(p,r={...none(),at:null,sight:null,last:null,cap:false,changed:-Infinity,fixAt:-Infinity,cause:'',off:false,
      known:{},told:0,page:[],seen:[],bucket:tol.bucket.burst,bucketAt:0,dead:0})
    return r
  }
  const auth=p=>mode==='on'&&rec(p).cap
  const chase=r=>({lv:r.lv,crime:r.crime,armed:r.armed})
  const wire=r=>({lv:r2(r.lv),k:keyOf(r.crime)||'',armed:r.armed})
  const now_=p=>looks(p,around(p))
  // B2122: what the police know goes to the page whenever it changes.
  function know(p,r,known){if(known===r.known)return;r.known=known;send(p,{teada:known})}
  function tell(p,r,now){r.fixAt=now;counts.told++;send(p,{wanted:wire(r)})}
  // The level run down to now at the sight the page last said; outside the city a page from before holds it.
  function settle(p,r,now){
    const from=r.at??now
    r.at=now
    if(!(r.lv>0))return
    const was=r.lv,next=cool(chase(r),(now-from)/1000,r.sight??(p.room==='city'?null:'game'),haste(r.known,p,any(r.known)?now_(p):null))
    r.lv=next.lv;r.crime=next.crime;r.armed=next.armed
    if(was>0&&!(r.lv>0)){counts.ends.escape++;r.last=null;r.cause='escape'}
  }
  // B2124: a chase begins: what the file of an old acquaintance says is known at once, and a dangerous one is met with guns.
  function begins(p,r,k,now){
    const f=me.file?.(p,k,now_(p),now);if(!f)return
    if(f.known.length)know(p,r,learn(fresh(r.known,now),now_(p),f.known,'toimik',now))
    if(f.armed)r.armed=true
  }
  function change(p,r,s,cause,now,toPage,k=''){
    const first=!(r.lv>0)&&s.lv>0
    r.lv=s.lv;r.crime=s.crime;r.armed=s.armed;r.changed=now;r.cause=cause
    if(k){if(first)r.deeds=new Set();(r.deeds||=new Set()).add(k)}
    if(first&&k)begins(p,r,k,now)
    if(!(r.lv>0))r.last=null
    if(toPage&&auth(p))tell(p,r,now)
  }
  // The other side's unpaired crime of kind k within tol.pair, taken off its list.
  function pair(list,k,now){
    while(list.length&&now-list[0].at>tol.pair)list.shift()
    const i=list.findIndex(e=>e.k===k)
    if(i<0)return false
    list.splice(i,1)
    return true
  }
  function end(p,why,now){
    const r=rec(p)
    settle(p,r,now)
    if(!(r.lv>0)){counts.idle++;return false}
    counts.ends[why]=(counts.ends[why]||0)+1
    change(p,r,why==='friend'?forgive(chase(r)):none(),why,now,false)
    if(why!=='friend')know(p,r,{})
    return true
  }
  const me={
    counts,mode,around,
    authoritative:auth,
    // The server's chase for p, run down to now (B1629 reads it).
    level(p,now){const r=rec(p);settle(p,r,now);return {lv:r2(r.lv),crime:r.crime,armed:r.armed,stars:starsOf(r.lv)}},
    // Ends p's chase: 'arrest', 'death'; 'friend' takes a star off. Returns whether there was one.
    clear:(p,why,now)=>end(p,why,now),
    forgive:(p,now)=>end(p,'friend',now),
    // B2122: the traits somebody saw (known-rules.js), as the page says who saw what; what they are is what the server knows of the player.
    saw(p,ks,by,now){
      if(!Array.isArray(ks)||!Object.hasOwn(sources,by)||p.room!=='city')return false
      const r=rec(p);if(now-r.told<200)return false
      r.told=now;know(p,r,learn(fresh(r.known,now),now_(p),ks.slice(0,8).filter(k=>traitKeys.includes(k)),by,now));return true
    },
    known:p=>rec(p).known,
    deeds:p=>[...rec(p).deeds||[]], // B2124: the crimes of this chase, or of the last one
    // The who of a connection: wanted:1 says its page takes the server's level. A closed connection of the same identity
    // within tol.memory passes its level on. Returns the hello for the page, or null.
    hello(p,capable,now){
      const r=rec(p)
      r.cap=capable===true
      const m=p.uid&&memory.get(p.uid)
      if(m&&now-m.left<tol.memory){r.lv=m.lv;r.crime=m.crime;r.armed=m.armed;r.at=now;r.changed=now;r.cause='reload';counts.restored++;if(m.known&&any(m.known)){r.known=m.known;send(p,{teada:r.known})}}
      if(p.uid)memory.delete(p.uid)
      for(const [uid,v] of memory)if(now-v.left>=tol.memory)memory.delete(uid)
      return auth(p)?{on:true,...wire(r)}:null
    },
    leave(p,now){
      const r=recs.get(p)
      if(!r)return
      settle(p,r,now)
      if(p.uid&&(r.lv>0||any(fresh(r.known,now))))memory.set(p.uid,{...chase(r),known:r.known,left:now})
    },
    // A crime the server saw itself (k: a chase.js crimes key) by p.
    seen(p,k,now){
      if(!Object.hasOwn(crimes,k)||p.room!=='city'||p.chill)return null
      const r=rec(p)
      settle(p,r,now)
      counts.server[k]=(counts.server[k]||0)+1
      if(pair(r.page,k,now)){counts.paired++;return wire(r)}
      me.heard?.(p,k,now)
      r.seen.push({k,at:now})
      const l=now_(p);know(p,r,learn(fresh(r.known,now),l,visible(p,l,{d:10}),'ohver',now)) // B2122: the victim tells
      change(p,r,raise(chase(r),k,'seen'),'server-'+k,now,true,k)
      return wire(r)
    },
    // A page's report ({crime:{k,how}} or {crime:{arrest:true}}). Returns whether it was taken.
    crime(p,o,now){
      if(!o||typeof o!=='object')return false
      if(o.arrest===true)return end(p,'arrest',now)
      const r=rec(p)
      if(!kinds.includes(o.k)||!hows.includes(o.how)){
        counts.refused.kind++
        diffLog.hit('info','wanted-refused',{conn:p.id,name:p.name||undefined,why:'kind'},'wanted-refused:kind')
        return false
      }
      r.bucket=Math.min(tol.bucket.burst,r.bucket+Math.max(0,now-r.bucketAt)/1000*tol.bucket.rate);r.bucketAt=now
      if(r.bucket<1){
        counts.refused.rate++
        diffLog.hit('info','wanted-refused',{conn:p.id,name:p.name||undefined,why:'rate'},'wanted-refused:rate')
        return false
      }
      r.bucket--
      settle(p,r,now)
      counts.page[o.how]=(counts.page[o.how]||0)+1
      if(pair(r.seen,o.k,now)){counts.paired++;return true}
      me.heard?.(p,o.k,now)
      r.page.push({k:o.k,at:now})
      change(p,r,raise(chase(r),o.k,o.how),'page-'+o.how,now,false,o.k)
      return true
    },
    // A position report: the page's level (pos.wanted), what its police see (pos.sight) and its dead stamp. Returns the
    // stars everyone sees (undefined for none): the server's for a page it decides for ('on'), else the page's own.
    report(p,claim,sight,dead,now){
      const r=rec(p)
      counts.reports++
      settle(p,r,now)
      if(dead>0&&dead!==r.dead){r.dead=dead;if(r.lv>0)end(p,'death',now)}
      else if(!(dead>0))r.dead=0
      // What the police see from now on; where they last saw the player, as police-sight.js keeps it.
      let s=sights.includes(sight)?sight:null
      if(r.lv>0){if(s==='seen'||!r.last)r.last={x:p.x,z:p.z}}else r.last=null
      if(s==='lost'&&r.lv>0&&!away(r.last,p.x,p.z,r.lv)){
        s='search';counts.sight++
        diffLog.hit('info','wanted-sight',{conn:p.id,name:p.name||undefined},'wanted-sight')
      }
      r.sight=s
      const page=Number.isFinite(claim)?Math.max(0,Math.min(maxWanted,claim)):null
      if(page!=null){
        const gap=Math.abs(page-r.lv)
        if(gap<=tol.drift)r.off=false
        else if(now-r.changed>=tol.grace){
          const kind=r.cause||'none'
          if(!r.off){
            r.off=true;counts.diffs[kind]=(counts.diffs[kind]||0)+1
            diffLog.hit('warn','wanted-diff',{conn:p.id,name:p.name||undefined,server:r2(r.lv),client:r2(page),kind,mode:auth(p)?'on':'shadow'},'wanted-diff:'+kind)
          }
          if(auth(p)&&now-r.fixAt>=tol.fix){counts.fixes++;tell(p,r,now)}
        }
      }
      if(auth(p))return starsOf(r.lv)||undefined
      return page!=null&&starsOf(page)||undefined
    },
    // One summary line when anything was counted since the last one (server.mjs, every 10 minutes and at shutdown).
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','wanted-shadow',{...counts,server:JSON.stringify(counts.server),page:JSON.stringify(counts.page),ends:JSON.stringify(counts.ends),
        diffs:JSON.stringify(counts.diffs),refused:JSON.stringify(counts.refused)})
      return true
    },
    // Runs a step so that a fault in it is counted and logged but never reaches the packet.
    guard(fn){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','wanted-error',{error:String(e?.message||e).slice(0,120)},'wanted-error');return null}
    }
  }
  return me
}
