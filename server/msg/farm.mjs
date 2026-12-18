// B1561: Lapitalu's plot sets (server/farm.mjs). {farm:{view:true}} answers the sender with the sets as they stand;
// {farm:{claim:i}}, {farm:{release:true}}, {farm:{till|water|harvest:k}} and {farm:{sow:k,crop}} are steps by a
// player standing at the farm. A step that changes something goes to everyone in the city (each with their own set
// marked); a harvest and an error go only to the sender. A test server may move the farm's clock: {farm:{skip:min}}.
// B1562: {farm:{buy:kind}} (paid from the purse, the new cash to the identity's tabs), {farm:{feed|collect|home:true}}
// for the set's animals; what the animals gave goes to the sender only ({farm:{goods}}).
// B1563: {farm:{cultivate:[k…]}} only from a player driving the tractor with the cultivator hitched; {farm:{bale:j}}
// from one driving the tractor close to that bale on the meadow; the hay to the sender only ({farm:{hay:n}}).
// B1564: the harvest and the animals' yield are also counted as the sender's farm produce (server/farm-trade.mjs);
// {farm:{trade:{…}}} sells it (trade() below).
import {middle,reach} from '../../public/farm-rules.js'
import {tractor,baleWorld,baleReach,bales} from '../../public/farm-machines-rules.js'
import {tell} from './money.mjs'
import {sets} from '../../public/farm-rules.js'
import {season} from '../../public/season.js'
import {market,stallWorld,serverReach,isItem,validCount} from '../../public/farm-trade-rules.js'

// Every player in the city gets the sets, each with their own set marked.
export function farmAll(w,now){
  for(const [s,q] of w.peers)if(q.room==='city')w.send(s,{farm:w.farm.view(q.uid,now)})
}
export const farm={
  farm(m,{s,p,now,c,w}){
    const o=m.farm,store=w.farm
    if(!o||typeof o!=='object'||!store||!p.uid)return
    if(o.view===true){
      if(now<(c.nextFarmView||0))return
      c.nextFarmView=now+1000
      return w.send(s,{farm:store.view(p.uid,now)})
    }
    if(o.trade&&typeof o.trade==='object')return trade(o.trade,{s,p,now,c,w})
    if(w.testClock&&Number.isFinite(o.skip)){store.skip(o.skip);return farmAll(w,now)}
    // A step right after the last one is not dropped in silence: the sender hears why and has the sets again, so the
    // client's wait for an answer ends (E soon after a sowing used to do nothing at all).
    if(now<(c.nextFarm||0))return w.send(s,{farm:{...store.view(p.uid,now),error:'Oota hetk'}})
    c.nextFarm=now+100
    if(typeof o.crop==='string'&&o.crop.length>20||typeof o.buy==='string'&&o.buy.length>20)return
    if(Array.isArray(o.cultivate)&&o.cultivate.length>9)return
    const there=p.room==='city'&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-middle.x,p.z-middle.z)<=reach
    const bale=o.bale!==undefined&&Number.isInteger(o.bale)&&o.bale>=0&&o.bale<bales?baleWorld(o.bale):null
    if(o.bale!==undefined){
      if(!bale)return
      if(p.ride!==tractor.type)return w.send(s,{farm:{...store.view(p.uid,now),error:'Heinapalli laadib traktor'}})
      if(p.room!=='city'||!(Math.hypot(p.x-bale.x,p.z-bale.z)<=baleReach))return w.send(s,{farm:{...store.view(p.uid,now),error:'Sõida pallile lähemale'}})
    }else if(!there)return w.send(s,{farm:{...store.view(p.uid,now),error:'Sa pole Lapitalus'}})
    if(Array.isArray(o.cultivate)&&(p.ride!==tractor.type||p.tow!=='Kultivaator'))return w.send(s,{farm:{...store.view(p.uid,now),error:'Kultivaator pole traktori taga'}})
    const r=store.act(p.uid,p.name,o,now)
    if(r.error)return w.send(s,{farm:{...store.view(p.uid,now),error:r.error}})
    farmAll(w,now)
    if(r.got){w.trade?.credit(p.uid,r.got.crop,r.got.n,now);w.send(s,{farm:{got:r.got}})}
    if(r.goods){for(const g of r.goods)w.trade?.credit(p.uid,g.item,g.n,now);w.send(s,{farm:{goods:r.goods}})}
    if(r.money)tell(w,p.uid,r.money)
    if(r.hay)w.send(s,{farm:{hay:r.hay}})
  }
}

// B1564: selling the produce (server/farm-trade.mjs). {view:true} answers the sender with the price list, their count,
// the day's market allowance left and every set's stall; {sell:k, n} at the Talutoodang stall at Balti Jaama Turg;
// {put:k, n, price} and {back:k} at the sender's own farm stall; {buy:k, slot, n?} at another set's stall. A changed
// stall goes to everyone in the city; a sale on a stall to the holder's tabs if online (their cash changes anyway).
// A test server may give produce: {test:{k, n}} ({gave} tells the client to put it in the pantry or stores).
const ctxOf=(w,now)=>({season:season(new Date(now)),party:w.elect?.view({},w.electNow?.()??now)?.policy??null})
const holdersOf=(w,now)=>Array.from({length:sets},(_,i)=>w.farm.holder(i,now))
const near=(p,q)=>p.room==='city'&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-q.x,p.z-q.z)<=serverReach
function trade(o,{s,p,now,c,w}){
  const t=w.trade
  if(!t)return
  const view=()=>t.view(p.uid,now,ctxOf(w,now),holdersOf(w,now))
  const answer=extra=>w.send(s,{farm:{trade:{...view(),...extra}}})
  const stallsAll=()=>{const st=t.stalls(holdersOf(w,now));for(const [q,r] of w.peers)if(r.room==='city'&&q!==s)w.send(q,{farm:{trade:{stalls:st}}})}
  if(o.view===true){
    if(now<(c.nextTradeView||0))return
    c.nextTradeView=now+1000
    return answer()
  }
  if(now<(c.nextTrade||0))return answer({error:'Oota hetk'})
  c.nextTrade=now+250
  if(w.testClock&&o.test&&isItem(o.test.k)&&validCount(o.test.n)){
    t.credit(p.uid,o.test.k,o.test.n,now)
    return answer({gave:{k:o.test.k,n:o.test.n}})
  }
  if(typeof o.sell==='string'){
    if(!near(p,market))return answer({error:'Mine Balti Jaama Turule Talutoodangu letti'})
    const r=t.sell(p.uid,o.sell,o.n,now,ctxOf(w,now))
    if(r.error)return answer({error:r.error})
    tell(w,p.uid,r.money)
    return answer({sold:r.sold})
  }
  if(typeof o.put==='string'||typeof o.back==='string'){
    const i=w.farm.setOf(p.uid,now)
    if(i<0)return answer({error:'Sul pole Lapitalus põllulappi'})
    if(!near(p,stallWorld(i)))return answer({error:'Mine oma talu leti juurde'})
    const r=typeof o.put==='string'?t.put(p.uid,o.put,o.n,o.price,now):t.back(p.uid,o.back,now)
    if(r.error)return answer({error:r.error})
    stallsAll()
    return answer(r.back?{back:r.back}:{put:{k:o.put,n:o.n,price:o.price}})
  }
  if(typeof o.buy==='string'){
    const i=o.slot
    if(!Number.isInteger(i)||i<0||i>=sets)return
    if(!near(p,stallWorld(i)))return answer({error:'Mine leti juurde'})
    const owner=w.farm.holder(i,now),n=o.n===undefined?1:o.n
    const r=t.buy(p.uid,owner,o.buy,n,now)
    if(r.error)return answer({error:r.error})
    tell(w,p.uid,r.from);tell(w,owner,r.to)
    const sale={k:r.bought.k,n:r.bought.n,paid:r.bought.paid,by:p.name||'Keegi'}
    for(const [q,x] of w.peers)if(x.uid===owner)w.send(q,{farm:{trade:{sale}}})
    stallsAll()
    return answer({bought:r.bought})
  }
}
