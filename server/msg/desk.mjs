// B1566: the Industry62 desk work (server/desk.mjs). {desk:{hello:true, done}} gives the identity's progress (done: the
// hand-written tickets this browser had finished, counted once for a new identity); {desk:{next:true}} a ticket;
// {desk:{answer:{id, choice}}} the answer; {desk:{ai:'start'|'stop'}} and {desk:{ai:{pick:1..4}}} Koodiabi 3000.
// A ticket, an answer, the AI's start and its question need the player at a desk upstairs, by the server's own copy of
// the position. The server pays itself (money.earn with the purse's caps); no amount in a packet counts. Answers go to
// the sender, the AI's news (deskTick) to every tab of the identity.
import {tell} from './money.mjs'
import {storyDid} from './story.mjs'
import {worked} from './tookassa.mjs'
import {desks} from '../../public/desk-rules.js'
import {spot} from '../../public/venues.js'
import {upstairs} from '../../public/office-rules.js'

const chairs=desks.map(spot),reach=1.1+2 // the desk prompt's reach plus lag
export const atDesk=p=>p.room==='city'&&upstairs(p.y)&&chairs.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<=reach)
const far='Mine Industry62 arvuti taha'
export const desk={
  desk(m,{s,p,now,c,w}){
    const o=m.desk,{work}=w
    if(!o||typeof o!=='object'||!work)return
    if(now<(c.nextDesk||0))return
    c.nextDesk=now+250
    if(!p.uid)return // who comes first
    const reply=(extra={})=>w.send(s,{desk:{...work.state(p.uid,now),...extra}})
    if(o.hello===true){work.hello(p.uid,o.done,now);return reply({hello:true,boss:w.standup?.remark(p.uid,now)||undefined})}
    if(o.ai==='stop')return reply(work.recall(p.uid))
    if(w.testClock&&o.test==='ai'){work.hurry(p.uid);return deskTick(w,now)} // a test server need not wait 2 min a ticket
    if(!atDesk(p))return reply({error:far})
    if(o.next===true)return reply({error:work.next(p.uid,now)||undefined})
    if(o.answer&&typeof o.answer==='object'){
      const r=work.answer(p.uid,o.answer.id,o.answer.choice,now)
      if(typeof r==='string')return reply({error:r})
      if(r.money)tell(w,p.uid,r.money)
      if(r.ok)storyDid(w,s,p,'office',now) // B1585: the story's last chapter
      if(r.ok)worked(w,p,'desk',now) // B1698
      return reply({result:{id:String(o.answer.id),ok:r.ok,paid:r.paid,results:r.results,up:r.up}})
    }
    if(o.ai==='start')return reply(work.delegate(p.uid,now))
    if(o.ai&&typeof o.ai==='object')return reply(work.pick(p.uid,o.ai.pick,now))
  }
}
// Every few seconds: the AI's tickets for each identity online; the news goes to all its tabs, the pay to its purse.
export function deskTick(w,now){
  const done=new Set()
  for(const q of w.peers.values()){
    if(!q.uid||done.has(q.uid))continue
    done.add(q.uid)
    const r=w.work.step(q.uid,now)
    if(!r)continue
    if(r.money)tell(w,q.uid,r.money)
    const state=w.work.state(q.uid,now)
    for(const [t,x] of w.peers)if(x.uid===q.uid)w.send(t,{desk:{...state,events:r.events}})
  }
}
