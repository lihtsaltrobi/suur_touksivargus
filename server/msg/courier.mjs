// B1945: {courier:{look|take|pick|second|give|drop:true}}: the courier job (server/courier.mjs). The answer carries the run
// as the server has it: {courier:{run, next, did, say, error, hurt, paid, saved, state, words}}; courierTick sends what
// happened on the way. No time, place or sum in a packet counts. A page from before B1945 never asks and pays itself as
// it did, within the caps of 'parcel' (public/earn-rules.js), which both share. A DEBUG server
// takes {test:{event,fragile,turn}} for the next pick-up.
import {tell} from './money.mjs'
import {worked} from './tookassa.mjs'
import {crewDeed} from './crew.mjs'

const act=['pick','second','give','drop']
export const courier={
  courier(m,{s,p,now,c,w}){
    const o=m.courier,{parcels}=w
    if(!o||typeof o!=='object'||!parcels||!p.uid)return
    c.credits-=1
    // Four a second, a few at once: two words of a page that hung for a moment come together.
    const next=Math.max(now,c.nextCourier||0)+250
    if(next>now+1500)return
    c.nextCourier=next
    s.courier=true
    const answer=r=>{
      if(r.money)tell(w,p.uid,r.money)
      say(w,p.uid,{...r,money:undefined},now)
    }
    if(o.test)return parcels.wish(p,o.test,now)
    if(o.look===true)return answer({})
    if(o.take===true)return void parcels.take(p,now).then(answer)
    const what=act.find(k=>o[k]===true)
    if(!what)return
    if(what!=='drop'&&w.leaps?.calm(c.leap,now))return answer({error:'Oota hetk'}) // B1369: not straight after a jump
    const r=parcels[what](p,now)
    answer(r)
    if(r.did==='give'){worked(w,p,'courier',now);crewDeed(w,p,'parcel',now)} // B1698, B1740
  }
}
function say(w,uid,o,now){
  for(const [t,q] of w.peers)if(t.courier&&q.uid===uid)w.send(t,{courier:{...o,uid:undefined,run:w.parcels.view(uid),next:w.parcels.next(uid,q,now)}})
}
export function courierTick(w,now){
  // The tab the player moves is the one that counts.
  const find=uid=>{let best;for(const q of w.peers.values())if(q.uid===uid&&(!best||q.active>best.active))best=q;return best}
  for(const o of w.parcels.tick(now,find))say(w,o.uid,o,now)
}
