// B2011: the party ("brigaad", server/party.mjs) and its mission (server/mission.mjs) between the pages and the server.
// A page asks
//   {party:{invite: connection id} | {yes: party} | {no: party} | {leave:true} | {kick: m}}
//   {mission:{start: id} | {join:true} | {out:true} | {act:{run, step, part, do, i, k} } | {act:{run, step, part, help: m}}}
//   {mission:{film:{run, step, on:true, words?} | {run, step, skip:true}}} (B2013: this page shows the step's scene; it wants it skipped)
//   {perk:{wear:[ids]}}
// and hears
//   {party:{view: {id, lead, m, members:[{m, name, id: connection or 0}]} | null, asks:[{id, by}], text?, error?, asked?}}
//   {mission:{view: mission.mjs view() | null, debug?, error?, up?: {hp, x?, z?, a?}, shot?: {i, dmg, to}, end?: {euros, …}}}
//   B2012: {mission:{cast:{k: run and part, t, c:[[id, state, x, z, a, px, pz, more?], …], all?} | say:[id, text]}}
//   {perk:{book: mission-book.mjs view(), error?} | {quiet: until}}
// Every word of a page is only a wish. What the server knows by its own clock and its own copy of the players decides.
import {tell} from './money.mjs'
import {P,words as partyWords} from '../../public/party-rules.js'
import {words,nextWords} from '../../public/mission-rules.js'
import {factor,QUIET} from '../../public/perk-rules.js'
import {closed} from '../../public/missions.js' // B2014
import {wholeOf} from '../../public/series-rules.js' // B2394
import {missionCars} from '../mission-cars.mjs'
import {showStory} from './waste-story.mjs' // B2109
import {crewDeed} from './crew.mjs' // B2110
import {jobs as familyJobs} from '../../public/waste-family-rules.js'

const tabs=(w,uid)=>[...w.peers].filter(([,q])=>q.uid===uid&&!q.stale)
// identity -> the player that counts: of several tabs the one that is moved.
export function people(w){
  const out=new Map()
  for(const q of w.peers.values())if(q.uid&&!q.stale){const b=out.get(q.uid);if(!b||q.active>b.active)out.set(q.uid,q)}
  return out
}
function partyView(w,o,uid,on){
  if(!o)return null
  const lead=w.parties.lead(o)
  return {id:o.id,lead:o.members.get(lead)?.m,m:o.members.get(uid).m,members:[...o.members.values()].map(q=>({m:q.m,name:q.name,id:q.gone?0:on.get(q.uid)?.id||0})).sort((a,b)=>a.m-b.m)}
}
function showOne(w,uid,now,extra={},on=people(w)){
  const o=w.parties.of(uid),m={party:{view:partyView(w,o,uid,on),asks:w.parties.asks(uid,now).map(({id,by})=>({id,by})),...extra}}
  for(const [s] of tabs(w,uid))w.send(s,m)
}
const toAll=(w,o,m)=>{for(const uid of o.members.keys())for(const [s] of tabs(w,uid))w.send(s,m)}
const toIn=(w,o,m)=>{for(const uid of w.missions.inside(o))for(const [s] of tabs(w,uid))w.send(s,m)}
function showParty(w,o,now,extra={}){const on=people(w);for(const uid of o.members.keys())showOne(w,uid,now,extra,on)}
const showMission=(w,o)=>{o.sent=o.run?.rev;o.sentRun=o.run?.run;toAll(w,o,{mission:{view:w.missions.view(o)}})}
const showBook=(w,uid,extra={})=>{for(const [s] of tabs(w,uid))w.send(s,{perk:{book:w.missionLog.view(uid),...extra}})}
const noMission=(w,uid)=>{for(const [s] of tabs(w,uid))w.send(s,{mission:{view:null}})}

// Somebody is on their feet again, brought to a checkpoint or back to where they came from.
function up(w,u,now){
  if(!u)return
  const e=[...w.peers].find(([,q])=>q.id===u.conn)
  if(!e)return
  const [s,q]=e
  if(Number.isFinite(u.up.x)){const c=w.connOf?.(q);if(c)(c.leap??={}).mission={x:u.up.x,z:u.up.z,until:now+15e3}}
  if(u.up.hp)w.health?.guard(()=>w.health.raise(q,u.up.hp,now))
  w.send(s,{mission:{up:u.up}})
}
// Out of the party for good, with what that means for its mission. p: their page, if any.
function gone(w,o,uid,p,now){
  up(w,w.missions.out(o,uid,p,now),now);noMission(w,uid);if(o.run)showBook(w,uid)
  if(w.parties.parties.has(o.id)){showParty(w,o,now);showMission(w,o)}
}

export function missionHello(w,s,p,now){
  if(!w.parties)return
  const {party,back}=w.parties.here(p.uid,p.name,now,true)
  showOne(w,p.uid,now)
  w.send(s,{mission:{view:party?w.missions.view(party):null,debug:!!w.testState}})
  w.send(s,{perk:{book:w.missionLog.view(p.uid),quiet:w.quietPerks.get(p.uid)||0}})
  if(party&&back)showParty(w,party,now)
}
export function missionGone(w,p,now){
  if(!w.parties||!p.uid||tabs(w,p.uid).length)return
  const o=w.parties.away(p.uid,now)
  if(!o)return
  w.missions.away(o,p.uid,now);showParty(w,o,now)
}
// The page of p says it lies there. True when that is a mission's: no bag, no hospital, no fee.
export function missionFell(w,p,now){
  if(!w.parties||!p.uid)return false
  const o=w.parties.of(p.uid)
  if(!o?.run||!w.missions.fell(o,p.uid,p,now))return false
  showMission(w,o)
  return true
}
// Perks do not count between players: neither side has any for a while after one hurt the other.
export function harmed(w,by,q,now){
  for(const p of [by,q])if(p?.uid){
    const old=w.quietPerks.get(p.uid)||0
    w.quietPerks.set(p.uid,now+QUIET)
    if(old<now+QUIET-5000)for(const [s] of tabs(w,p.uid))w.send(s,{perk:{quiet:now+QUIET}})
  }
}
export const perkOf=(w,p,what,now)=>p.uid&&w.missionLog?factor(w.missionLog.worn(p.uid),what,now,w.quietPerks.get(p.uid)||0):1
// How much faster one helps a mate up (the engine asks, which knows no w).
export const helpOf=(log,quiet,uid)=>factor(log.worn(uid),'help',Date.now(),quiet.get(uid)||0)
export const gainOf=(w,p,now)=>perkOf(w,p,'regen',now)

// The mission is won: to each who took part their money, perk and thing, once for this run, whatever is tried again.
function award(w,o,run,now){
  const own=w.missions.missionOf(run.id),of=w.missions.of(run),due=[]
  // B2109: of a mission of somebody's own story the owner's story hears first (once, whatever is tried again). Who helped has a day's pay and
  // a row of their own in the book, so nothing of their own story is done by it.
  if(run.own&&w.wasteStory?.won(run.own,run.id,run.chose,now)){
    showStory(w,run.own);w.refresh?.('jaatmed',run.own,now)
    // B2110: a job for the family counts for the gang of whoever did it, where it was done.
    if(Object.hasOwn(familyJobs,run.id)){const on=people(w),at=own.start;for(const r of run.who.values())if(r.in&&r.seen.size&&on.has(r.uid))crewDeed(w,on.get(r.uid),'pere',now,at.x,at.z)}
  }
  const defOf=uid=>run.own&&uid!==run.own?{...own,id:own.id+'#abi',pay:own.friend||own.pay,perk:undefined,thing:undefined}:own
  for(const r of run.who.values()){
    const def=defOf(r.uid),worth=r.in&&o.members.has(r.uid)&&w.missionLog.worth(r.uid,run.run,def,r.seen.size,of,now)
    if(worth)due.push({uid:r.uid,def,worth,ahead:!!def.needs&&!w.missionLog.done(r.uid,def.needs)})
  }
  // The money first: stopped before the book is written, the next try finds it paid and only writes the book.
  w.money.batch(()=>{for(const q of due)q.paid=w.money.once(q.uid,'mission:'+run.run,q.worth.euros,now,'mission')})
  w.missionLog.batch(()=>{for(const q of due)q.got=w.missionLog.finish(q.uid,run.run,q.def,q.worth,q.ahead,now)})
  for(const {uid,def,worth,ahead,paid,got} of due){
    if(paid?.state)tell(w,uid,paid.state)
    // B2394: the last of a region's story: the whole of it is paid and given once, in whatever order they were done.
    const all=worth.done&&wholeOf(def,id=>w.missionLog.done(uid,[id])),extra=all&&w.money.once(uid,'series:'+all.id,all.pay,now,'mission'),gift=all&&w.missionLog.give(uid,all.thing,now)
    if(extra?.state)tell(w,uid,extra.state)
    for(const [s] of tabs(w,uid))w.send(s,{mission:{end:{id:run.id,euros:paid?.n||0,done:worth.done,first:worth.first,...ahead&&worth.done&&{ahead:true},...def.pay&&!def.owner&&{next:nextWords(def,w.missionLog.had(uid,run.id,now))},...got,...extra?.state&&{whole:{title:all.title,euros:extra.n}},...gift&&{thing:all.thing}}}})
    showBook(w,uid)
  }
}
// B2014: the vehicles of the missions that are on (mission-cars.mjs), into the city's own state.
function cars(w){
  if(!w.room)return
  const state=w.room('city'),k=w.missionCars??=missionCars(),runs=[...w.parties.parties.values()].map(o=>o.run).filter(Boolean)
  if(!runs.length&&!k.ours.size)return
  const values=k.sync(state.values,runs,[...w.peers.values()],w.missions.missionOf)
  if(values){for(const key of Object.keys(state.values))if(!values[key])w.rides?.gone(key.slice(5));state.values=values;state.rev++;w.inRoom('city',{key:'city',state})}
}
export function missionTick(w,now){
  const {parties,missions}=w,on=people(w)
  missions.refill()
  w.partyTicks=(w.partyTicks||0)+1
  if(w.partyTicks%4===0){
    cars(w)
    for(const o of parties.parties.values()){
      let news=false
      for(const q of o.members.values()){const name=on.get(q.uid)?.name;if(name&&name!==q.name){q.name=name;news=true}}
      if(news)showParty(w,o,now)
    }
    for(const {uid,party} of parties.sweep(now)){gone(w,party,uid,on.get(uid)||null,now);showOne(w,uid,now)}
    for(const [uid,t] of w.quietPerks)if(t<now)w.quietPerks.delete(uid)
    for(const uid of w.missionLog.cached())if(!on.has(uid))w.missionLog.forget(uid)
  }
  for(const o of parties.parties.values()){
    if(!o.run)continue
    for(const r of missions.tick(o,on,now)){
      if(r.up)up(w,r,now)
      if(r.shot)toAll(w,o,{mission:{shot:r.shot}})
      if(r.say)toIn(w,o,{mission:{say:r.say}})
      if(r.won)award(w,o,r.won,now)
      if(r.step||r.won||r.over)parties.save(o,now)
      if(r.over)showMission(w,o)
    }
    if(o.run&&(o.run.rev!==o.sent||o.run.run!==o.sentRun))showMission(w,o)
    const cast=missions.cast(o,now);if(cast)toIn(w,o,{mission:{cast}})
  }
}

export const missionField={
  party(m,{s,p,now,c,w}){
    const o=m.party,{parties:d}=w
    if(!o||typeof o!=='object'||!d||!p.uid)return
    c.credits-=1
    const uid=p.uid,no=k=>showOne(w,uid,now,{error:partyWords[k]||partyWords.busy,why:k})
    if(now<(c.nextParty||0))return no('busy')
    c.nextParty=now+P.gap
    if(o.invite!==undefined){
      if(now<(c.nextPartyAsk||0))return no('busy')
      c.nextPartyAsk=now+P.inviteGap
      const q=[...w.peers.values()].find(q=>q.id===o.invite&&!q.stale),r=d.invite(uid,p.name,q,now)
      if(r.error)return no(r.error)
      showOne(w,q.uid,now,{asked:{id:r.party.id,by:p.name||'?'}})
      return showOne(w,uid,now,{text:'Kutse läks teele: '+(q.name||'mängija')})
    }
    if(o.yes!==undefined||o.no!==undefined){
      const r=d.answer(uid,p.name,o.yes??o.no,o.yes!==undefined,now)
      if(r.error)return no(r.error)
      if(r.no)return showOne(w,uid,now)
      for(const x of r.party.members.keys())showOne(w,x,now,{text:x===uid?'Oled nüüd brigaadis':(p.name||'Keegi')+' tuli brigaadi'})
      return showMission(w,r.party)
    }
    const party=d.of(uid)
    if(!party)return no('none')
    if(o.leave===true){
      d.leave(uid,now);gone(w,party,uid,p,now)
      if(d.parties.has(party.id))showParty(w,party,now,{text:(p.name||'Keegi')+' lahkus brigaadist'})
      return showOne(w,uid,now,{text:'Lahkusid brigaadist'})
    }
    if(o.kick!==undefined){
      if(d.lead(party)!==uid)return no('lead')
      const q=[...party.members.values()].find(q=>q.m===o.kick&&q.uid!==uid)
      if(!q)return no('gone')
      d.leave(q.uid,now);gone(w,party,q.uid,people(w).get(q.uid)||null,now)
      return showOne(w,q.uid,now,{text:'Sind arvati brigaadist välja'})
    }
  },
  mission(m,{s,p,now,c,w}){
    const o=m.mission,{parties:d,missions:e}=w
    if(!o||typeof o!=='object'||!d||!p.uid||p.stale)return
    c.credits-=.5
    const uid=p.uid,no=k=>w.send(s,{mission:{error:words[k]||words.none,why:k}}),on=people(w).set(uid,p)
    let party=d.of(uid)
    if(o.act&&typeof o.act==='object'){
      if(!party||w.leaps?.calm(c.leap,now))return
      const {run,step,part,do:what,i,k,help}=o.act,why=e.act(party,uid,{run,step,part,do:what,i,k,...help!==undefined&&{help}},on,now)
      if(why==='ok')showMission(w,party)
      else if(why!=='none'&&why!=='wait')no(why)
      return
    }
    if(o.film&&typeof o.film==='object'){if(party&&e.film(party,uid,o.film,now))showMission(w,party);return} // B2013
    if(now<(c.nextMission||0))return no('wait')
    c.nextMission=now+300
    if(o.start!==undefined){
      const def=w.missions.missionOf(o.start)
      if(!def||closed(def)&&!w.testState)return no('none')
      if(party&&d.lead(party)!==uid)return no('lead')
      if(def.needs&&!w.testState&&!w.missionLog.done(uid,def.needs))return no('needs')
      const mine=def.owner&&w.wasteStory||null,shut=mine&&!w.testState&&!mine.may(uid,def.id);if(shut)return no('story') // B2109
      const made=!party;party??=d.make(uid,p.name,now)
      const r=e.start(party,uid,o.start,on,now,{open:!!w.testState,kept:o.fresh===true?null:w.missionLog.kept(uid,o.start),...mine&&{chose:mine.choseOf(uid),worker:mine.workerOf(uid)}})
      if(typeof r==='string'){if(made)d.leave(uid,now);return no(r)}
      if(party.run.i>0)for(const u of e.bring(party,on,now))up(w,u,now) // B2014
      d.save(party,now)
      if(made)showOne(w,uid,now)
      return showMission(w,party)
    }
    if(!party?.run)return no('none')
    if(o.join===true){
      const r=e.join(party,uid,p,now)
      if(r.why)return no(r.why)
      if(r.up)up(w,r,now)
      d.save(party,now);return showMission(w,party)
    }
    if(o.out===true){
      up(w,e.out(party,uid,p,now),now);showBook(w,uid) // B2418: the map's card says at once that it can be gone on with
      // Nobody is in it any more: it is over for the party, and each may go on from their own checkpoint.
      if(![...party.run.who.values()].some(r=>r.in))e.end(party,now)
      d.save(party,now);return showMission(w,party)
    }
    if(o.test&&typeof o.test==='object'&&w.testState){e.test(party,o.test,on,now);if(o.test.step)for(const u of e.bring(party,on,now))up(w,u,now);return showMission(w,party)}
  },
  perk(m,{s,p,now,c,w}){
    const o=m.perk
    if(!o||typeof o!=='object'||!w.missionLog||!p.uid)return
    c.credits-=2
    if(o.wear===undefined)return
    const run=w.parties.of(p.uid)?.run
    if(run&&!run.result&&run.who.get(p.uid)?.in)return showBook(w,p.uid,{error:'Missiooni ajal oskusi ei vaheta'})
    if(!w.missionLog.wear(p.uid,o.wear))return showBook(w,p.uid,{error:'Neid ei saa korraga kaasa võtta'})
    showBook(w,p.uid)
  }
}
