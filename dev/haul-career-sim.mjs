// B2115: months of a long-haul driver by the game's own rules (public/haul-career-rules.js, haul-rules.js), without a server: does the money
// stay in line with other work, and is there a way out of every hole?
//   node dev/haul-career-sim.mjs [--days 60]
// Every player: how many hauls on a day they play, how often they play, how well they drive, what they buy, what they keep in the pocket.
import {pathToFileURL} from 'node:url'
import * as H from '../public/haul-rules.js'
import * as C from '../public/haul-career-rules.js'
import {places,roads} from '../public/haul-places.js'

const ids=places.map(q=>q.id)
// state: what is left of a load; late, clean: how often; pick: which offer; spends: what is left in the pocket at night.
export const players={
  'Firma rekkaga':{hauls:4,plays:1,state:95,late:.1,clean:.4},
  'Hea, kasutatud rekka':{hauls:4,plays:1,state:95,late:.1,clean:.4,buy:{type:'vana'}},
  'Hea, järelmaksuga':{hauls:4,plays:1,state:95,late:.1,clean:.4,buy:{type:'vana',loan:true}},
  'Hea, uus rekka':{hauls:4,plays:1,state:95,late:.1,clean:.4,buy:{type:'uus',loan:true}},
  'Ahne':{hauls:9,plays:1,state:70,late:.5,clean:.05,buy:{type:'uus',loan:true},kits:true,rich:true},
  'Laisk omanik':{hauls:1,plays:.15,state:90,late:.3,clean:.2,buy:{type:'vana',loan:true}},
  'Ei maksa':{hauls:1,plays:.6,state:60,late:.6,clean:0,buy:{type:'uus',loan:true},spends:0},
  'Ei maksa ega sõida':{hauls:0,plays:1,state:0,late:1,clean:0,buy:{type:'vana',loan:true},spends:0,begins:700}
}
const seeded=n=>()=>(n=Math.imul(n,1103515245)+12345>>>0)/4294967296
export function live(K,days=60,seed=7){
  const luck=seeded(seed),d=C.fresh(),out={cash:K.begins??100,earned:0,costs:0,hauls:0,minutes:0,lost:0,stuck:0,bought:0,peak:0,at:'muuga',n:0,worst:1/0}
  const does=(what,o)=>{const r=C.deals[what](d,o||{});if(r.error||r.cost>out.cash)return false;r.do();out.cash-=r.cost;out.costs+=r.cost;return true}
  for(let day=0;day<days;day++){
    if(luck()>=K.plays)continue
    const how=C.newDay(d,'day'+day,n=>{if(n>out.cash)return false;out.cash-=n;out.costs+=n;return true});if(how==='lost')out.lost++
    const shop=()=>{if(K.buy&&!d.own&&(!K.buy.loan||C.mayBorrow(d))){const q=C.trucks[K.buy.type];if(out.cash>=(K.buy.loan?q.down:q.price)*(K.rich?1:1.15)&&does('buy',{...K.buy,price:q.price,color:C.paints[0]}))out.bought++}}
    shop()
    for(let i=0;i<K.hauls;i++){
      shop()
      if(K.kits&&d.own)for(const id of C.kitKeys)does('kit',{id})
      if(d.own){if(d.own.wear>=C.tired)does('service');if(d.own.fuel<C.tankOf(d.own)*.5)does('fuel');d.use='own'}
      const l=H.offers(out.at,ids,roads,out.n,day,load=>C.isOpen(load,d.exp)).map(o=>({...o,m:roads(out.at,o.to).m})),o=l.sort((a,b)=>H.base(b.load,b.m)-H.base(a.load,a.m))[Math.floor(luck()*Math.min(3,l.length))]
      if(d.own&&C.ready(d.own,o.m)){does('fuel');if(C.ready(d.own,o.m))d.use='firm'} // nothing to pay the pump with: the firm's lorry
      const own=C.isOwn(d),rolled=4500+luck()*2500,state=Math.max(30,Math.min(100,K.state+luck()*14-7)),late=luck()<K.late,clean=luck()<K.clean,limit=H.minutesFor(o.load,false,rolled)*60
      const pay=H.payFor({load:o.load,metres:o.m,rolled,state,used:late?limit*1.3:limit*.8,limit,clean,earns:C.earns(d)}),{left,took}=C.fromPay(d,pay)
      if(own)C.drove(d.own,o.m,{harm:100-state});C.arrived(d,{to:o.to,metres:o.m,state,late,clean})
      out.cash+=left;out.costs+=took;out.earned+=pay;out.hauls++;out.n++;out.at=o.to;out.minutes+=14+rolled/1000*1.1;if(!(pay>0))out.stuck++
      out.worst=Math.min(out.worst,out.cash)
    }
    if(K.spends!==undefined)out.cash=Math.min(out.cash,K.spends+(d.own?0:C.trucks[K.buy.type].down*1.2)) // all of it spent, but for the next first payment
  }
  const hours=out.minutes/60;return {...out,d,hours,net:out.earned-out.costs,hour:hours?(out.earned-out.costs)/hours:0,gross:hours?out.earned/hours:0,worth:d.own?C.worthOf(d.own)-d.own.owed:0}
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const i=process.argv.indexOf('--days'),days=i>0?+process.argv[i+1]:60
  console.log(days+' päeva\n'+'mängija'.padEnd(22)+['vedusid','tunde','teenis','kulud','tunnis','pärast kulusid','rekkaid','kaotas','kogemus','rekka väärt'].map(s=>s.padStart(16)).join(''))
  for(const [name,K] of Object.entries(players)){const r=live(K,days);console.log(name.padEnd(22)+[r.hauls,r.hours.toFixed(0),r.earned,r.costs,r.gross.toFixed(0),r.hour.toFixed(0),r.bought,r.lost,r.d.exp,r.worth].map(s=>String(s).padStart(16)).join(''))}
}
