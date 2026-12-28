// B1496: the purse (server/money.mjs, public/purse.js). After its identity (who) a tab says hello with
// its tab id and, once, what this browser kept before; then it sends sequenced changes. Every answer
// carries the identity's cash, account and revision and the tab's last applied seq (ack); the other
// tabs of the same identity get the same state with their own ack.
import {legacyOf,validTab} from '../money.mjs'
import {coach} from '../../public/powers-rules.js'
import {atmNear} from '../atms.mjs'
import {feeOf} from '../../public/knockout-rules.js'
import {perkCost} from '../../public/crew-rules.js'
import {notesTo} from './invest.mjs'
import {worked,paidWork} from './tookassa.mjs'

const reach=3.2+3 // the bank prompt's reach plus lag
export const purse={
  money(m,{s,p,now,c,w}){
    const o=m.money
    if(!o||typeof o!=='object')return
    c.credits-=1
    if(!p.uid)return // who comes first
    const {money}=w
    if(o.hello&&typeof o.hello==='object'){
      if(!validTab(o.hello.tab))return
      s.money={tab:o.hello.tab}
      const r=money.open(p.uid,o.hello.tab,now,legacyOf(o.hello.legacy),c.made.may)
      w.send(s,{money:{...r.state,ack:r.ack,hello:true,migrated:r.migrated}})
      notesTo(w,s,p.uid) // B2037
      return
    }
    if(!s.money)return
    // B1596: Inkasso-Ilmar reached this player (inkasso.js). The server decides whether he takes anything now.
    if(o.caught===true){
      if(now<(c.nextDun||0))return
      c.nextDun=now+2000
      return visit(w,p,w.money.dun(p.uid,now,'caught'),'caught')
    }
    // A test server's loan clock moves on (the browser check's overdue loan).
    if(w.testClock&&Number.isFinite(o.test?.loan))return tell(w,p.uid,money.hurry(p.uid,Math.min(o.test.loan,7*864e5),now))
    const tab=s.money.tab
    let r
    if(o.bank&&typeof o.bank==='object'){
      c.credits-=1
      // B1909: at a branch, or at a cash machine of that bank (guest: only a machine; a branch serves its own customers).
      const guest=b=>p.room==='city'&&atmNear(b.id,p.x,p.z,reach),at=b=>p.room==='city'&&Math.hypot(p.x-b.x,p.z-b.z)<=reach||guest(b)
      r=money.bank(p.uid,tab,o.seq,o.bank,now,at,guest)
    }else if(o.respawn===true){
      // B1656: the knockout's fee, decided here. B1698: none with health insurance, by the server's own record.
      // B913: less for a member of the gang that holds Nõmme.
      r=money.respawn(p.uid,tab,o.seq,now,perkCost(!!w.crews?.perk(p.uid,'ambulance'),'ambulance',feeOf(w.tookassa?.cover(p.uid,now))))
    }else{
      // B1631: shadow, a page's poker cash-out against the stack of its seat on the room's table (server/poker.mjs).
      if(o.why==='poker'&&w.poker&&!(money.ack(p.uid,tab)>=o.seq))w.poker.guard(()=>w.poker.cashOut(p,o.d,w.room('poker').values.g))
      // B1633: a minigame's prize a page paid itself, against the one the server worked out (server/minigames.mjs).
      if(w.games&&o.d>0&&!(money.ack(p.uid,tab)>=o.seq))w.games.guard(()=>w.games.earned(p,o.why,o.d,now))
      r=money.change(p.uid,tab,o.seq,o.d,now,{clamp:o.clamp===true,why:o.why,card:o.card===true})
    }
    if(!r)return
    w.send(s,{money:{...r.state,ack:r.ack,result:r.result&&{seq:o.seq,...r.result}}})
    if(!r.again&&r.result?.ok)tell(w,p.uid,r.state,s)
    // B1698: a finished run of a board job.
    if(!r.again&&r.result?.ok&&o.d>0&&paidWork.includes(o.why))worked(w,p,o.why,now)
    // B1627: Kilbinahk bought from Treener Välk (powers.js) at its price: the server's damage takes it into account.
    if(!r.again&&r.result?.ok&&typeof o.why==='string'&&o.why.startsWith('power-')&&o.d===-coach.price)w.health?.power(p,o.why.slice(6),now)
  }
}
// The same identity's other tabs, each with its own ack.
export function tell(w,uid,state,skip){
  if(!state)return
  for(const [t,q] of w.peers)if(t!==skip&&t.money&&q.uid===uid)w.send(t,{money:{...state,ack:w.money.ack(uid,t.money.tab)}})
}
// B1596: a visit of Võlakotkas OÜ goes to every tab of the debtor with what he took; the first visit of a loan
// that takes anything is a story in Tõuksi Tõde (the server saw it), a few seconds later so the debtor first reads
// what he took (w.newsDelay: 0 in the node tests).
export function visit(w,p,r,how){
  if(!r)return
  tell(w,p.uid,{...r.state,dun:{...r.dun,how}})
  const got=r.dun.cash+r.dun.account,uid=p.uid,name=p.name
  if(!(got>0)||!w.news)return
  const story=()=>w.news('debt',{key:uid,by:name,n:got,once:'debt:'+uid+':'+r.dun.from}),delay=w.newsDelay??4000
  if(delay>0)setTimeout(story,delay).unref?.();else story()
}
// The server's own round: an overdue debtor who is online gets a visit every lending.selfGap even if he never catches them.
export function dunRound(w,now){
  const done=new Set()
  for(const [s,p] of w.peers){
    if(!s.money||!p.uid||done.has(p.uid))continue
    done.add(p.uid)
    visit(w,p,w.money.dun(p.uid,now,'self'),'self')
  }
}
