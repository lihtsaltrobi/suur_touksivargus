// B2254: what it costs to keep a thing, and how a thing that is not kept wears (docs/money.md "What owning costs"). Pure: the page, the
// server (server/costs.mjs) and dev/costs-sim.mjs, which these numbers were chosen with, read it.
//
// A cost is a share of the thing's own price and never of how much one has: so ten things in one purse cost what they cost in ten.
// It is counted by the day of the city (45 minutes) that one has really played, never by the calendar.
import {dayMs} from './clock.js'
import {keep} from './tax-rules.js'
export {dayMs,keep} // keep: the last money, which no cost takes, as with the tax

// Of its price, for each day played.
export const rates={home:.00015,car:.00015,craft:.00002}
// A repair: the mechanic comes for `part` of the price, at most `call` euros, and each level of wear (0-3, public/crash.js: the same wear a
// crash leaves) is `level` of the price more. Another player's workshop asks less for a dearer car (repair-rules.js guestPrice). To have a wreck
// brought by the phone costs what it did (autod-rules.js recovery).
export const mend={part:.005,call:20,level:.001}
// A day of care that could not be paid wears the thing by as much as makes the repair dearer than the care: `dearer` times. By that alone
// nothing becomes worse than `worst`: it is slow, or waits for its repair, and is never lost. What costs less than `small` cents a day is let off.
export const dearer=1.5,worst=1,small=200
export const order=['home','car','craft']

export const kindOfThing=kind=>kind==='car'||kind==='home'?kind:'craft' // heli, boat and yacht are crafts here
// Cents a day.
export const dayCost=(kind,price)=>Math.round(Math.max(0,price)*rates[kindOfThing(kind)]*100)
// Whole euros of the repair of a thing this worn, 0 when there is nothing to repair.
export const mendCost=(price,wear)=>wear>=.01?Math.max(1,Math.ceil(Math.min(mend.call,price*mend.part)+price*mend.level*Math.min(3,wear)-1e-9)):0
export const neglect=kind=>rates[kindOfThing(kind)]*dearer/mend.level
export const stateOf=wear=>Math.round(100*(1-Math.max(0,Math.min(3,wear||0))/3)) // the condition of 100

// One day's bill. things: [{id, kind, cents}], have: the whole euros that may be taken, carry: cents left from earlier days {home, car}.
// The homes come first, then the cheapest thing: so as much as can be is kept. Returns {home, car: whole euros to take, carry,
// missed: [the things that were not kept]}. Nobody ever owes what could not be taken.
export function bill(things,have,carry={}){
  const out={home:0,car:0,carry:{home:carry.home||0,car:carry.car||0},missed:[]},purse=o=>o.kind==='home'?'home':'car'
  let left=Math.max(0,Math.floor(have))*100-out.carry.home-out.carry.car
  for(const o of [...things].sort((a,b)=>(b.kind==='home')-(a.kind==='home')||a.cents-b.cents||(a.id<b.id?-1:1))){
    if(!(o.cents>0))continue
    if(o.cents>left){out.missed.push(o);continue}
    left-=o.cents;out.carry[purse(o)]+=o.cents
  }
  for(const k of ['home','car']){
    // A purse that has been emptied since: the cents wait, they are less than a euro.
    if(have<=0)continue
    out[k]=Math.floor(out.carry[k]/100);out.carry[k]-=out[k]*100
  }
  return out
}
// The wear of a thing after a day without care.
export const worn=(o,wear=0)=>o.kind==='home'||o.cents<small||wear>=worst?wear:Math.min(worst,wear+neglect(o.kind))
// A helicopter or a boat this worn is not brought until it is repaired.
export const laidUp=wear=>wear>=worst

// ---- Words.
export const euro=cents=>'€'+(cents/100).toLocaleString('et-EE',{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2}).replace(/\s/g,' ')
const what={home:'Kommunaalkulud',car:'Hooldus',craft:'Hooldus'}
export const costName=kind=>what[kindOfThing(kind)]
// What stands beside a price before one buys.
export const costText=(kind,price)=>costName(kind)+' '+euro(dayCost(kind,price))+' mängupäevas'
export const dayText='Mängupäev on 45 minutit mängimist.'
