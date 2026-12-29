// B2075: the furniture this player has bought, as the server knows it (server/pieces.mjs): the pieces in the store room (Laos) and how
// many of each kind stand in the home one is in. The room (plugins/home) reaches it as w.pieces; prices and rules: price-rules.js.
import {onSetup,w,net,stats} from './game.js'
import {funds} from './pay-rules.js'
import {priceOf,saleOf,countPaid,eur} from './plugins/home/price-rules.js'

let total=0,free=[],skew=0,home=null,placed=null,selling=null,again=0
const hears=new Set(),buying=new Map() // key of a purchase on its way -> its answer's receiver
const send=m=>net?.online&&net.send({pieces:m})
function receive(m){
  if(Array.isArray(m.free)){free=m.free.map(([id,item,paid,at])=>({id,item,paid,at}));skew=m.now-Date.now();if(m.count>=0)total=m.count}
  if(m.home&&m.home===home)placed=m.placed||{}
  else if(home&&!m.key&&!m.sold&&!m.error){clearTimeout(again);again=setTimeout(()=>home&&send({view:home}),300)} // moved on another page
  if(m.key&&buying.has(m.key)){buying.get(m.key)(m);buying.delete(m.key)}
  else if(selling&&(m.sold||m.error)){selling(m);selling=null}
  for(const f of hears)f(m)
}
const wait=ms=>new Promise(done=>setTimeout(()=>done(null),ms))
const pieces={
  hears,
  // The home one has come into (homelock-rules.js id, 'oma' the self-built house), null: out again.
  enter(id){home=id;placed=null;clearTimeout(again);if(id)send({view:id})},
  get known(){return !!placed},
  free:()=>free,now:()=>Date.now()+skew,
  worth:q=>saleOf(q.paid,q.at,Date.now()+skew),
  // How many of a kind could still be put into the layout of this home without buying.
  spare:(t,layout)=>free.filter(q=>q.item===t).length+(placed?.[t]||0)-(countPaid(layout)[t]||0),
  short:(t,sum=priceOf(t))=>Math.max(0,sum-funds(stats)),
  wallet:()=>'Sul on '+eur(Math.floor(stats.money))+(stats.card?.left()?' · kontol '+eur(stats.card.left()):''),
  // {id} when the piece is the player's, else {error}. Asked twice with one key it is still one purchase.
  async buy(t){
    if(!net?.online)return {error:'Ostuks on vaja ühendust'}
    const price=priceOf(t),key=crypto.randomUUID(),card=(stats.card?.left()||0)>=price,answer=new Promise(done=>buying.set(key,done))
    for(let n=0;n<2;n++){
      send({buy:{item:t,key,price,card:card||undefined}})
      const m=await Promise.race([answer,wait(4000)])
      if(m)return m.error?{error:m.error}:{id:m.bought}
    }
    buying.delete(key)
    return {error:'Vastust ei tulnud · kui ost õnnestus, on ese laos'}
  },
  async sell(id,least){
    if(!net?.online||selling)return {error:'Müümiseks on vaja ühendust'}
    const answer=new Promise(done=>{selling=done});send({sell:{id,least}})
    const m=await Promise.race([answer,wait(5000)])
    if(!m){selling=null;return {error:'Vastust ei tulnud'}}
    return m
  },
  get total(){return total},
  // B2076: many at once, {t: n} for price: all or none. {ids} or {error}.
  async buyAll(items,price){
    if(!net?.online)return {error:'Ostuks on vaja ühendust'}
    const key=crypto.randomUUID(),card=(stats.card?.left()||0)>=price,answer=new Promise(done=>buying.set(key,done))
    for(let n=0;n<2;n++){
      send({set:{items,key,price,card:card||undefined}})
      const m=await Promise.race([answer,wait(5000)])
      if(m)return m.error?{error:m.error}:{ids:m.set}
    }
    buying.delete(key)
    return {error:'Vastust ei tulnud · kui ost õnnestus, on esemed laos'}
  },
  async sellAll(ids,least){
    if(!net?.online||selling)return {error:'Müümiseks on vaja ühendust'}
    const answer=new Promise(done=>{selling=done});send({sell:{ids,least}})
    const m=await Promise.race([answer,wait(5000)])
    if(!m){selling=null;return {error:'Vastust ei tulnud'}}
    return m
  },
  hold:layout=>send({hold:countPaid(layout)})
}
onSetup(()=>{w.pieces=pieces;net.onPieces=receive})
