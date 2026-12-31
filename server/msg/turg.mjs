// B2324: {turg:{look: true | buy: [good, n] | sell: [good, n] | room: id | hide: [good, n] | fetch: true | answer: how}}: the smugglers'
// markets (server/turg.mjs). Every answer has {turg:{me: what the player has and sees, did…, error}}; the purse goes to all their tabs.
import {tell} from './money.mjs'
import {isCar} from '../../public/crew-move-rules.js'
import {dealBy} from '../../public/fame-effects.js' // B2119
const rides=w=>w.room('city').values
// The car whose boot is at hand: the one that holds their goods if it is near, else the nearest.
function carBy(w,p){
  let best=null,d=9;const mine=w.turg.of(p.uid).boot?.id
  for(const [k,v] of Object.entries(rides(w)))if(k.startsWith('ride:')&&v&&isCar(v.type)){const l=v.owner===p.id&&p.ride?0:Math.hypot(v.x-p.x,v.z-p.z);if(l<9&&String(v.id)===mine){best=v;break}if(l<d){d=l;best=v}}
  return best&&{id:String(best.id),type:best.type}
}
export const turg={
  turg(m,{s,p,now,c,w}){
    const o=m.turg,t=w.turg;if(!o||typeof o!=='object'||!t||!p.uid)return
    if(w.testState&&o.test&&typeof o.test==='object'){t.set(p.uid,o.test);return w.send(s,{turg:{me:t.view(p,now,carBy(w,p))}})}
    c.turg=Math.min(12,(c.turg??12)+(now-(c.turgAt||now))/200);c.turgAt=now;if(c.turg<1)return;c.turg--
    const car=carBy(w,p),two=q=>Array.isArray(q)&&typeof q[0]==='string'&&Number.isFinite(q[1])
    const r=o.look===true?{}:two(o.buy)?t.buy(p,...o.buy,now,w.money,car):two(o.sell)?t.sell(p,...o.sell,now,w.money,car,w.fame?dealBy(w.fame.near(p,now)):1):typeof o.room==='string'?t.room(p,o.room,now,w.money):
      two(o.hide)?t.hide(p,...o.hide):o.fetch===true?t.fetch(p):typeof o.answer==='string'?t.answer(p,o.answer,now,w.money):null
    if(!r)return
    const {state,...told}=r;if(state)tell(w,p.uid,state)
    w.send(s,{turg:{...told,me:t.view(p,now,car)}})
  }
}
export function turgTick(w,now){
  const ids=new Set(Object.entries(rides(w)).flatMap(([k,v])=>k.startsWith('ride:')&&v?[String(v.id)]:[]))
  for(const p of w.peers.values())if(p.ride&&p.uid&&w.turg.of)for(const v of Object.values(rides(w)))if(v?.owner===p.id&&v.id!==undefined)ids.add(String(v.id))
  for(const {who,...told} of w.turg.tick(now,[...w.peers.values()].filter(q=>q.room==='city'),ids))for(const [s,q] of w.peers)if(q.uid===who)w.send(s,{turg:{...told,me:w.turg.view(q,now,carBy(w,q))}})
}
