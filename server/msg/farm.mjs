// B1561: Lapitalu's plot sets (server/farm.mjs). {farm:{view:true}} answers the sender with the sets as they stand;
// {farm:{claim:i}}, {farm:{release:true}}, {farm:{till|water|harvest:k}} and {farm:{sow:k,crop}} are steps by a
// player standing at the farm. A step that changes something goes to everyone in the city (each with their own set
// marked); a harvest and an error go only to the sender. A test server may move the farm's clock: {farm:{skip:min}}.
// B1562: {farm:{buy:kind}} (paid from the purse, the new cash to the identity's tabs), {farm:{feed|collect|home:true}}
// for the set's animals; what the animals gave goes to the sender only ({farm:{goods}}).
// B1563: {farm:{cultivate:[k…]}} only from a player driving the tractor with the cultivator hitched; {farm:{bale:j}}
// from one driving the tractor close to that bale on the meadow; the hay to the sender only ({farm:{hay:n}}).
import {middle,reach} from '../../public/farm-rules.js'
import {tractor,baleWorld,baleReach,bales} from '../../public/farm-machines-rules.js'
import {tell} from './money.mjs'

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
    if(r.got)w.send(s,{farm:{got:r.got}})
    if(r.goods)w.send(s,{farm:{goods:r.goods}})
    if(r.money)tell(w,p.uid,r.money)
    if(r.hay)w.send(s,{farm:{hay:r.hay}})
  }
}
