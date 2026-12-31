// B1503: the 🤝 Sõbrad app (server/friends.mjs). {friends:{}} asks for the view; {friends:{ride:{friend,to}}},
// {friends:{perk:id}} and {friends:{vote:true|false}} act (the vote's outcome comes back as cast, beside the view's voted). Only these fields are read: a sum, a seat or a result in
// the packet is ignored. Money moves through the purse here, and the vote is a story in Tõuksi Tõde under the
// server's own name for the player. The answer goes to the sender only.
import {tell} from './money.mjs'
import {billOf,friendOf} from '../../public/friends-rules.js'

// B2248: the bills that are over: the thanks go to the purse, the count to the player's tabs.
export function friendTick(w,now){
  for(const e of w.pals?.tick(now)||[]){
    if(e.state)tell(w,e.who,e.state)
    for(const [s,q] of w.peers)if(q.uid===e.who)w.send(s,{friends:{...w.pals.view(q,now),count:e.last}})
  }
}
export const friends={
  friends(m,{s,p,now,c,w}){
    const o=m.friends,{pals}=w
    if(!o||typeof o!=='object'||!pals)return
    const acting=o.ride!==undefined||o.perk!==undefined||o.vote!==undefined
    const answer=extra=>w.send(s,{friends:{...pals.view(p,now),...extra}})
    if(!acting){
      // A test server may seat the player ('mp', 'minister'), unseat him (null) or go back to the election ('election').
      if(w.testClock&&o.test&&typeof o.test==='object'&&'office' in o.test)pals.force(p,o.test.office==='election'?undefined:o.test.office)
      return answer({})
    }
    if(now<(c.nextFriends||0))return answer({error:'Too fast'})
    c.nextFriends=now+300
    if(o.ride!==undefined){
      const r=o.ride&&typeof o.ride==='object'?pals.ride(p,o.ride.friend,o.ride.to,now):'Bad request'
      return answer(typeof r==='string'?{error:r}:{ride:r})
    }
    if(o.perk!==undefined){
      const r=pals.perk(p,o.perk,now)
      if(typeof r==='string')return answer({error:r})
      if(r.state)tell(w,p.uid,r.state)
      // B2124: nobody after one: the friend loses a paper of the file instead.
      if(r.perk==='wanted'&&!(w.wanted?.level(p,now).lv>0))w.records?.favour(p.uid,now)
      if(r.perk==='wanted')w.wanted?.guard(()=>w.wanted.forgive(p,now)) // B1628: the favour takes the server's star off too
      return answer({perk:{perk:r.perk,friend:r.friend,paid:r.paid}})
    }
    const r=pals.vote(p,o.vote,now)
    if(typeof r==='string')return answer({error:r})
    if(r.state)tell(w,p.uid,r.state)
    // B1520: the server judged the vote, so it is news (a vote is once a game day per player).
    const friend=r.pleased.map(id=>friendOf(id).name)[0]||''
    w.news?.('bill',{key:p.uid,by:p.name,title:billOf(now).title,yes:r.yes,friend})
    answer({cast:{bill:r.bill,yes:r.yes,pleased:r.pleased,offended:r.offended,paid:r.paid,...r.waits!==undefined&&{waits:r.waits}}})
  }
}
