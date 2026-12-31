// B1629 (docs/architecture-review.md step 10): the arrest on the server. Before this the page did it all
// (police-play.js arrest): took the bail from its cash, confiscated the ammunition in its own stats and told the
// server only that the chase was over ({crime:{arrest:true}}, B1628).
//
// The police chase itself (officers, vans, the grab that makes the catch) stays in the chased player's page. What
// moves here is what the catch costs, with the game's own rules (public/arrest-rules.js): the server's wanted level
// (server/wanted.mjs level) must be above 0, the bail is min(chase.js bail, cash) from the server purse
// (server/money.mjs fine, logged in money_log as 'arrest'), the ammunition goes from the server's gear record
// (server/gear.mjs seize), and the server ends its own chase (wanted.clear(p,'arrest')).
//
// ARREST_SERVER (arrest-rules.js modeOf):
//   shadow (default)  the page arrests as before and also says what it did ({arrest:{seq,bail,took,lv}}, sent before
//                     its money and gear changes, so the server still sees the purse and record from before); the
//                     server works out what it would have done and counts and logs the difference (arrest-diff, one
//                     line a minute per kind: accept, bail, took). Nothing changes for players.
//   on                for a page that says it can (who arrest:1, told {arrest:{on:true}}): the page asks
//                     {arrest:{seq}} when its police catch it and waits; the server refuses ({ack,ok:false,why:'free'})
//                     when it has no chase for that player, else takes the bail and the ammunition, ends the chase and
//                     answers {arrest:{ack,ok:true,bail,took,cash,have?}}; every tab of the identity gets the purse.
//                     One answer per seq (a resend gets the same answer, nothing taken twice); one arrest per chase
//                     (after it the level is 0, so the next ask is refused). Such a page's {crime:{arrest:true}} is
//                     ignored: the server's arrest is the only arrest that ends its chase. A page from before is kept
//                     as in shadow (its own arrest, its crime report).
//                     Meant together with WANTED_SERVER=on, so that the level the arrest is checked against is the one
//                     the page plays by; turn it on once the arrest-diff 'accept' lines show honest arrests are not refused.
//   off               none of this. Without the wanted keeper (WANTED_SERVER=off) there is no level, so it is off too.
import {plan,differ,cleanClaim,modeOf} from '../public/arrest-rules.js'
import {log,throttle} from './log.mjs'
import {bailBy} from '../public/fame-effects.js' // B2119
export {modeOf}

// wanted: server/wanted.mjs keeper; money: server/money.mjs store; gear: server/gear.mjs keeper (null when off).
export function arrestKeeper({mode='shadow',wanted,money,gear=null,diffLog=throttle(60000)}={}){
  const recs=new WeakMap()
  const counts={mode,asks:0,made:0,bail:0,took:{},refused:{free:0,room:0,bad:0},again:0,nogear:0,nopurse:0,ignored:0,
    shadow:{asks:0,agree:0,diffs:{},nogear:0,bad:0},errors:0}
  let reported=''
  const rec=p=>{let r=recs.get(p);if(!r)recs.set(p,r={cap:false,seq:0,reply:null});return r}
  const auth=p=>mode==='on'&&rec(p).cap
  // What the server would do for p now: its level, its purse, the connection's gear record.
  function work(c,p,now,gave=false){
    const lv=wanted.level(p,now).lv
    const st=p.uid?money.state(p.uid,now):null
    const g=c?.gear?.most||c?.gear?.base||null
    return {lv,st,g,pl:plan({lv,cash:st?.cash??0,gear:g,gave})}
  }
  const me={
    counts,mode,
    authoritative:auth,
    // The who of a connection: arrest:1 says its page asks the server for its arrest. Returns the hello, or null.
    hello(p,capable){rec(p).cap=capable===true;return auth(p)?{on:true}:null},
    // A page's {arrest:{…}}. In 'on' for a capable page: {reply, state} (state: the purse after, for every tab), or
    // null for nothing to answer. Otherwise the shadow comparison; null.
    ask(c,p,o,now){
      if(!o||typeof o!=='object')return null
      if(!auth(p))return shadow(c,p,o,now)
      const r=rec(p)
      if(!Number.isSafeInteger(o.seq)||o.seq<1){counts.refused.bad++;return null}
      const gave=o.gave===true // B2124
      if(o.seq===r.seq&&r.reply){counts.again++;return {reply:r.reply}}
      if(o.seq<r.seq)return null
      counts.asks++
      r.seq=o.seq
      const ack=o.seq
      let reply
      if(p.room!=='city'){counts.refused.room++;reply={ack,ok:false,why:'room'}}
      else{
        const {g,pl}=work(c,p,now,gave)
        if(!pl.ok){counts.refused.free++;reply={ack,ok:false,why:'free'}}
        else{
          const f=money.fine(p.uid,Math.round(pl.bail*(me.fame?bailBy(me.fame.near(p,now)):1)),now,'arrest')
          me.fame?.arrested(p,now) // B2119
          me.caught?.(p,gave,now) // B2124
          if(!f)counts.nopurse++
          let have=null
          if(pl.gear)have=gear?.seize(c,p,pl.gear,now)||null
          if(!g)counts.nogear++
          wanted.clear(p,'arrest',now)
          const bail=f?.took??0
          counts.made++;counts.bail+=bail
          for(const k of pl.took||[])counts.took[k]=(counts.took[k]||0)+1
          reply={ack,ok:true,bail,took:pl.took,...f&&{cash:f.state.cash},...have&&{have}}
          r.reply=reply
          return {reply,state:f?.state||null}
        }
      }
      r.reply=reply
      return {reply}
    },
    // A {crime:{arrest:true}} from p: false when the server's arrest is p's only arrest (ARREST_SERVER=on, capable page).
    mayClear(p){
      if(!auth(p))return true
      counts.ignored++
      return false
    },
    // One summary line when anything was counted since the last one (server.mjs, every 10 minutes and at shutdown).
    summary(){
      const t=JSON.stringify(counts)
      if(t===reported)return false
      reported=t
      log('info','arrest-shadow',{...counts,took:JSON.stringify(counts.took),refused:JSON.stringify(counts.refused),
        shadow:JSON.stringify(counts.shadow)})
      return true
    },
    guard(fn){
      try{return fn()}
      catch(e){counts.errors++;diffLog.hit('error','arrest-error',{error:String(e?.message||e).slice(0,120)},'arrest-error');return null}
    }
  }
  // Shadow: the page's own arrest against what the server would have done. Nothing is taken or answered.
  function shadow(c,p,o,now){
    const claim=cleanClaim(o)
    if(!claim){counts.shadow.bad++;return null}
    counts.shadow.asks++
    const gave=o.gave===true,{lv,st,g,pl}=work(c,p,now,gave)
    if(pl.ok)me.caught?.(p,gave,now) // B2124
    if(!g)counts.shadow.nogear++
    const d=differ(claim,pl)
    if(!d.length){counts.shadow.agree++;return null}
    for(const k of d)counts.shadow.diffs[k]=(counts.shadow.diffs[k]||0)+1
    diffLog.hit('warn','arrest-diff',{conn:p.id,name:p.name||undefined,kinds:d.join(','),
      server:pl.ok?'bail '+pl.bail+(pl.took?' took '+pl.took.join('+'):''):'refuse lv '+lv,
      client:'bail '+claim.bail+(claim.took?' took '+claim.took.join('+'):'')+(Number.isFinite(o.lv)?' lv '+Math.round(o.lv*100)/100:''),
      cash:st?.cash,mode:'shadow'},'arrest-diff:'+d[0])
    return null
  }
  return me
}
