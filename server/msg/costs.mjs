// B2254: what owning things costs (server/costs.mjs). {kulud:{view:true}} answers the sender with all of it: the things with what each costs a day
// played and how worn it is, the last bills, and what else runs: the tax, a loan, the rent of one's firms (from their tills). {kulud:{mend:{id,
// price,card?}}} repairs one for the price that was shown. After a day's bill every page of the player hears {kulud: view, bill}.
// Nothing a page says makes a thing whole: its owner's wear is written here, from what the city's state and the driver's position say.
import {tell} from './money.mjs'
import {put} from './autod.mjs'
import {isAway} from '../../public/away-rules.js'
import {isOwn,kindOf,recovery,delivery,goods,craftKey} from '../../public/autod-rules.js'
import {mendCost,laidUp} from '../../public/costs-rules.js'

const reach=9 // metres to a wreck that is repaired in the street: the longest car and an arm
const live=(w,id)=>!!id&&[...w.peers.values()].some(q=>q.id===id)
const on=(w,now)=>!!w.costs?.on(now)
const priceOf=c=>goods(c.type)?.price||c.price
function view(w,uid,now,more={}){
  const v=w.costs.view(uid,now),st=w.money.state(uid,now),tax=w.tax?.view(uid,now)
  return {...v,also:{loan:st?.bank?.loan?.owed||0,tax:tax?{owed:tax.owed,running:tax.newcomer?0:tax.running}:null,firms:w.firms?.dues(uid,now)||[]},...more}
}
export const costsField={
  kulud(m,{s,p,now,c,w}){
    const o=m.kulud
    if(!o||typeof o!=='object'||!w.costs||!p.uid)return
    const key=o.view===true?'nextCostView':'nextCost'
    if(now<(c[key]||0))return
    c[key]=now+300
    const answer=more=>w.send(s,{kulud:view(w,p.uid,now,more)})
    if(w.testState&&Number.isSafeInteger(o.hurry)&&o.hurry>0)return w.costs.hurry(p.uid,Math.min(o.hurry,36e5)) // a test server only
    if(o.view===true)return answer()
    const q=o.mend
    if(!q||typeof q!=='object'||typeof q.id!=='string'||!isOwn(q.id)||!on(w,now))return
    const car=w.autod?.get(q.id),own=car||w.autod?.craft(q.id)
    if(!own||own.who!==p.uid)return answer({error:'See pole sinu oma'})
    const state=w.room('city'),at=car?'ride:'+own.id:craftKey(own.id),v=state.values[at],wreck=v?.wear>=3||!!v?.sank
    if(v&&live(w,v.owner))return answer({error:v.owner===p.id?'Tule enne välja':'Keegi kasutab seda praegu'})
    if(wreck&&(!car||v.sank))return answer({error:'Selle toob tagasi äpp Autod'})
    if(wreck&&(p.room!=='city'||p.ride||Math.hypot(p.x-v.x,p.z-v.z)>reach))return answer({error:'Romu parandatakse kohapeal. Mine selle juurde või telli äpist Autod toomine'})
    const r=w.costs.mend(p.uid,{id:own.id,price:priceOf(own)},q.price,now,q.card===true,wreck?3:undefined)
    if(r.error)return answer({error:r.error})
    if(car&&v){const {crush,glass,lamps,...rest}=v;void crush;void glass;void lamps;put(w,own.id,{...rest,wear:0,tyres:0})}
    tell(w,p.uid,r.money)
    answer({mended:own.id,paid:r.paid})
  }
}

// ---- The wear of one's own, for the messages of others (autod, world, business). Nothing is worn before the costs begin (costs.mjs hurt).
// How worn it comes to the city.
export const wearOf=(w,id)=>w.costs?.wearOf(id)||0
// What bringing it costs: left is where it stands in the city. A wreck the city has forgotten is repaired where it is.
export function feeOf(w,own,left){
  const fee=w.autod.fee(own,left),wear=wearOf(w,own.id)
  return fee>delivery||wear<3?fee:mendCost(priceOf(own),wear)
}
// It has been brought for that: a paid one is whole.
export const brought=(w,own,fee)=>{if(fee>delivery)w.costs?.clear(own.id)}
export const waits=(w,own)=>{const wear=wearOf(w,own.id);return laidUp(wear)&&wear<3?'See vajab enne remonti. Paranda see äpis Kulud':''}
export const wrecked=(w,id)=>wearOf(w,id)>=3
export const clear=(w,id)=>w.costs?.clear(id)

const mine=(w,uid,id)=>isOwn(id)&&(w.autod?.get(id)||w.autod?.craft(id))?.who===uid
// A change that went into the city's state: what the owner did to it while driving counts, what others did to it does not.
export function costsLeft(w,p,values,change,now){
  if(!p.uid||!on(w,now))return
  for(const [key,v] of Object.entries(change)){
    const was=values[key];if(!v||!was||!/^(ride|craft):/.test(key)||was.owner!==p.id||!mine(w,p.uid,was.id))continue
    if(v.wear>(was.wear||0))w.costs.hurt(p.uid,was.id,v.wear-(was.wear||0),now)
  }
}
// It leaves the state with its driver still in it (into a garage, or the connection is gone): what the driver's position said last.
export function costsDrove(w,p,now){
  if(!p.uid||!p.ride||p.room!=='city'||!on(w,now))return
  const values=w.room('city').values,key=Object.keys(values).find(k=>k.startsWith('ride:')&&values[k]?.owner===p.id)
  if(key&&mine(w,p.uid,values[key].id)&&p.wear>(values[key].wear||0))w.costs.hurt(p.uid,values[key].id,p.wear-(values[key].wear||0),now)
}
// B913's repair of any wreck for a few euros is not for the things of players once these cost their own.
export const costsMend=(w,values,change,now)=>on(w,now)&&Object.entries(change).some(([k,v])=>k.startsWith('ride:')&&v&&values[k]?.wear>=3&&isOwn(values[k].id)&&!(v.wear>=3))

// Every few seconds: the time of everyone who is really there, once for all the tabs of a player.
export function costsTick(w,now,ms){
  const seen=new Set()
  for(const p of w.peers.values()){
    if(!p.uid||seen.has(p.uid)||isAway(p.active,now,w.awayAfter))continue
    seen.add(p.uid)
    const r=w.costs.play(p.uid,ms,now);if(!r)continue
    tell(w,p.uid,r.state)
    const v=view(w,p.uid,now,{bill:{home:r.home,car:r.car,missed:r.missed}})
    for(const [t,q] of w.peers)if(q.uid===p.uid)w.send(t,{kulud:v})
  }
}
export function costsGone(w,p,now){
  if(!p.uid||!w.costs)return
  costsDrove(w,p,now)
  if(![...w.peers.values()].some(q=>q!==p&&q.uid===p.uid))w.costs.leave(p.uid,now)
}
