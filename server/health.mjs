// B1627 (docs/architecture-review.md step 8): health and death on the server. Before this the victim's page worked
// out every hit itself and could ignore it (weapons-play.js onEvent 20, wounds.js damage), the server ruled a punch but
// the victim took the damage itself (melee.js onStrike), and pos.health was the page's own number.
//
// Now the server keeps each city player's health (one record per connection, start 100) and works out the damage of
// every player-on-player shot, punch or kick and grenade or drone-bomb blast with the game's own rules
// (public/health-rules.js), the victim's vest from the gear record (B1623) and Kilbinahk from its purchase (money why
// 'power-shield'). Everything else that hurts (falls, traffic, police, trains, the sea boss, the gang, a pump blast,
// one's own grenade) stays the page's: its report is taken when it is lower, so ignoring it harms only that player.
//
// HEALTH_SERVER (health-rules.js modeOf):
//   shadow (default)  the server works the damage out and keeps its own number, compares it with each report and
//                     counts and logs the difference (hp-diff), then takes the page's number. Nothing changes in play.
//   on                for a page that said it can (who hurt:1): the server sends the victim {hurt} and the page shows
//                     and applies that instead of its own; a punch or blast waits for the victim's answer ({ward}: a
//                     dodge, a parry, a wall) for at most tol.answer; a report is taken only when it is lower or a heal
//                     the rules below allow, else the page is told the server's number ({health:{hp}}); at 0 the
//                     server decides the death and tells the room the kill line itself (the same feed event the
//                     victim's page sent before), and a dead player can neither shoot nor strike until it is up again
//                     at a hospital. A page from before (no hurt:1) is kept in shadow mode, as is every page in shadow.
//   off               none of this.
//
// Heals the server cannot see itself, and what it takes:
//   known    a medkit or snack the server handed over (pickup), the airlift's 50, a respawn at a hospital after a death,
//            a return from a minigame room (they fill health up): taken.
//   food     a buffet, a courier, a bake, a sauna snack: no server purchase yet, so a rise up to the largest single
//            food heal of the game's tables (foodMax) is taken from a bucket that refills foodMax per tol.food.refill.
//   regen    B1664: the slow rise of health on its own out of a fight (health-rules.js regen), since the last report:
//            taken, counted.
//   free     any other rise (the sauna, the spa, a nap) is taken out of a fight (no server hurt for tol.calm) and
//            counted and logged (hp-heal); in a fight the part over known and food is held (on) or counted as a
//            difference (shadow).
import {shotHurt,blastHurt,strikeDamage,taken,shield,koHealth,modeOf,regenAllowed} from '../public/health-rules.js'
import {guarded,reach,evading,dodgeSlack,parry,moves} from '../public/fists.js'
import {covered} from '../public/cover-rules.js'
import {hospitals,wake} from '../public/hospital-rules.js'
import {items} from '../public/pickup-rules.js'
import {shops,wares} from '../public/shop-rules.js'
import {dishes} from '../public/delivery-rules.js'
import {recipes} from '../public/bake-rules.js'
import {coach} from '../public/powers-rules.js'
import {log,throttle} from './log.mjs'
export {modeOf}

// grace    ms after a server hurt in which a higher report is the page not having it yet (on its way), so it is
//          neither taken nor counted.
// calm     ms after the last server hurt before a player is out of the fight for heals.
// answer   ms the server waits for the victim's answer to a punch or blast before it applies it as it sees it.
// respawn  ms a death lasts at least; hospital: metres from a hospital's door a respawn may stand; ghost: ms after
//          which a page that keeps saying it is alive somewhere else is let up anyway (counted, logged).
// known    ms a server-known heal waits to be reported; room: ms after leaving a minigame room its full health counts.
// fix      ms between two {health:{hp}} corrections to one page; memory: ms a closed connection's health is kept
//          for the same identity's next one (a reload in a fight does not heal).
export const tol={grace:1500,calm:15000,answer:1500,respawn:1000,hospital:40,ghost:30000,known:15000,room:5000,fix:1000,memory:600000,food:{refill:30000}}
// The largest health one food gives back, over every table of the game.
export const foodMax=Math.max(...[...shops.flatMap(s=>s.menu||[]),...Object.values(wares).flatMap(s=>s.menu||[]),...dishes,...Object.values(recipes)].map(i=>i.heal||0))
const doors=hospitals.map(wake)
export const atHospital=q=>doors.some(d=>Math.hypot(d.x-q.x,d.z-q.z)<=tol.hospital)
const r2=n=>Math.round(n*100)/100
// The food bucket at now: refills foodMax per tol.food.refill, holds foodMax.
export const foodLeft=(rec,now)=>Math.min(foodMax,rec.food+Math.max(0,now-rec.foodAt)*foodMax/tol.food.refill)
// Whether a hit on q is not taken at all (as the victim's page refused it: wounds.js damage, melee.js onStrike).
export const spared=(q,now)=>q.room!=='city'||!!q.chill||!!q.away||covered(q,now)||q.dead>0

// send(p, msg) to that player's socket; feed(victim, {by, head, fists}) tells the room the kill line;
// gearOf(p) the victim's gear record (server/gear.mjs) or null; wear(p, armour, now) writes the armour back to it and
// returns the new record.
export function healthKeeper({mode='shadow',send=()=>{},feed=()=>{},harmed=()=>{},gain=()=>1,gearOf=()=>null,wear=()=>null,diffLog=throttle(60000)}={}){
  const recs=new WeakMap(),pending=[],memory=new Map()
  const counts={mode,hurts:{shot:0,blow:0,blast:0,ko:0},dmg:0,deaths:0,agree:0,diffs:{},held:0,heals:{known:0,food:0,free:0,room:0,respawn:0,regen:0},
    answers:{took:0,dodged:0,parry:0,shelter:0,timeout:0},refused:{dodged:0,parry:0},ghosts:0,late:0,reports:0,skipped:0,errors:0}
  let reported=''
  const rec=p=>{
    let r=recs.get(p)
    if(!r)recs.set(p,r={hp:100,at:-Infinity,dead:0,by:null,cap:false,ref:undefined,left:0,known:0,knownUntil:0,food:foodMax,foodAt:0,power:0,fixAt:-Infinity,roomAt:-Infinity,kind:'',ghosted:false,regenAt:0})
    return r
  }
  const auth=p=>mode==='on'&&rec(p).cap
  // The armour the server has for q: its gear record's (the same object as at the last hit: what the server took
  // since), else a vest worn (pos.vest) counts as one vest's.
  function armourOf(q,r){
    const g=gearOf(q)
    if(g){if(r.ref!==g){r.ref=g;r.left=g.armour||0}return r.left}
    if(!q.vest){r.ref=undefined;return 0}
    if(r.ref!=='vest'){r.ref='vest';r.left=items.vest.armour}
    return r.left
  }
  function setArmour(q,r,n,now){
    r.left=n
    if(auth(q)&&r.ref&&r.ref!=='vest'){const g=wear(q,n,now);if(g)r.ref=g}
  }
  // One player-on-player hit of amount on q. Returns the hurt sent (or that would be sent), or null.
  function apply(by,q,amount,kind,extra,now){
    const r=rec(q)
    if(!(amount>0)||r.dead||spared(q,now)){counts.skipped++;return null}
    const t=taken(amount,armourOf(q,r),now<r.power?shield:undefined)
    setArmour(q,r,t.armour,now)
    const before=r.hp
    r.hp=Math.max(0,r.hp-t.dmg);r.at=now;r.kind=kind
    if(by&&by!==q)harmed(by,q,now)
    counts.hurts[kind]++;counts.dmg=r2(counts.dmg+before-r.hp)
    const o={by:by?.id,dmg:r2(before-r.hp),hp:r2(r.hp),armour:t.armour,kind,...extra}
    if(r.hp<=0){
      r.dead=now;r.by=by?.id??null;r.ghosted=false;counts.deaths++;o.dead=true
      setArmour(q,r,0,now) // wounds.js: a death takes the vest
      if(auth(q))feed(q,{by:by?.id,head:extra.head===true,fists:kind==='blow'||kind==='ko'})
    }
    if(auth(q))send(q,{hurt:o})
    return o
  }
  function settleBlow(pd,how,now){
    const {by,target:q,s,k}=pd
    if(q.ride||spared(q,now)||rec(q).dead){counts.skipped++;return null}
    if(how==='parry'){
      // melee.js: a guard raised in time towards the attacker. The server cannot see the key's timing, only the facing.
      if(now-s.at<=parry.after&&guarded({...q,act:{k:'block'}},s)){counts.answers.parry++;return null}
      counts.refused.parry++;diffLog.hit('info','hp-refused',{conn:q.id,name:q.name||undefined,how,by:by.id},'hp-refused:parry')
    }
    // A quick step (the snapshot's act) or out of reach where the server now has the victim.
    if(evading(q.act,now)||!reach(s,q,k,dodgeSlack)){counts.answers.dodged++;return null}
    if(how==='dodged'){counts.refused.dodged++;diffLog.hit('info','hp-refused',{conn:q.id,name:q.name||undefined,how,by:by.id},'hp-refused:dodged')}
    if(how==='took')counts.answers.took++
    const blocked=guarded(q,s)
    return apply(by,q,strikeDamage(k,blocked),'blow',blocked?{k,blocked:true}:{k},now)
  }
  function settleBlast(pd,how,now){
    if(how==='shelter'){
      // weapons-play.js blast: a wall between the blast and the player. The server has no walls: taken, counted.
      counts.answers.shelter++
      diffLog.hit('info','hp-shelter',{conn:pd.target.id,name:pd.target.name||undefined,by:pd.by.id,dmg:pd.dmg},'hp-shelter')
      return null
    }
    if(how==='took')counts.answers.took++
    return apply(pd.by,pd.target,pd.dmg,'blast',{},now)
  }
  const settle=(pd,how,now)=>pd.kind==='blow'?settleBlow(pd,how,now):settleBlast(pd,how,now)
  function wait(pd,now){
    if(auth(pd.target)){pd.until=now+tol.answer;pending.push(pd);return null}
    return settle(pd,null,now)
  }
  // A difference in shadow mode (or a held heal when on), counted by what last hurt the player.
  function differ(q,r,claim,why,now){
    const kind=why||r.kind||'none'
    counts.diffs[kind]=(counts.diffs[kind]||0)+1
    diffLog.hit('warn','hp-diff',{conn:q.id,name:q.name||undefined,server:r2(r.hp),client:r2(claim),kind,mode:auth(q)?'on':'shadow'},'hp-diff:'+kind)
  }
  const me={
    counts,mode,
    authoritative:auth,
    // A dead player in 'on' mode: its shots and blows are not let through until it is up again.
    ghost:p=>auth(p)&&rec(p).dead>0,
    // A kill line from p's own page ('on'): only right after a death it reported itself (a pump blast by another
    // player stays the page's), once; the server tells the lines of the deaths it decided.
    mayTell(p,now){
      const r=rec(p)
      if(!r.dead||r.by!=null||r.told||now-r.dead>tol.answer*2)return false
      return r.told=true
    },
    hp:p=>{const r=rec(p);return {hp:r2(r.hp),dead:r.dead||0,armour:r.left,cap:r.cap}},
    // The who of a connection: hurt:1 says its page applies {hurt}. A closed connection of the same identity a moment
    // ago passes on its health and fight, so a reload does not heal. Returns the hello for the page, or null.
    hello(p,capable,now){
      const r=rec(p)
      r.cap=capable===true
      const m=p.uid&&memory.get(p.uid)
      if(m&&now-m.left<tol.memory){r.hp=m.hp;r.at=m.at;r.kind=m.kind}
      if(p.uid)memory.delete(p.uid)
      for(const [uid,v] of memory)if(now-v.left>=tol.memory)memory.delete(uid)
      return auth(p)?{on:true,hp:r2(r.hp)}:null
    },
    leave(p,now){
      const r=recs.get(p)
      for(let i=pending.length;i--;)if(pending[i].target===p)pending.splice(i,1)
      if(r&&p.uid&&!r.dead&&r.hp<100&&now-r.at<tol.calm)memory.set(p.uid,{hp:r.hp,at:r.at,kind:r.kind,left:now})
    },
    // A shot event the server let through (server/msg/hits.mjs): the hit's damage on target.
    shot(by,target,e,now){
      if(e.hit==null||!target)return null
      return apply(by,target,shotHurt(e.w,e.n,e.head),'shot',e.head===true?{head:true}:{},now)
    },
    // A punch, kick or Tuulerattalöök the server ruled a hit (fists.js judge): s is the attacker as it struck.
    blow(by,target,k,now){
      if(!target||!moves[k])return null
      return wait({kind:'blow',by,target,k,s:{x:by.x,y:by.y,z:by.z,a:by.a,at:now}},now)
    },
    // A Nokauthaak ruling: 'ko' leaves the target at most knock.health, 'blocked' does the guarded uppercut's damage.
    ko(by,target,ruling,now,k='upper'){
      if(!target)return null
      if(ruling==='blocked'){
        if(target.chill)return null
        return apply(by,target,strikeDamage(k,true),'blow',{k,blocked:true},now)
      }
      if(ruling!=='ko')return null
      const r=rec(target)
      if(r.dead||target.room!=='city'){counts.skipped++;return null}
      const before=r.hp
      harmed(by,target,now)
      r.hp=koHealth(r.hp);r.at=now;r.kind='ko';counts.hurts.ko++;counts.dmg=r2(counts.dmg+before-r.hp)
      const o={by:by.id,dmg:r2(before-r.hp),hp:r2(r.hp),kind:'ko'}
      if(auth(target))send(target,{hurt:o})
      return o
    },
    // A grenade or drone bomb that burst (a boom the server let through): everyone near but the thrower.
    blast(by,at,players,now){
      const out=[]
      for(const q of players){
        if(q===by||q.room!=='city'||![q.x,q.y,q.z].every(Number.isFinite))continue
        const dmg=blastHurt(Math.hypot(q.x-at[0],q.y-at[1],q.z-at[2]),q.ride)
        if(!dmg)continue
        const o=wait({kind:'blast',by,target:q,dmg},now)
        if(o)out.push(o)
      }
      return out
    },
    // The victim's answer to a punch or blast ({ward:{by, k:'blow'|'blast', how}}).
    answer(p,o,now){
      if(!o||typeof o!=='object'||!['blow','blast'].includes(o.k))return false
      const i=pending.findIndex(pd=>pd.target===p&&pd.kind===o.k&&pd.by.id===o.by)
      if(i<0)return false
      const [pd]=pending.splice(i,1)
      const ok=o.k==='blow'?['took','dodged','parry']:['took','shelter']
      settle(pd,ok.includes(o.how)?o.how:'took',now)
      return true
    },
    // Punches and blasts nobody answered in time: applied as the server sees them (server.mjs, every tick).
    due(now){
      for(let i=0;i<pending.length;){
        if(pending[i].until>now){i++;continue}
        const [pd]=pending.splice(i,1)
        counts.answers.timeout++
        settle(pd,null,now)
      }
    },
    // A heal the server itself handed over (a pickup's medkit or snack, the airlift).
    heal(p,n,now){
      if(!(n>0))return
      const r=rec(p)
      r.known=(r.knownUntil>now?r.known:0)+n;r.knownUntil=now+tol.known
    },
    // B2011: up again where the server says so, not at a hospital (a mission: server/mission.mjs). What the page still says
    // about that death before it has heard of this is old news.
    raise(p,hp,now){const r=rec(p);r.dead=0;r.hp=hp;r.at=-Infinity;r.ghosted=false;r.raised=now},
    // Kilbinahk bought (a purse change with why 'power-shield'): a minute of less harm, as powers.js.
    power(p,kind,now){if(kind==='shield')rec(p).power=now+coach.seconds*1000},
    // A position report's health (and dead stamp). Returns {hp, dead} for the snapshot when the server's number
    // stands for this player ('on'), else null (the page's own number goes out, as before).
    report(p,claim,deadClaim,now){
      const r=rec(p),on=auth(p)
      if(p.room!=='city'){r.roomAt=now;return null}
      counts.reports++
      const from=r.regenAt||now;r.regenAt=now // B1664: the regen allowance runs from the last report
      const hp=Number.isFinite(claim)?Math.max(0,Math.min(100,claim)):100
      const down=deadClaim>0||hp<=0
      const out=()=>on?{hp:Math.round(r.hp),dead:r.dead||undefined}:null
      if(down&&r.raised&&now-r.raised<3000&&!(deadClaim>r.raised))return out()
      if(r.dead){
        if(down){if(r.by!=null&&!r.ghosted&&r.hp<=0&&!on){r.ghosted=true;counts.agree++}return out()}
        if(now-r.dead<tol.respawn)return out()
        if(!on){
          // Shadow: the server had this player dead and the page says it lives on.
          if(r.by!=null&&now-r.dead<tol.grace)return out()
          if(r.by!=null&&!r.ghosted)differ(p,r,hp,'alive',now)
          r.dead=0;r.hp=hp;r.ghosted=false
          return out()
        }
        if(atHospital(p)){r.dead=0;r.hp=hp;r.ghosted=false;counts.heals.respawn++;return out()}
        if(now-r.dead>=tol.ghost){
          counts.late++;diffLog.hit('warn','hp-ghost',{conn:p.id,name:p.name||undefined,late:true},'hp-ghost-late')
          r.dead=0;r.hp=hp;r.ghosted=false;return out()
        }
        if(!r.ghosted&&now-r.dead>tol.answer*4){r.ghosted=true;counts.ghosts++;diffLog.hit('warn','hp-ghost',{conn:p.id,name:p.name||undefined},'hp-ghost')}
        return out()
      }
      if(down){
        // The page's own death (a fall, traffic, the police…), or the one it worked out itself (shadow).
        r.hp=0;r.dead=now;r.by=null;r.ghosted=false;r.told=false
        return out()
      }
      if(hp<=r.hp){r.hp=hp;return out()}
      // Higher than the server's number.
      if(now-r.at<tol.grace)return out()
      let up=hp-r.hp
      const known=r.knownUntil>now?Math.min(up,r.known):0
      if(known){r.known-=known;up-=known;counts.heals.known++}
      if(up>0&&now-r.roomAt<tol.room){counts.heals.room++;r.hp=hp;return out()}
      // B1664: what the page regained on its own since the last report, out of a fight (health-rules.js regen).
      const allowed=regenAllowed(from,now,r.at)*gain(p,now),back=allowed>0?Math.min(up,allowed+.05):0
      if(back>0){up-=back;counts.heals.regen++}
      const food=Math.min(up,foodLeft(r,now))
      if(food>0){r.food=foodLeft(r,now)-food;r.foodAt=now;up-=food;counts.heals.food++}
      if(up>0&&now-r.at>=tol.calm){
        counts.heals.free++
        diffLog.hit('info','hp-heal',{conn:p.id,name:p.name||undefined,from:r2(r.hp),to:r2(hp)},'hp-heal')
        up=0
      }
      if(up>0){
        differ(p,r,hp,null,now)
        if(on){
          counts.held++
          r.hp=hp-up
          if(now-r.fixAt>=tol.fix){r.fixAt=now;send(p,{health:{hp:r2(r.hp)}})}
          return out()
        }
      }
      r.hp=hp
      return out()
    },
    // One summary line when anything was counted since the last one (server.mjs, every 10 minutes and at shutdown).
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','hp-shadow',{...counts,hurts:JSON.stringify(counts.hurts),diffs:JSON.stringify(counts.diffs),heals:JSON.stringify(counts.heals),answers:JSON.stringify(counts.answers),refused:JSON.stringify(counts.refused)})
      return true
    },
    // Runs a step so that a fault in it is counted and logged but never reaches the packet.
    guard(fn){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','hp-error',{error:String(e?.message||e).slice(0,120)},'hp-error');return null}
    }
  }
  return me
}
