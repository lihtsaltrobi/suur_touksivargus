// B2075: bought furniture (server/pieces.mjs, public/home-store.js). {pieces:{view:<home>}} answers with the player's store room and
// what of theirs stands in that home; {pieces:{buy:{item,key,price,card?}}} buys one (key: the page's mark of this purchase, so a
// message sent twice buys once; price: what the player saw); {pieces:{sell:{id,least}}} gives one back from the store room;
// {pieces:{set:{items:{item: n},key,price,card?}}} buys many at once, all or none (B2076: a room in a style; answered {set:[id…], key}), and
// {pieces:{sell:{ids:[…],least}}} gives many back at once;
// {pieces:{hold:{item: n}}} says what stands in the self-built house, whose furniture this browser keeps itself.
// Answers {pieces:{free:[[id,item,paid,at]…], now, home?, placed?, bought?|sold?|error?, key?}}: what was done to the sender, the
// store room to all of the player's pages. From inside a home only (the rooms 'home' and 'maakler').
import {tell} from './money.mjs'
import {placeOf,flatPlace,builtPlace} from '../pieces.mjs'
import {homeRooms,korter,validHome} from '../../public/homelock-rules.js'
import {priceOf,mostPieces} from '../../public/plugins/home/price-rules.js'

export const built='oma'
const placeName=(w,p,c,id)=>id===korter?c.owner&&flatPlace(c.owner):id===built?builtPlace(p.uid):validHome(id)&&w.homes?.owned(p.uid).includes(id)?placeOf(p.uid,id):null
const room=(w,uid,now)=>({free:w.pieces.free(uid).map(r=>[r.id,r.item,r.paid,r.at]),count:w.pieces.count(uid),now})
// The store room to every page of the player; more goes to the page s alone.
export function tellPieces(w,p,s,more={},now=Date.now()){
  if(!w.pieces||!p.uid)return
  const v=room(w,p.uid,now)
  for(const [t,q] of w.peers)if(q.uid===p.uid&&t!==s)w.send(t,{pieces:v})
  if(s)w.send(s,{pieces:{...v,...more}})
}
// After a home's furniture was kept, or refused (r of the store's save): the page learns where the player's pieces are now.
export function savedPieces(w,{s,p,c,now},id,r,layout){
  const place=w.pieces&&p.uid&&placeName(w,p,c,id);if(!place)return
  if(r.lack)return tellPieces(w,p,s,{home:id,placed:w.pieces.placed(place),refused:layout()},now)
  if(r.moved)tellPieces(w,p,s,{home:id,placed:w.pieces.placed(place),kept:true},now)
}
export const pieces={
  pieces(m,{s,p,now,c,w}){
    const o=m.pieces
    if(!o||typeof o!=='object'||!w.pieces)return
    c.credits-=1
    if(!p.uid)return
    const no=(error,more={})=>w.send(s,{pieces:{...room(w,p.uid,now),error,...more}})
    if(typeof o.view==='string'){
      const place=o.view.length<=40&&placeName(w,p,c,o.view)
      return w.send(s,{pieces:{...room(w,p.uid,now),...place?{home:o.view,placed:w.pieces.placed(place)}:{}}})
    }
    if(!homeRooms.includes(p.room))return no('Mine enne koju',{key:o.buy?.key||o.set?.key})
    if(o.buy&&typeof o.buy==='object'){
      const {item,key,price,card}=o.buy
      const r=w.pieces.buy(p.uid,typeof item==='string'?item:'',key,price,now,card===true)
      if(r.error)return no(r.error,{key:typeof key==='string'?key.slice(0,40):undefined})
      if(r.money)tell(w,p.uid,r.money)
      return tellPieces(w,p,s,{bought:r.id,item:r.item,key},now)
    }
    if(o.set&&typeof o.set==='object'){
      const {items,key,price,card}=o.set,r=w.pieces.buyMany(p.uid,items,key,price,now,card===true)
      if(r.error)return no(r.error,{key:typeof key==='string'?key.slice(0,40):undefined})
      if(r.money)tell(w,p.uid,r.money)
      return tellPieces(w,p,s,{set:r.ids,key},now)
    }
    if(Array.isArray(o.sell?.ids)){
      const r=w.pieces.sellMany(p.uid,o.sell.ids,o.sell.least,now)
      if(r.error)return no(r.error)
      tell(w,p.uid,r.money)
      return tellPieces(w,p,s,{sold:r.ids,got:r.got},now)
    }
    if(o.sell&&typeof o.sell==='object'){
      const r=w.pieces.sell(p.uid,o.sell.id,o.sell.least,now)
      if(r.error)return no(r.error)
      if(r.money)tell(w,p.uid,r.money)
      return tellPieces(w,p,s,{sold:r.id,item:r.item,got:r.got},now)
    }
    if(o.hold&&typeof o.hold==='object'){
      const want={};let sum=0
      for(const [t,n] of Object.entries(o.hold).slice(0,300)){if(!priceOf(t)||!Number.isSafeInteger(n)||n<1||(sum+=n)>mostPieces)return;want[t]=n}
      const place=builtPlace(p.uid),lack=w.pieces.claim(p.uid,place,want)
      if(!lack.length)w.pieces.release(p.uid,place,want)
      return tellPieces(w,p,s,{home:built,placed:w.pieces.placed(place),...lack.length?{refused:true}:{kept:true}},now)
    }
  }
}
