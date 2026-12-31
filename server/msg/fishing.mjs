// B1943: {fish:{o:'cast', at:[x,z] | r}}, {o:'strike'}, {o:'land'}, {o:'lost', how}, {o:'drop'} and {o:'book'}: fishing
// (server/fishing.mjs judges it and pays by its own purse). The angler alone hears the answer; the others near by get
// {fish:{by, cast | over | fight | got}} for what they see. While a fish fights the page tells where it is, {o:'at', q:[x, z,
// strain]}, a few times a second. A test or DEBUG server takes {o:'wish', name, kg} for the next cast.
import {tell} from './money.mjs'

const near=130
export const fishing={
  fish(m,{s,p,now,c,w}){
    const o=m.fish,{fishery}=w
    if(!o||typeof o!=='object'||!fishery||!p.uid)return
    const others=q=>{for(const [t,u] of w.peers)if(t!==s&&u.room==='city'&&Math.hypot(u.x-p.x,u.z-p.z)<near)w.send(t,{fish:{by:p.id,...q}})}
    if(o.o==='at'){
      if(!fishery.line(p.uid)?.hooked||now<(c.nextFishAt||0)||!Array.isArray(o.q)||o.q.length!==3||!o.q.every(Number.isFinite)||Math.hypot(o.q[0]-p.x,o.q[1]-p.z)>45)return
      c.nextFishAt=now+180
      return others({fight:o.q.map(v=>Math.round(v*100)/100)})
    }
    // Two words of a page that hung for a moment come together: four a second, a few at once.
    const next=Math.max(now,c.nextFish||0)+250
    if(next>now+1500)return
    c.nextFish=next
    const say=r=>w.send(s,{fish:r})
    if(o.o==='book')return say({book:fishery.book(p.uid)})
    if(o.o==='wish')return fishery.wish(p.uid,o)
    if(o.o==='drop'||o.o==='lost'){if(fishery.drop(p.uid))others({over:1});return}
    if(!['cast','strike','land'].includes(o.o)||w.leaps?.calm(c.leap,now))return // B1369: not straight after a jump
    const r=o.o==='cast'?fishery.cast(p,o,now):fishery[o.o](p,now)
    if(r.cast)others({cast:{x:r.cast.x,z:r.cast.z,bite:r.cast.bite,ice:r.cast.ice}})
    if(r.lost)others({over:1})
    if(r.got){
      const g=r.got
      const kept=g.pay?w.goods?.take?.(p.uid,'kala',g.pay,now,'fishing'):null // B2255: kept for the market instead of sold at once
      if(kept!=null){g.kept=kept;g.pay=0}
      if(g.pay){const state=w.money.earn(p.uid,g.pay,now,'fishing');if(state)tell(w,p.uid,state);else g.pay=0}
      others({over:1,got:{name:g.name,kg:g.kg,cm:g.cm,...g.back&&{back:1}}})
      // B2105: the book of fish (server/nature.mjs) has every fish, those let go too.
      const saw=g.kg&&w.nature?.note(p,'fish',g.name,now)
      if(saw){const {state,...told}=saw;if(saw.first)g.kinds=[saw.many,saw.of];w.send(s,{nature:{saw:told}})}
      if(r.count&&w.scores){const b=w.scores.put('kala',p.uid,p.name,g.kg,now);if(b.first){g.table=true;w.all({scores:{firsts:w.scores.firsts()}})}}
    }
    if(Object.keys(r).length)say({...r,count:undefined})
  }
}
