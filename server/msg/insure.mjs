// B886: {insure:{offer:id}} offers insurance to the owner of shop id; the player must be inside that very shop: in its
// separate room, or in the city within 20 m of its door, where its room is built behind the door (B1529 interiors). {insure:{look:id}} tells the shop's state, {insure:{view:true}} the player's list.
// A test server also takes {insure:{offer:id,test:true}} (the owner says yes) and {insure:{test:{days:n}}}.
import {tell} from './money.mjs'
import {crewDeed} from './crew.mjs'

export const insureField={
  insure(m,{s,p,now,c,w}){
    const o=m.insure,{insured,testClock}=w
    if(!o||typeof o!=='object'||!insured||!p.uid)return
    // Offers and test hooks once in 400 ms, looks once in 150 ms, each on its own.
    const write=o.offer!==undefined||o.test!==undefined,gate=write?'nextInsure':'nextInsureLook'
    if(now<(c[gate]||0))return
    c[gate]=now+(write?400:150)
    const inside=id=>(typeof id==='number'||typeof id==='string')&&(p.room==='place-'+id||p.room==='city'&&insured.near(id,p.x,p.z))
    if(o.offer!==undefined){
      if(!inside(o.offer))return w.send(s,{insure:{error:'Mine poodi sisse'}})
      const r=insured.offer(p.uid,o.offer,now,!!testClock&&o.test===true)
      if(r.result==='yes'||r.result==='renewed'||r.result==='calmed'){const at=insured.placeOf?.(o.offer);crewDeed(w,p,'insure',now,at?.x,at?.z)} // B1740
      return w.send(s,{insure:{...r,view:insured.view(p.uid,now),here:insured.here(p.uid,o.offer,now)}})
    }
    if(o.look!==undefined&&inside(o.look))return w.send(s,{insure:{here:insured.here(p.uid,o.look,now)}})
    if(o.view===true)return w.send(s,{insure:{view:insured.view(p.uid,now)}})
    if(testClock&&Number.isInteger(o.test?.days)){insured.age(p.uid,o.test.days);insureTick(w,now)}
  }
}
// Every few seconds: pay what is due, tell the purse and the player's tabs. stops: the shops that have stopped paying (B2248).
export function insureTick(w,now){
  for(const e of w.insured?.tick(now)||[]){
    if(e.state)tell(w,e.who,e.state)
    for(const [t,q] of w.peers)if(q.uid===e.who)w.send(t,{insure:{...e.state&&{paid:{sum:e.sum,n:e.n}},...e.stops.length&&{stops:e.stops},view:w.insured.view(e.who,now)}})
  }
}
