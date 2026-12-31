// B2317: the bank's deals (server/deals.mjs, public/deal-rules.js). {deals:{view:true}} | {deals:{op:'take',firm}} | {deals:{op:'agree',id,n,who,how,cap}} |
// {deals:{op:'answer',id,n,who,a}} | {deals:{op:'quit',id,n}}. The sender hears {deals:{view, op, ok?, error?, say?, good?, over?}}, the identity's other
// tabs {deals:{view}}, and the purse goes to every tab.
import {tell} from './money.mjs'

const others=(w,uid,s,now)=>{const m={deals:{view:w.deals.view(uid,now)}};for(const [t,q] of w.peers)if(t!==s&&q.uid===uid&&!q.stale)w.send(t,m)}
export const dealsField={
  deals(m,{s,p,now,c,w}){
    const o=m.deals
    if(!o||typeof o!=='object'||!w.deals||!p.uid||p.stale)return
    const slot=o.view===true?'nextDealLook':'nextDeal'
    if(now<(c[slot]||0))return o.op&&w.send(s,{deals:{op:String(o.op).slice(0,9),error:'Oota hetk'}})
    c[slot]=now+150
    if(o.view===true)return w.send(s,{deals:{view:w.deals.view(p.uid,now)}})
    if(o.test&&w.testState&&typeof o.test==='object'){w.deals.test(p.uid,{ms:Math.max(0,+o.test.ms||0),luck:o.test.luck});return w.send(s,{deals:{view:w.deals.view(p.uid,now)}})}
    if(typeof o.op!=='string')return
    if(o.op!=='quit'&&o.op!=='take'&&w.leaps?.calm(c.leap,now))return w.send(s,{deals:{op:o.op.slice(0,9),error:'Oota hetk'}})
    const {money,...told}=w.deals.act(p.uid,p,o,now)
    if(money)tell(w,p.uid,money)
    w.send(s,{deals:{op:o.op.slice(0,9),...told,view:w.deals.view(p.uid,now)}})
    if(told.ok)others(w,p.uid,s,now)
  }
}
export function dealsTick(w,now){for(const r of w.deals?.tick(now)||[]){tell(w,r.who,r.money);others(w,r.who,null,now)}}
