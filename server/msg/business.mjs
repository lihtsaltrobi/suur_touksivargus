// B2086: a business of one's own (server/business.mjs). {firm:{view:true}} answers with {firm:{view, firms}}: the state (null: none)
// and a few names for the board at the hall. {firm:{op, key, …}}: buy {name,colour,sign,price,card} · look {name,colour,sign} ·
// go {place} · end · pick {i} · van · fix {how} · more · wake · put {n} · take {n} · close {least}; key: the page's own mark of the
// act. The answer goes to the sender with did or error, the new state also to the identity's other tabs and the purse to every tab.
import {tell} from './money.mjs'

const show=(w,p,now,more)=>({firm:{view:w.firms.view(p.uid,now),firms:w.firms.list(),now,...more}})
export const business={
  firm(m,{s,p,now,c,w}){
    const o=m.firm,{firms}=w
    if(!o||typeof o!=='object'||!firms||!p.uid)return
    const slot=o.view===true?'nextFirmLook':'nextFirm'
    if(now<(c[slot]||0))return o.op&&w.send(s,{firm:{error:'Oota hetk'}})
    c[slot]=now+100
    if(o.view===true)return w.send(s,show(w,p,now))
    if(o.hurry&&w.testState&&Number.isFinite(o.hurry)){firms.hurry(p.uid,Math.min(4e8,Math.max(0,o.hurry)));return w.send(s,show(w,p,now))}
    if(typeof o.op!=='string')return
    const r=o.op==='buy'?firms.buy(p.uid,p,o,o.key,now):o.op==='look'?firms.look(p.uid,o,now):firms.act(p.uid,p,o.op,o,o.key,now)
    if(r.money)tell(w,p.uid,r.money)
    w.send(s,show(w,p,now,{did:r.did,error:r.error,left:r.left,got:r.got,n:r.n}))
    if(r.did)for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,show(w,q,now))
  }
}
// The owners in the game hear of it when the batteries are empty, the scooters were towed or the hall was shut.
export function businessTick(w,now){
  const seen=new Map()
  for(const [s,p] of w.peers){
    if(!p.uid)continue
    if(!seen.has(p.uid))seen.set(p.uid,w.firms.news(p.uid,now))
    const news=seen.get(p.uid);if(news)w.send(s,show(w,p,now,{news}))
  }
}
