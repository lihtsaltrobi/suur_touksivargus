// B2089: homes let out, repaired and sold (server/rent.mjs). {rent:{view:true}} answers with {rent:{view, now}}: the till, the book, where one lives
// and each home as its owner may see it. {rent:{op, key, home, …}}: fix {room,how,price} · list {rent,sure} · rent {rent} · unlist · ask {n,what} ·
// let {n} · answer {ev,way} · end · sale {sure} · sell {offer?,stay,least,sure} · live {to} · take {n}; key: the page's own mark of the act;
// card: a cost the till cannot bear is paid from the account. {rent:{knock:home}}: at the street door of a home one lets: {rent:{in}} with the
// furniture and the tenant; what is settled 'kohal' is settled from there. The answer goes to the sender with did or error, the new
// state also to the identity's other tabs and the purse to every tab. A sale also sends the homes ({estate}) that are left.
import {tell} from './money.mjs'
import {here,leave} from './homelock.mjs'
import {tellPieces} from './pieces.mjs'
import {nearDoor} from '../../public/homelock-rules.js'

const at=new WeakMap() // p -> the let home whose tenant has let them in
const own=p=>{const h=here(p);return h&&!h.guestOf&&!h.show?h.id:''}
const flat=(w,c)=>!!(c.owner&&w.flats?.get(c.owner))
const show=(w,p,c,now,more)=>({rent:{view:w.rents.view(p.uid,now,{flat:flat(w,c),here:own(p)}),now,...more}})
export const rentField={
  rent(m,{s,p,now,c,w}){
    const o=m.rent
    if(!o||typeof o!=='object'||!w.rents||!p.uid)return
    const slot=o.view===true?'nextRentLook':'nextRent'
    if(now<(c[slot]||0))return o.op&&w.send(s,{rent:{error:'Oota hetk'}})
    c[slot]=now+100
    if(o.view===true)return w.send(s,show(w,p,c,now))
    if(o.hurry&&w.testState&&Number.isFinite(o.hurry)){w.rents.hurry(p.uid,Math.min(4e9,Math.max(0,o.hurry)));return w.send(s,show(w,p,c,now))}
    if(typeof o.knock==='string'){
      const q=w.homes.owned(p.uid).includes(o.knock)&&w.rents.tenant(p.uid,o.knock,now)
      if(!q)return w.send(s,show(w,p,c,now,{error:'Siin ei ela praegu kedagi'}))
      if(p.room!=='city'||p.ride||p.seat||p.dead||!nearDoor(o.knock,p.x,p.z))return w.send(s,{rent:{error:'Mine jalgsi selle kodu ukse juurde'}})
      at.set(p,o.knock);return w.send(s,show(w,p,c,now,{in:{id:o.knock,layout:w.homes.view(p.uid).layouts[o.knock]}}))
    }
    if(typeof o.op!=='string')return
    // Nobody sells the room a page of theirs is in; a tenant may be let in from inside.
    if(o.op==='sell')for(const q of w.peers.values())if(q.uid===p.uid&&own(q)===o.home)return w.send(s,show(w,p,c,now,{error:'Tule enne kodust välja'}))
    const visit=p.room==='maakler'&&!here(p)?at.get(p)||'':''
    const r=w.rents.act(p.uid,o.op,o,o.key,now,{flat:flat(w,c),here:own(p),visit})
    if(r.money)tell(w,p.uid,r.money)
    if(r.did==='let')for(const q of [...w.peers.values()])if(q.uid===p.uid&&own(q)===o.home)leave(w,q) // the keys have changed hands: out with everybody
    w.send(s,show(w,p,c,now,{did:r.did,error:r.error,home:r.home,got:r.got,gain:r.gain,event:r.event,way:r.did==='answer'?o.way:undefined,what:o.what,n:o.n,to:r.to}))
    if(!r.did)return
    if(r.did==='sell'){const v={estate:w.homes.view(p.uid)};for(const [t,q] of w.peers)if(q.uid===p.uid)w.send(t,v);if(w.pieces)tellPieces(w,p,s,{},now)}
    for(const [t,q] of w.peers)if(t!==s&&q.uid===p.uid)w.send(t,show(w,q,w.connOf?.(q)||{},now))
  }
}
// The owners in the game hear of it when a tenant wants them or has moved out.
export function rentTick(w,now){
  const seen=new Map()
  for(const [s,p] of w.peers){
    if(!p.uid)continue
    if(!seen.has(p.uid))seen.set(p.uid,w.rents.news(p.uid,now))
    const news=seen.get(p.uid);if(news)w.send(s,show(w,p,w.connOf?.(p)||{},now,{news:news.what,home:news.home}))
  }
}
