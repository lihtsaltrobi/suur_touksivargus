// B1740: players' own gangs (server/crew.mjs keeps them, public/crew-rules.js has the rules). A page asks {crew:{…}} with one of
//   make {name,colour,sign} · look {colour,sign} · invite: connection id · yes / no: crew id · leave · kick / lead: member
//   allow {m,on} · put / take: euros · buy: place id · sell · say: text · store / fetch {rounds,grenades} · see
//   job 'start' with kind: crew-jobs.js · job: another word of that job's rules, with i · hit {i,k}
// and hears {crew:{view, text?, error?, ask?, line?, job?, shot?}}; {crews:{list,hold}} goes to everyone when it changes.
// Whoever else is near a job hears {crew:{seen:{…}}} when what is to be seen there changes, and {seen:{id,gone}} at the end (B913).
// p.crew, the crew's number, travels with the snapshot. Rights, places and sums are the server's own: a page's word is only
// what it wants. Influence comes from what the server has judged (crewDeed, called by the handlers of those things).
import {tell} from './money.mjs'
import {isAway} from '../../public/away-rules.js'
import {messageText} from '../../public/phone.js'
import {R,words,atHideout,districtBy,crewName,hideoutBy} from '../../public/crew-rules.js'
import {jobs,common,wholeEuros,validJob} from '../../public/crew-jobs.js'
import {labelsAt} from '../../public/areas.js'
import {areasAt} from '../areas.mjs'
import {bag} from '../../public/bag-rules.js'
import {grenade} from '../../public/weapons.js'

export const districtAt=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)?districtBy(labelsAt(areasAt(Math.round(x/300),Math.round(z/300)),x,z)):''
const lines=new Map(),asks=new Map() // the last lines of each crew's chat; identity -> [{id, by, until}]: gone with the server
const blocked=new Map() // 'crew identity' -> until when it is not asked again
const tabs=(w,uid)=>[...w.peers].filter(([,q])=>q.uid===uid)
const online=w=>{const on=new Map();for(const q of w.peers.values())if(q.uid&&!on.has(q.uid))on.set(q.uid,q.id);return on}
const ofCrew=(w,id)=>[...w.peers].filter(([,q])=>q.crew===id)
const say=(o,uid,now,w)=>{const r=(asks.get(uid)||[]).filter(a=>a.until>now);if(r.length)o.ask=r.map(a=>({id:a.id,by:a.by,name:w.crews.get(a.id)?.name})).filter(a=>a.name);return o}
// The state to one tab; extra: a text, an error, an effect of the ask.
function show(w,s,p,now,extra={}){
  const id=p.crew,view=id?w.crews.view(id,p.uid,now,online(w)):null
  if(view){view.job=w.crewJobs.view(id);view.jobWait=w.crewJobs.wait(id,now)}
  w.send(s,{crew:say({view,...extra},p.uid,now,w)})
}
export function showCrew(w,id,now,extra={},but=null){for(const [s,p] of ofCrew(w,id))show(w,s,p,now,s===but?{}:extra)}
export const book=w=>w.crews.book()
const everyone=w=>w.all({crews:book(w)})
// p.crew of every tab of the identity as the store has it.
function mark(w,uid){
  const id=w.crews.mine(uid)?.crew
  for(const [,q] of tabs(w,uid))if(id)q.crew=id;else delete q.crew
}
const chat=(w,id,line)=>{
  const l=lines.get(id)||[];l.push(line);while(l.length>R.lines)l.shift();lines.set(id,l)
  for(const [s] of ofCrew(w,id))w.send(s,{crew:{line}})
}

export function crewHello(w,s,p,now){
  if(!w.crews)return
  w.send(s,{crews:book(w)})
  mark(w,p.uid)
  if(p.crew)w.crews.turn(p.crew,now)
  show(w,s,p,now,p.crew?{lines:lines.get(p.crew)||[]}:{})
  if(p.crew)for(const [t,q] of ofCrew(w,p.crew))if(q!==p)show(w,t,q,now)
}
export function crewGone(w,p,now){
  if(!w.crews||!p.crew)return
  if(w.crewJobs.left(p.crew,p))showCrew(w,p.crew,now)
  if(!tabs(w,p.uid).length)showCrew(w,p.crew,now)
}
// Something the server judged happened to p at x,z (its own place when left out). kind: crew-rules.js deeds.
export function crewDeed(w,p,kind,now,x=p.x,z=p.z){
  if(!w.crews||!p?.uid||!p.crew)return
  if(x===p.x&&p.room!=='city')return // a room's own metres are no place in the city
  const d=districtAt(x,z),r=d&&w.crews.deed(p.uid,kind,d,now)
  if(!r)return
  showCrew(w,r.id,now,{gain:{d,n:r.gain,by:p.id,kind}})
  if(r.turned)everyone(w)
  if(r.from)showCrew(w,r.from,now)
}
// A sum of the crew's store for a tab: the purses that moved.
const paid=(w,uid,r)=>{if(r?.money)tell(w,uid,r.money)}

const things=o=>({rounds:Number.isSafeInteger(o?.rounds)&&o.rounds>0?Math.min(o.rounds,999):0,grenades:Number.isSafeInteger(o?.grenades)&&o.grenades>0?Math.min(o.grenades,99):0})
export const crewField={
  crew(m,{s,p,now,c,w}){
    const o=m.crew,{crews}=w
    if(!o||typeof o!=='object'||!crews||!p.uid)return
    c.credits-=1
    const uid=p.uid,no=k=>show(w,s,p,now,{error:words[k]||words.busy,why:k})
    if(o.hit&&typeof o.hit==='object'){
      if(!p.crew||w.leaps?.calm(c.leap,now))return
      if(w.crewJobs.act(p.crew,p,{hit:{i:o.hit.i,k:o.hit.k}},now)==='ok')jobTo(w,p.crew)
      return
    }
    if(o.test&&typeof o.test==='object'){
      if(!w.testState||!p.crew)return
      crews.test(p.crew,o.test,now)
      const run=w.crewJobs.runs.get(p.crew)
      if(o.test.job==='down'&&run?.hp){run.hp=run.hp.map(()=>0);run.rev++}
      if(o.test.job==='rest')w.crewJobs.rested(p.crew)
      if(o.test.job==='late'&&run)run.end=now
      everyone(w);return showCrew(w,p.crew,now)
    }
    if(o.say!==undefined){
      const text=messageText(o.say)
      if(!p.crew||!text||now<(c.nextCrewSay||0))return
      c.nextCrewSay=now+R.sayGap;c.credits-=2
      return chat(w,p.crew,{by:p.id,name:p.name||'?',text,at:now})
    }
    if(now<(c.nextCrew||0))return no('busy')
    c.nextCrew=now+250
    if(o.see===true)return show(w,s,p,now,{lines:lines.get(p.crew)||[]})
    // An answer of the store that may be an error; true when it went well.
    const good=r=>{paid(w,uid,r);if(r.error)no(r.error);return !r.error}
    if(o.make&&typeof o.make==='object'){
      if(!s.money)return no('purse')
      if(now<(w.crewMade.get(uid)||0))return no('busy')
      const r=crews.make(uid,p.name,o.make,now)
      if(!good(r))return
      w.crewMade.set(uid,now+R.makeGap);asks.delete(uid);mark(w,uid);everyone(w)
      return showCrew(w,r.id,now,{text:'Jõuk '+crewName(o.make.name)+' on olemas',did:'make'})
    }
    if(o.yes!==undefined||o.no!==undefined){
      const id=o.yes??o.no,list=asks.get(uid)||[],a=list.find(a=>a.id===id&&a.until>now)
      asks.set(uid,list.filter(x=>x!==a&&x.until>now))
      if(!a)return no('gone')
      if(o.no!==undefined){blocked.set(id+' '+uid,now+R.refused);return show(w,s,p,now)}
      if(!good(crews.join(uid,p.name,id,now)))return
      asks.delete(uid);mark(w,uid);everyone(w)
      const name=crews.get(id).name
      showCrew(w,id,now,{text:(p.name||'Keegi')+' liitus jõuguga',did:'join'},s)
      return show(w,s,p,now,{text:'Oled nüüd jõugus '+name,did:'join',lines:lines.get(id)||[]})
    }
    const id=p.crew
    if(!id)return no('none')
    if(o.look&&typeof o.look==='object'){if(good(crews.look(uid,o.look))){everyone(w);showCrew(w,id,now)}return}
    if(o.invite!==undefined){
      const q=[...w.peers.values()].find(q=>q.id===o.invite)
      if(!q?.uid)return no('away')
      if(q.uid===uid)return no('self')
      if(now<(c.nextCrewAsk||0))return no('busy')
      c.nextCrewAsk=now+R.inviteGap
      if(crews.mine(q.uid))return no('other')
      if(crews.members(id).length>=R.most)return no('full')
      const list=(asks.get(q.uid)||[]).filter(a=>a.until>now),old=list.find(a=>a.id===id)
      if(blocked.get(id+' '+q.uid)>now)return no('refused')
      if(old&&old.until-R.inviteLife+R.again>now)return no('invited')
      if(!old&&list.length>=R.pending)return no('many')
      asks.set(q.uid,[...list.filter(a=>a!==old),{id,by:p.name||'?',until:now+R.inviteLife}])
      for(const [t,x] of tabs(w,q.uid))show(w,t,x,now,{asked:{id,by:p.name||'?',name:crews.get(id).name}})
      return show(w,s,p,now,{text:'Kutse läks teele: '+(q.name||'mängija'),did:'invite'})
    }
    if(o.leave===true){
      const r=crews.leave(uid,now)
      if(!good(r))return
      w.crewJobs.left(id,p)
      mark(w,uid);everyone(w)
      if(r.ended){w.crewJobs.end(id);lines.delete(id)}
      else showCrew(w,id,now,{text:(p.name||'Keegi')+' lahkus jõugust'+(r.lead?' · uus juht on '+r.lead:'')})
      for(const [t,q] of tabs(w,uid))show(w,t,q,now,{text:'Lahkusid jõugust',did:'leave'})
      return
    }
    if(o.kick!==undefined){
      const r=crews.kick(uid,o.kick,now)
      if(!good(r))return
      for(const [,q] of tabs(w,r.who))w.crewJobs.left(id,q)
      mark(w,r.who);everyone(w)
      if(r.theirs)tell(w,r.who,r.theirs)
      for(const [t,q] of tabs(w,r.who))show(w,t,q,now,{text:'Sind visati jõugust välja'+(r.back?' · said tagasi €'+r.back:''),did:'leave'})
      return showCrew(w,id,now,{text:r.name+' ei ole enam jõugus'+(r.back?' · sai tagasi oma €'+r.back:'')})
    }
    // B2121: a pact with another gang.
    if(o.pact&&typeof o.pact==='object'){
      const r=crews.pact(uid,o.pact.id,o.pact.how,now);if(!good(r))return
      const a=crews.get(id).name,b=crews.get(r.other).name,said={soda:' kuulutas sõja jõugule ',lopp:' lõpetas kokkuleppe jõuguga ',jah:' leppis kokku jõuguga ',pakkus:' pakub kokkulepet jõugule ',ei:' ei võtnud vastu pakkumist jõuguga '}[r.did]
      showCrew(w,id,now,{text:a+said+b});return showCrew(w,r.other,now,{text:a+said+b,did:'pact'})
    }
    if(o.lead!==undefined){const r=crews.lead(uid,o.lead);if(good(r))showCrew(w,id,now,{text:'Uus juht on '+r.name});return}
    if(o.allow&&typeof o.allow==='object'){const r=crews.allow(uid,o.allow.m,o.allow.on===true);if(good(r))showCrew(w,id,now);return}
    if(o.put!==undefined){
      if(!s.money)return no('purse')
      const r=crews.put(uid,o.put,now)
      if(good(r))showCrew(w,id,now,{text:(p.name||'Keegi')+' pani kassasse €'+r.n,did:'put'})
      return
    }
    if(o.take!==undefined){
      if(!s.money)return no('purse')
      const place=crews.get(id).hideout,r=crews.take(uid,o.take,now,!place||atHideout(p,place))
      if(good(r))showCrew(w,id,now,{text:(p.name||'Keegi')+' võttis kassast €'+r.n,did:'take'})
      return
    }
    if(o.buy!==undefined){const r=crews.buy(uid,o.buy,now);if(good(r)){everyone(w);showCrew(w,id,now,{text:'Peidik on teie: '+r.h.name,did:'buy'})}return}
    if(o.sell===true){const r=crews.sell(uid,now);if(good(r)){everyone(w);showCrew(w,id,now,{text:'Peidik on ära antud: '+r.h.name,did:'sell'})}return}
    // The locker: rounds of the pistol above the starting ones, and grenades, out of the gear record into it and back.
    if(o.store||o.fetch){
      const t=things(o.store||o.fetch),place=crews.get(id).hideout,have=w.gear?.of(c,uid,now)
      if(!place||!atHideout(p,place))return no('far')
      if(!t.rounds&&!t.grenades||!have)return no('locker')
      const sign=o.store?-1:1
      if(o.store&&(have.ammo-bag.rounds<t.rounds||have.grenades<t.grenades))return no('locker')
      if(o.fetch&&have.grenades+t.grenades>grenade.max)return no('locker')
      if(!crews.locker(id,-sign*t.rounds,-sign*t.grenades))return no('locker')
      const g=w.gear.alter(c,uid,g=>({...g,ammo:g.ammo+sign*t.rounds,grenades:g.grenades+sign*t.grenades}),now)
      if(!g){crews.locker(id,sign*t.rounds,sign*t.grenades);return no('locker')}
      show(w,s,p,now,{gear:{rounds:sign*t.rounds,grenades:sign*t.grenades}})
      return showCrew(w,id,now,{},s)
    }
    if(o.job==='start'){
      const place=crews.get(id).hideout,kind=o.kind===undefined?'kast':o.kind
      if(!place||!atHideout(p,place))return no(place?'far':'none')
      const r=w.crewJobs.start(id,place,new Set(ofCrew(w,id).filter(([,q])=>atHideout(q,place)).map(([,q])=>q.uid)).size,now,validJob(kind)?kind:'')
      return typeof r==='string'?show(w,s,p,now,{jobError:r}):showCrew(w,id,now,{did:'job'})
    }
    if(typeof o.job==='string'){
      if(w.leaps?.calm(c.leap,now))return
      if(o.job==='finish'){const place=crews.get(id).hideout;if(!place||!atHideout(p,place))return no('far')}
      const r=w.crewJobs.act(id,p,{do:o.job,i:o.i},now)
      return r==='ok'?jobTo(w,id,{did:o.job,by:p.id}):w.send(s,{crew:{jobError:r}})
    }
  }
}
// Only the job's state to the crew: small, and nothing is read from the database for it.
const jobTo=(w,id,extra={})=>{const job=w.crewJobs.view(id);for(const [t] of ofCrew(w,id))w.send(t,{crew:{job,...extra}})}
// Twice a second: the jobs. One that is done pays everyone who took part, and the till, by the share that was done, under
// the caps of 'crewjob'; half of it done is a deed for the district.
export function crewJobTick(w,now){
  const {crewJobs:run}=w
  if(run.runs.size){
    const players=new Map()
    for(const q of w.peers.values())if(q.crew){if(!players.has(q.crew))players.set(q.crew,[]);players.get(q.crew).push(q)}
    for(const o of run.tick(now,players)){
      if(o.won&&w.crews.get(o.id)){
        const s=o.run,{who,share,d}=o.won,each=wholeEuros(common.pay,share);s.paid=0
        for(const uid of who){
          const st=each&&w.crews.mine(uid)?.crew===o.id&&w.money.earn(uid,each,now,'crewjob')
          if(st){tell(w,uid,st);s.paid=each}
        }
        s.till=w.crews.income(o.id,wholeEuros(common.till,share)*who.length,now,true,jobs[s.kind].name)
        const first=share>=.5&&who.find(u=>w.crews.mine(u)?.crew===o.id),r=first&&w.crews.deed(first,'job',d,now)
        showCrew(w,o.id,now,{...r&&{gain:{d,n:r.gain,kind:'job'}},did:'won'})
        if(r?.turned)everyone(w)
      }else if(o.shot){
        const to=new Set(run.seersOf(o.id))
        for(const [t,q] of w.peers)if(q.crew===o.id||to.has(q.id))w.send(t,{crew:{shot:o.shot,run:run.runs.get(o.id)?.id}})
      }else jobTo(w,o.id,o.dropped?{did:'drop',by:o.dropped===true?undefined:o.dropped}:{})
    }
  }
  const told=run.watch(w.peers.values())
  if(told.length){const at=new Map([...w.peers].map(([s,q])=>[q.id,s]));for(const o of told)if(at.has(o.to))w.send(at.get(o.to),{crew:{seen:o.seen}})}
}
// Every few seconds: the time each crew plays, the day's turn, the members' names.
export function crewTick(w,now,secs=5){
  const seen=new Set()
  for(const p of w.peers.values()){
    if(!p.uid||!p.crew||isAway(p.active,now,w.awayAfter))continue
    w.crews.named(p.uid,p.name,now)
    if(seen.has(p.crew))continue
    seen.add(p.crew)
    const r=w.crews.play(p.crew,secs,now)
    if(!r)continue
    if(r.turned)everyone(w)
    showCrew(w,p.crew,now,r.paid?{text:'Linnaosad tõid kassasse €'+r.paid,did:'day'}:{})
  }
}
export function crewPrune(w,now){
  for(const [uid,l] of asks)if(!l.some(a=>a.until>now))asks.delete(uid)
  for(const [k,t] of blocked)if(t<now)blocked.delete(k)
  for(const [k,t] of w.crewMade)if(t<now)w.crewMade.delete(k)
  for(const id of lines.keys())if(!w.crews.get(id))lines.delete(id)
  w.crewJobs.prune(now)
  if(w.crews.prune(now)){for(const uid of new Set([...w.peers.values()].map(q=>q.uid).filter(Boolean)))mark(w,uid);everyone(w)}
}
export const mayEnter=(w,p,room)=>{const h=hideoutBy(+String(room).slice(6));return !h||!!p.crew&&w.crews?.get(p.crew)?.hideout===h.id}
