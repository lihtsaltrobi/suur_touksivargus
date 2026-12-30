// B2104: the zoo's till, boards and bucket on the server (public/zoo-rules.js: the rules, zoo-place.js: where). The page asks; here the
// player's own place and the town's clock are looked at. In the graffiti database file: for each identity until when the ticket is good,
// which boards have been read, and how far the hunt for the bucket is on which city day.
import {DatabaseSync} from 'node:sqlite'
import {migrate} from './migrate.mjs'
import {enclosures,enclosure,base,inside} from '../public/zoo-place.js'
import * as R from '../public/zoo-rules.js'

export function zooBook(path=':memory:'){
  const db=new DatabaseSync(path)
  db.exec('PRAGMA busy_timeout=2000')
  migrate(db,'zoo',[`CREATE TABLE IF NOT EXISTS zoo(who TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(who,what)) WITHOUT ROWID`])
  const all=db.prepare('SELECT what,at FROM zoo WHERE who=?'),put=db.prepare('INSERT INTO zoo(who,what,at) VALUES (?,?,?) ON CONFLICT(who,what) DO UPDATE SET at=excluded.at')
  return {
    read:who=>Object.fromEntries(all.all(who).map(r=>[r.what,r.at])),
    write:(who,what,at)=>{put.run(who,what,at)},
    close:()=>db.close()
  }
}
// here(now): nowAt() of fish-rules.js. money: {fee(who,n,now,reason), once(who,key,n,now,reason)}. open: a DEBUG or test server.
export function zooDesk({store,here,money,open=false}){
  let set=null // the checks' clock: {shift: city minutes on, season}
  const clock=now=>({T:R.minutesAt(now)+(set?.shift||0),season:set?.season||here(now).season})
  // The hunt is today's or there is none.
  const hunt=(has,T)=>{const d=R.dayOf(T);return has['bucket-back']===d?'back':has['bucket-found']===d?'found':has['bucket-asked']===d?'asked':'none'}
  function view(p,now){
    const has=store.read(p.uid),{T,season}=clock(now)
    return {ticket:has.ticket>now?has.ticket:0,signs:enclosures.map(q=>q.id).filter(id=>has['sign:'+id]),bucket:hunt(has,T),day:R.dayOf(T),shift:set?.shift||0,...set&&{season}}
  }
  function act(p,o,now){
    const {T,season}=clock(now),has=store.read(p.uid),at=(q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<r
    if(p.room!=='city')return null
    if(o.o==='ticket'){
      if(has.ticket>now)return {error:'Sul on pilet juba olemas'}
      const desk=R.nearTill(p.x,p.z)
      if(!desk&&!inside(p.x,p.z))return {error:'Pileti saab värava juurest'}
      if(desk&&!R.isOpen(T,season))return {error:'Kassa avatakse kell '+R.hours(season)[0]}
      const cost=desk?R.ticket.price:R.ticket.late,state=money.fee(p.uid,cost,now,'zoo-ticket')
      if(!state)return {error:'Pilet maksab €'+cost}
      store.write(p.uid,'ticket',now+R.ticket.lasts);return {got:'ticket',cost,state}
    }
    if(o.o==='sign'){
      const q=enclosure(o.id)
      if(!q||!at(q.sign,9)||has['sign:'+q.id])return null
      store.write(p.uid,'sign:'+q.id,now)
      const n=enclosures.filter(e=>e===q||has['sign:'+e.id]).length,paid=n===enclosures.length?money.once(p.uid,'zoo-signs',R.reward.signs,now,'zoo'):null
      return {got:'sign',id:q.id,n,of:enclosures.length,...paid&&!paid.again&&{pay:paid.n,state:paid.state}}
    }
    const step=hunt(has,T),day=R.dayOf(T)
    if(o.o==='ask')return step==='none'&&at(base,14)&&R.taimoIn(T)?(store.write(p.uid,'bucket-asked',day),{got:'asked'}):null
    // With the thief: the right food for the bucket.
    if(o.o==='swap'){
      const id=R.thief(T)
      if(step!=='asked'||!at(enclosure(id).sign,9))return null
      if(o.menu!==R.main(enclosure(id)).menu)return {got:'wrong'}
      store.write(p.uid,'bucket-found',day);return {got:'found'}
    }
    if(o.o==='back'){
      if(step!=='found'||!at(base,14))return null
      const paid=money.once(p.uid,'zoo-bucket:'+day,R.reward.bucket,now,'zoo')
      if(!paid)return {error:'Kassa on hetkel kinni, proovi uuesti'}
      store.write(p.uid,'bucket-back',day);return {got:'back',pay:paid.n,state:paid.state}
    }
    return null
  }
  return {view,act,clock,
    // The hour and the season for a check, on an open server only. Everybody's page is told the same clock.
    wish(o,now){
      if(!open||!Number.isFinite(o.h)||!['spring','summer','autumn','winter'].includes(o.season))return false
      const T=R.minutesAt(now);set={shift:((o.h*60-R.timeOf(T))%1440+1440)%1440+1440*Math.max(0,Math.min(30,o.days|0)),season:o.season};return true
    }}
}
