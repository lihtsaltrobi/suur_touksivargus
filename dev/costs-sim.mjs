// B2254: 30 days of three players with what their things cost (public/costs-rules.js), with the prices and the pay of the game's own rules.
//   node dev/costs-sim.mjs [--days 30]
// beginner: an hour a day of the simplest jobs, a cheap car and the first flat. middling: an hour and a half, a lorry of the forwarding firm, a
// firm of their own, a good flat, a few things. rich: two hours, the best of everything there is to own and a million in the bank.
// Income is counted low (the plain jobs, firms kept by phone or once an evening), so the share the costs take is the most it should be.
// tests/costs.test.mjs holds the beginner under 5 %.
import {pathToFileURL} from 'node:url'
import {dayMs,rates,dayCost,mendCost,bill,worn} from '../public/costs-rules.js'
import {goods,catalogue,crafts,kindOf} from '../public/autod-rules.js'
import {byId as homes,listings} from '../public/plugins/maakler/rules.js'
import {byId as jobs} from '../public/work-rules.js'
import {pay as receipts} from '../public/laks-job-rules.js'
import {crashWear} from '../public/crash.js'
import {none,fill,perDay} from '../public/interest-rules.js'
import {taxOf} from '../public/tax-rules.js'
import {live,players as drivers} from './haul-career-sim.mjs'
import {year as hall} from './business-year.mjs'
import * as cafe from './cafe-year.mjs'
import * as bar from './bar-year.mjs'

const car=t=>({id:t,kind:kindOf(t),price:goods(t).price}),home=id=>({id,kind:'home',price:homes[id].price})
const hourOf=name=>live(drivers[name],30).hour
const once=f=>{let v;return ()=>v??=f()}
const firm={hall:once(()=>hall('phone',{days:60}).running),cafe:once(()=>cafe.run({...cafe.owners.evening,days:60,till:300}).day),bar:once(()=>bar.run({...bar.owners.evening,days:60,till:300}).day)}
const luxury=listings.filter(l=>l.house).map(l=>home(l.id)),flats=['penthouse','kadriorg','rotermann'].map(home)
// hits: how often in a city day the car runs into something hard at 40 km/h. hour: euros of an hour's play; wait: euros of a real day without playing.
export const players={
  beginner:{name:'Algaja',hours:1,cash:250,things:[car('Moskiito'),home('kristiine')],drives:'Moskiito',hits:1,
    hour:()=>2*jobs.windows.pay[0]+2*jobs.leaflets.pay[0]+receipts.first,wait:()=>0},
  middling:{name:'Keskmine',hours:1.5,cash:4000,things:[car('Saloon'),car('Coupe'),car('kala'),home('kalamaja')],drives:'Coupe',hits:1,
    hour:()=>hourOf('Firma rekkaga'),wait:()=>firm.hall()+perDay(fill(none(),20000))},
  rich:{name:'Väga rikas',hours:2,cash:200000,things:[...catalogue.slice(-10).map(c=>car(c.type)),...crafts.slice(-6).map(c=>car(c.type)),...luxury,...flats],drives:'Fantoom',hits:1,
    hour:()=>hourOf('Hea, uus rekka'),wait:()=>firm.hall()+firm.cafe()+firm.bar()+perDay(fill(none(),1e6))}
}
export function play(P,{days=30,on=true}={}){
  const things=P.things.map(o=>({...o,cents:on?dayCost(o.kind,o.price):0})),driven=things.find(o=>o.id===P.drives),hour=P.hour(),wait=P.wait()
  const out={played:0,income:0,home:0,car:0,repair:0,tax:0,missed:0,cash:P.cash,worth:P.things.reduce((n,o)=>n+o.price,0)}
  let carry={},ms=0,wear=0,week=0
  for(let d=0;d<days;d++){
    const got=hour*P.hours+wait;out.cash+=got;out.income+=got;week+=got;ms+=P.hours*3600e3
    for(;ms>=dayMs;ms-=dayMs){
      out.played++
      const b=bill(things,Math.max(0,Math.floor(out.cash)-200),carry);carry=b.carry;out.home+=b.home;out.car+=b.car;out.cash-=b.home+b.car;out.missed+=b.missed.length
      for(let i=0;i<P.hits;i++)wear=crashWear(wear,11)
      if(b.missed.includes(driven))wear=worn(driven,wear)
      // Repaired when it is felt: about a quarter slower.
      if(on&&wear>=1){const n=mendCost(driven.price,wear);out.repair+=n;out.cash-=n;wear=0}
    }
    if(d%7===6){if(d>6){const t=taxOf(week);out.tax+=t;out.cash-=t}week=0} // the first week is free
  }
  out.costs=out.home+out.car+out.repair;out.share=out.costs/out.income;return out
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const i=process.argv.indexOf('--days'),days=i>0?+process.argv[i+1]:30,n=v=>Math.round(v).toLocaleString('et-EE').replace(/\s/g,' '),pc=v=>+(100*v).toFixed(4)
  console.log(days+' days; of its price for a day played: home '+pc(rates.home)+' %, car '+pc(rates.car)+' %, craft '+pc(rates.craft)+' %\n')
  console.log('| | '+Object.values(players).map(p=>p.name).join(' | ')+' |\n|---|'+Object.values(players).map(()=>'---:').join('|')+'|')
  const all=Object.values(players).map(P=>play(P,{days})),line=(name,f)=>console.log('| '+name+' | '+all.map(f).join(' | ')+' |')
  line('hours a day',(r,i)=>Object.values(players)[i].hours);line('city days played',r=>r.played);line('price of the things, €',r=>n(r.worth));line('income, €',r=>n(r.income))
  line('homes, €',r=>n(r.home));line('care of vehicles, €',r=>n(r.car));line('repairs, €',r=>n(r.repair));line('all costs, €',r=>n(r.costs));line('of the income',r=>(100*r.share).toFixed(1)+' %')
  line('an hour of play, €',(r,i)=>(r.costs/days/Object.values(players)[i].hours).toFixed(1));line('the tax beside it, €',r=>n(r.tax));line('costs and tax of the income',r=>(100*(r.costs+r.tax)/r.income).toFixed(1)+' %')
}
