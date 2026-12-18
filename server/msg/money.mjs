// B1496: the purse (server/money.mjs, public/purse.js). After its identity (who) a tab says hello with
// its tab id and, once, what this browser kept before; then it sends sequenced changes. Every answer
// carries the identity's cash, account and revision and the tab's last applied seq (ack); the other
// tabs of the same identity get the same state with their own ack.
import {legacyOf,validTab} from '../money.mjs'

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
      return
    }
    if(!s.money)return
    const tab=s.money.tab
    let r
    if(o.bank&&typeof o.bank==='object'){
      c.credits-=1
      const at=b=>p.room==='city'&&Math.hypot(p.x-b.x,p.z-b.z)<=reach
      r=money.bank(p.uid,tab,o.seq,o.bank,now,at)
    }else r=money.change(p.uid,tab,o.seq,o.d,now,{clamp:o.clamp===true})
    if(!r)return
    w.send(s,{money:{...r.state,ack:r.ack,result:r.result&&{seq:o.seq,...r.result}}})
    if(!r.again&&r.result?.ok)tell(w,p.uid,r.state,s)
  }
}
// The same identity's other tabs, each with its own ack.
export function tell(w,uid,state,skip){
  if(!state)return
  for(const [t,q] of w.peers)if(t!==skip&&t.money&&q.uid===uid)w.send(t,{money:{...state,ack:w.money.ack(uid,t.money.tab)}})
}
