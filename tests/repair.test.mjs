// B2232: the car workshop of a player's own: public/repair-rules.js, repair-lines.js, plugins/velg, server/business.mjs, dev/repair-year.mjs, docs/business.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {rates,R,H,DAY,MINE,fresh,settle,acts,guest,guestPrice,priceOf,partCost,aheadCost,agrees,faults,faultKeys,places,placeKeys,customers,models,modelOf,fits,blind,seen,freeBay,baysOf,closing,comeShare,shadyShare,riskOf,todo,stepWord,remont,room,deeds} from '../public/repair-rules.js'
import {honest,voiced,sounds,fine,surprises,chanceLooks,tempers} from '../public/repair-lines.js'
import * as Staff from '../public/business-staff.js'
import * as Fame from '../public/fame-rules.js'
import {run,owners,holes,friends,choices,weigh} from '../dev/repair-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,businessTick} from '../server/msg/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {hall,lifts,queueAt,staffAt,workAt,placeAt,isUp,bayBy} from '../public/plugins/velg/room-rules.js'
import * as Hand from '../public/plugins/velg/hand.js'
import {swing} from '../public/laks-job-rules.js'

const T0=Date.UTC(2027,2,1,8),MIN=60e3,half=()=>.5,door={room:'city',x:remont.x,z:remont.z},inside={room},look={name:'Mari Töökoda',colour:2,sign:'kruvi'} // ten in the morning
const whos=['mari','teine','kolmas'],rich=(money,n=20000,who='mari')=>money.adjust(who,n,T0)
const open=(o={})=>{const money=moneyStore(':memory:',{},true);for(const [i,who] of whos.entries())money.open(who,'tab-aaaaaaa'+i,T0);return {money,firms:businessStore(money,{luck:half,...o})}}
const crew=(b,n=1)=>{b.till=1e6;for(let i=0,k=b.seed;b.people.length<n;i++,k++){const p=Staff.personOf(b.seed,k);if(['late','rain','clumsy','forgets'].includes(p.bad))continue;b.people.push({n:k,wage:p.wage,less:false,mood:80,warn:0,told:0,paid:'',off:'',day:'',count:0,all:0,work:0})}return b}
// A workshop with one car of a wanted fault at the gate.
const withCar=(fault='klots',more={})=>{const b=fresh(T0);b.till=1e6;b.slot=1e9;b.clock=b.seen=T0;const m=models.find(m=>fits(fault,m)&&m.class==='tava'),who=honest.find(k=>customers[k].sound===faults[fault].sound);b.cars.push({i:1,who,t:m.type,col:1,class:m.class,ev:m.ev,sound:faults[fault].sound,shady:'',step:'gate',bay:-1,at:T0,until:T0+R.waits,looked:{},may:[fault,...faultKeys.filter(k=>k!==fault).slice(0,3)],guess:'',level:'',part:'',due:0,pay:0,all:0,left:0,by:0,over:false,claim:false,said:0,fault,like:'',bad:false,...more});b.next=2;return b}
const agree=(b,car,o,t=T0)=>{for(let i=0;i<40;i++){b.rolls=i;const c=structuredClone(b),r=acts.offer(b,{car,...o,price:priceOf(b,b.cars[0],b.cars[0].guess,o.level,o.part,o.due)},t);assert.ok(r.ok,r.error);if(r.right)return r;Object.assign(b,c)}throw Error('nobody agrees')}

test('four months: a good owner earns, a careless one little, whoever looks for holes loses a lot, a friend brings nothing',()=>{
  for(const seed of [1,2]){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,run({...q,days:120,seed})]))
    assert.ok(o.good.day>140&&o.good.day<260,'good '+o.good.day);assert.ok(o.keen.day>o.good.day&&o.keen.day<430,'keen '+o.keen.day);assert.ok(o.phone.day>20&&o.phone.day<o.good.day/2,'phone '+o.phone.day)
    assert.ok(o.careless.day<o.good.day/3);assert.ok(o.shady.day<o.good.day,'the crooked way is not the better one '+o.shady.day)
    for(const q of Object.values(o))assert.ok(q.low>=-rates.floor/100&&q.left===0,JSON.stringify(q))
    assert.ok(holes({days:90,seed}).net<-R.price);const f=friends({seed});assert.ok(f.gain<=0,'two together gain '+f.gain);assert.ok(f.moved<=R.guests.each*(R.guests.base+3*R.guests.wear))
  }
})
test('an owner of many firms has less of each',()=>{
  const day=n=>[1,2,3].reduce((s,seed)=>s+run({...owners.phone,at:[9,18],every:1,seed,others:n}).cars,0)
  assert.ok(day(4)<day(0)*.8,[day(0),day(4)]+'')
})
test('no choice is always right',()=>{for(const c of choices){const q=weigh(c),v=q.values;assert.ok(v[0]>v[1]&&v[2]<v[3],q.question+' '+q.one+'/'+q.other+' '+v)}})
test('days come out the same however often one looks',()=>{
  const b=crew(fresh(T0),2),c=structuredClone(b);b.clock=c.clock=T0;const till=T0+2*DAY;b.seen=c.seen=till;for(let i=1;i<=300;i++)settle(b,T0+i*(2*DAY/300));settle(c,till)
  assert.deepEqual([b.till,b.total,b.next,b.rolls,b.cars.map(q=>q.i+q.step)],[c.till,c.total,c.next,c.rolls,c.cars.map(q=>q.i+q.step)])
})
test('at least eight faults that differ by the kind of car, each with words for right and wrong places',()=>{
  assert.ok(faultKeys.length>=8);for(const ev of [true,false])assert.ok(faultKeys.filter(k=>k!=='varv'&&fits(k,{ev})).length>=8);assert.ok(faultKeys.some(k=>faults[k].only==='ev')&&faultKeys.some(k=>faults[k].only==='fuel'))
  for(const k of faultKeys){const f=faults[k];assert.ok(places[f.at]&&sounds[f.sound]&&f.clue&&f.worn&&f.part&&R.faults[k],k)}
  for(const s in sounds)assert.ok(faultKeys.filter(k=>faults[k].sound===s).length>=2,'the ear alone does not settle '+s);for(const k of placeKeys)assert.ok(fine[k]&&faultKeys.some(f=>faults[f].at===k),k)
  for(const k in customers){const c=customers[k];assert.ok(tempers[c.temper]&&(c.shady||sounds[c.sound]),k)}for(const k in surprises)assert.ok(chanceLooks[k],k)
  for(const q of voiced())assert.ok(q.text&&!/\d|[{}]/.test(q.text),q.text)
})
test('the right fault: found, agreed, mended by hand, silent, paid, and nobody comes back',()=>{
  const b=withCar(),c=b.cars[0];assert.ok(acts.lift(b,{car:1},T0).ok);assert.equal(c.step,'bay');assert.ok(acts.check(b,{car:1,place:'ratas'}).ok);assert.equal(c.looked.ratas,'klots!');assert.ok(acts.check(b,{car:1,place:'kapott'}).ok)
  assert.match(acts.offer(b,{car:1,level:'aus',part:'vana',due:'homme',price:1},T0).error,/viga/);assert.match(acts.think(b,{car:1,fault:'x'}).error,/\?/);assert.ok(acts.think(b,{car:1,fault:'klots'}).ok)
  assert.match(acts.offer(b,{car:1,level:'aus',part:'vana',due:'homme',price:1},T0).error,/Hind/);agree(b,1,{level:'aus',part:'vana',due:'homme'});assert.equal(c.step,'work')
  const pay=c.pay;let t=T0+MIN;for(let i=0;i<3&&c.step==='work';i++,t+=MIN){assert.ok(acts.begin(b,{car:1},t).ok);assert.match(acts.hand(b,{car:1,q:1},t+1000).error,/kiiresti/);assert.ok(acts.hand(b,{car:1,q:1},t+20e3).ok)}
  assert.equal(c.step,'done');c.bad=false;acts.hear(b,{car:1});assert.equal(c.heard,'vaikus');const was=b.till;assert.equal(acts.keys(b,{car:1},t).got,pay);assert.equal(b.till-was,pay);assert.equal(b.back.length,0);assert.match(acts.keys(b,{car:1},t).error,/enam/)
})
test('the wrong fault: the same sound, a claim that pays nothing, or the money back',()=>{
  const go=()=>{const b=withCar(),c=b.cars[0];acts.lift(b,{car:1},T0);acts.think(b,{car:1,fault:c.may[1]});agree(b,1,{level:'aus',part:'vana',due:'homme'});c.step='done';c.left=0;return b}
  let b=go();acts.hear(b,{car:1});assert.equal(b.cars[0].heard,'sama');assert.ok(acts.again(b,{car:1},T0).ok);assert.equal(b.cars[0].guess,'');acts.think(b,{car:1,fault:'klots'});assert.match(acts.offer(b,{car:1,level:'aus',part:'vana',due:'homme',price:0},T0).error,/enam/);const cost=b.till;assert.ok(acts.redo(b,{car:1,part:'vana'},T0).ok);assert.equal(cost-b.till,partCost(b,'klots','vana'))
  b=go();const pay=b.cars[0].pay,fame=b.fame;acts.keys(b,{car:1},T0);assert.equal(b.back.length,1);b.seen=T0+2*DAY;b.clock=T0+DAY+3*H;settle(b,T0+DAY+6*H);const c=b.cars.find(c=>c.claim);assert.ok(c&&b.fame<fame);assert.equal(blind(b).cars[0].fault,undefined)
  const till=b.till;assert.ok(acts.refund(b,{car:c.i},b.clock).ok);assert.equal(till-b.till,pay);assert.equal(b.cars.length,0)
})
test('people say yes and no for reasons',()=>{
  const b=withCar(),c=b.cars[0],q=(who,l,p,d)=>agrees(b,{...c,who},l,p,d),of=t=>honest.find(k=>customers[k].temper===t)
  for(const k of honest)assert.ok(q(k,'odav','uus','homme')>q(k,'krobe','uus','homme'));assert.ok(q(of('koi'),'aus','vana','homme')>q(of('koi'),'aus','uus','homme'));assert.ok(q(of('tapne'),'aus','uus','homme')>q(of('tapne'),'aus','vana','homme'));assert.ok(q(of('kiire'),'aus','uus','kiire')>q(of('kiire'),'aus','uus','aega'))
  assert.ok(agrees({...b,fame:90},c,'aus','uus','homme')>agrees({...b,fame:10},c,'aus','uus','homme'));assert.ok(priceOf(b,c,'klots','aus','uus','kiire')>priceOf(b,c,'klots','aus','uus','homme'));assert.ok(aheadCost(b,'klots')<partCost(b,'klots','uus'))
})
test('what the town says moves who comes, and what one does there moves the town',()=>{
  const b=fresh(T0),as=town=>({...b,town});assert.equal(comeShare(b),comeShare(as({folk:0,trade:0})));assert.ok(comeShare(as({folk:80,trade:80}))>comeShare(b)&&comeShare(as({folk:-80,trade:-80}))<comeShare(b));assert.ok(comeShare(as({folk:100,trade:100}))-comeShare(b)<=R.town.come+1e-9)
  assert.ok(shadyShare(as({under:60}))>shadyShare(b)&&shadyShare(as({under:-60}))===shadyShare(b)&&shadyShare(as({under:100}))<=R.shady.most);assert.ok(riskOf(as({law:60}))<riskOf(b)&&riskOf(as({law:-60}))>riskOf(b))
  for(const d of Object.values(deeds))assert.ok(Fame.acts[d],d);assert.ok(Fame.acts.repair.to.trade>0&&Fame.acts.repairback.to.trade<0&&Fame.acts.repairshady.to.under>0&&Fame.acts.repairshady.to.law<0&&Fame.acts.repairtold.to.law>0)
})
test('a page never hears what only the server knows',()=>{
  const b=withCar();b.back=[{at:1,car:{}}];b.visit={at:1};const s=JSON.stringify(blind(b));assert.doesNotMatch(s,/"(dice|rolls|back|visit|fault|like|bad)":(?!\d)/);assert.doesNotMatch(s,/"(dice|rolls|visit|fault|like|bad)"/)
  assert.doesNotMatch(JSON.stringify(seen(b)),/"(till|dice|fault|like|bad|pay|may|book|wage|shady)"/)
})
test('the store: bought once, each word counts once, and it all outlives a restart',()=>{
  const heard=[],{money,firms}=open({town:()=>({law:0,folk:10,under:0,trade:20,fame:0}),heard:(w,d)=>heard.push([w,d])}),f=firms.remont;rich(money)
  assert.match(f.buy('mari',{room:'city',x:0,z:0},{...look,price:R.price},'velg-osta-1',T0).error,/ukse/);const p0=money.total?.('mari')
  assert.ok(f.buy('mari',door,{...look,price:R.price},'velg-osta-1',T0).ok);assert.ok(f.buy('mari',door,{...look,price:R.price},'velg-osta-1',T0).again);void p0
  assert.ok(f.act('mari',inside,'put',{n:500},'velg-kassa-1',T0).ok);assert.ok(f.act('mari',inside,'stock',{k:'klots',n:2},'velg-osad-1',T0).ok);const till=f.view('mari',T0).till;assert.ok(f.act('mari',inside,'stock',{k:'klots',n:2},'velg-osad-1',T0).again);assert.equal(f.view('mari',T0).till,till);assert.equal(till,R.cash+500*100-aheadCost({kit:[]},'klots')*2)
  assert.deepEqual(f.view('mari',T0).town,{law:0,folk:10,under:0,trade:20,fame:0});assert.equal(f.view('mari',T0).dice,undefined)
  // Cars come by the clock; the owner takes one and mends it; the book has it and the town hears of it.
  let t=T0,k=0;const act=(op,o={},p=inside)=>f.act('mari',p,op,o,'velg-tegu-'+k++,t);for(;t<T0+9*H&&!f.view('mari',t).cars.some(c=>c.step==='gate'&&!c.shady);t+=30*MIN);const c=f.view('mari',t).cars.find(c=>!c.shady)
  {const r=act('lift',{car:c.i});assert.ok(r.ok,r.error+JSON.stringify(c))};assert.match(act('check',{car:c.i,place:'kapott'},door).error,/juurde/);assert.match(act('hand',{car:c.i,q:1}).error,/uuesti/);assert.ok(act('check',{car:c.i,place:'kapott'}).ok);assert.ok(act('think',{car:c.i,fault:c.may[0]}).ok)
  const other=businessStore(money,{luck:half}).remont.view('mari',t);assert.equal(other.cars.find(q=>q.i===c.i).guess,c.may[0]);assert.equal(other.till,f.view('mari',t).till)
  for(let i=0;i<9&&f.view('mari',t).cars.some(q=>q.i===c.i&&q.step==='bay');i++){const v=f.view('mari',t),q=v.cars.find(q=>q.i===c.i);act('offer',{car:c.i,level:'odav',part:'vana',due:'homme',price:priceOf(v,q,q.guess,'odav','vana','homme')})}
  if(f.view('mari',t).cars.some(q=>q.i===c.i)){for(let i=0;i<3&&f.view('mari',t).cars.find(q=>q.i===c.i).step==='work';i++){assert.ok(act('begin',{car:c.i}).ok);t+=30e3;assert.ok(act('hand',{car:c.i,q:1}).ok)}const was=f.view('mari',t).till;assert.ok(act('keys',{car:c.i}).ok);assert.ok(f.view('mari',t).till>was);assert.ok(f.view('mari',t).book.some(l=>l.kind==='sales'));assert.ok(heard.some(([w,d])=>w==='mari'&&d==='repair'))}
  assert.match(f.act('mari',inside,'constructor',{},'velg-tegu-x1',t).error,/\?/);money.close?.()
})
test('weeks away: the doors shut by themselves and no debt grows',()=>{
  const b=crew(fresh(T0),2);b.till=3e4;settle(b,T0+60*DAY);assert.ok(b.rest);assert.ok(b.till>=-rates.floor);const till=b.till;settle(b,T0+200*DAY);assert.equal(b.till,till);assert.equal(b.cars.length,0);assert.ok(todo(b,T0+200*DAY).k)
})
test('another player\'s car: the purse and the till in one write, only at the gate, only so many a day, and closing does not renew it',()=>{
  const {money,firms}=open(),f=firms.remont;rich(money);rich(money,20000,'teine');f.buy('mari',door,{...look,price:R.price},'velg-osta-2',T0);const of=f.shops('mari')[0].k,b=crew(fresh(T0));assert.ok(!guest(fresh(T0),'x',{wear:1,price:guestPrice(b,1)},T0).ok,'nobody at work')
  f.act('mari',inside,'put',{n:500},'velg-kassa-2',T0);for(const q of Staff.candidates(f.view('mari',T0),T0).filter(q=>q.bad!=='late').slice(0,1))f.act('mari',inside,'hire',{n:q.n},'velg-tool-1',T0)
  const v=f.view('mari',T0+MIN),price=guestPrice(v,2),o={of,wear:2,price};if(v.people.length){
    assert.match(f.guest('teine',{room:'city',x:0,z:0},o,'velg-kylas-0',T0+MIN).error,/värava/);const r=f.guest('teine',door,o,'velg-kylas-1',T0+MIN);assert.ok(r.ok,r.error);assert.ok(f.guest('teine',door,o,'velg-kylas-1',T0+MIN).again);assert.ok(f.view('mari',T0+MIN).till-v.till<price*100*(1-R.guests.part)+1)
    assert.match(f.guest('teine',door,{...o,price:1},'velg-kylas-2',T0+MIN).error,/Hind/);assert.ok(f.guest('teine',door,o,'velg-kylas-3',T0+MIN).ok);assert.match(f.guest('teine',door,o,'velg-kylas-4',T0+MIN).error,/aitab/);assert.match(f.guest('mari',door,o,'velg-kylas-5',T0+MIN).error,/enda/)}
})
test('the server repairs the car the city knows, not what a page says of it',()=>{
  const {money,firms}=open();rich(money);rich(money,20000,'teine');firms.remont.buy('mari',door,{...look,price:R.price},'velg-osta-3',T0);firms.remont.act('mari',inside,'put',{n:500},'velg-kassa-3',T0);for(const q of Staff.candidates(firms.remont.view('mari',T0),T0).filter(q=>q.bad!=='late').slice(0,1))firms.remont.act('mari',inside,'hire',{n:q.n},'velg-tool-3',T0)
  const id='own-1',city={rev:1,values:{['ride:'+id]:{id,type:'Car',owner:'p2',wear:1.5,tyres:3,crush:[1],x:1}}},p={id:'p2',uid:'teine',name:'Teine',...door,ride:'Car',speed:0},out=[],w={firms,peers:new Map(),room:()=>city,inRoom:(r,m)=>out.push(m),send:(s,m)=>out.push(m),autod:{get:i=>({id:i,who:'teine'})}},of=firms.remont.shops('x')[0].k,say=(o,now)=>{out.length=0;handler.remont({remont:o},{s:1,p,now,c:{},w});return out.filter(m=>m.remont).at(-1)?.remont}
  const price=guestPrice({},1.5);assert.match(say({op:'fix',of,price:guestPrice({},0),wear:0,key:'velg-parand-1'},T0+MIN).error,/Hind/);const r=say({op:'fix',of,price,key:'velg-parand-2'},T0+MIN);assert.equal(r.did,'fix',r.error);const v=city.values['ride:'+id];assert.equal(v.wear,0);assert.equal(v.tyres,0);assert.equal(v.crush,undefined);assert.equal(v.x,1)
  assert.match(say({op:'fix',of,price,key:'velg-parand-3'},T0+MIN).error,/midagi viga/);city.values['ride:'+id]={...v,wear:1};w.autod.get=i=>({id:i,who:'mari'});assert.match(say({op:'fix',of,price,key:'velg-parand-4'},T0+MIN).error,/enda/);businessTick(w,T0+MIN)
})
test('B2254: the dents its driver has made since getting in count too, for the page asks by them',()=>{
  const {money,firms}=open();rich(money);rich(money,20000,'teine');firms.remont.buy('mari',door,{...look,price:R.price},'velg-osta-5',T0);firms.remont.act('mari',inside,'put',{n:500},'velg-kassa-5',T0);for(const q of Staff.candidates(firms.remont.view('mari',T0),T0).filter(q=>q.bad!=='late').slice(0,1))firms.remont.act('mari',inside,'hire',{n:q.n},'velg-tool-5',T0)
  const id='own-1',city={rev:1,values:{['ride:'+id]:{id,type:'Car',owner:'p2',wear:0,tyres:0,x:1}}},p={id:'p2',uid:'teine',name:'Teine',...door,ride:'Car',speed:0,wear:1.2},out=[],cleared=[],w={firms,peers:new Map(),costs:{clear:i=>cleared.push(i)},room:()=>city,inRoom(){},send:(s,m)=>out.push(m),autod:{get:i=>({id:i,who:'teine'})}},of=firms.remont.shops('x')[0].k
  handler.remont({remont:{op:'fix',of,price:guestPrice({},1.2),key:'velg-parand-5'}},{s:1,p,now:T0+MIN,c:{},w});const r=out.filter(m=>m.remont).at(-1).remont
  assert.equal(r.did,'fix',r.error);assert.equal(r.price,guestPrice({},1.2));assert.deepEqual(cleared,[id])
})
test('shady ones: more money, sometimes an inspector; whoever tells the police is thanked',()=>{
  const b=withCar('klots',{who:'uudo',shady:'number'}),c=b.cars[0];assert.equal(agrees(b,c,'krobe','vana','homme'),1);assert.ok(priceOf(b,c,'klots','aus','uus','homme')>priceOf(b,{...c,shady:''},'klots','aus','uus','homme'))
  const said=[];assert.ok(acts.away(b,{car:1,how:'politsei'},T0,half,k=>said.push(k)).right);assert.deepEqual(said,['told'])
  let visits=0;for(let i=0;i<60;i++){const q=withCar('klots',{who:'uudo',shady:'number'});q.rolls=i;acts.lift(q,{car:1},T0);if(q.visit)visits++}assert.ok(visits>8&&visits<45,visits+'')
})
test('the room: nobody stands in a car, a lift or each other; every place of a car is within reach',()=>{
  const spots=[...[0,1,2,3,4].map(queueAt),...[0,1,2].map(staffAt),hall.spawn,hall.guest];for(const q of spots){assert.ok(Math.abs(q.x)<hall.X-.3&&Math.abs(q.z)<hall.Z-.3);for(const l of lifts)assert.ok(Math.abs(q.x-l.x)>1.9||Math.abs(q.z-l.z)>2.6)}
  spots.forEach((a,i)=>spots.slice(i+1).forEach(c=>assert.ok(Math.hypot(a.x-c.x,a.z-c.z)>.6,JSON.stringify([a,c]))));assert.equal(lifts.length,R.bays+R.more.most)
  for(let i=0;i<4;i++){assert.equal(bayBy(lifts[i].x,-.6,4),i);assert.ok(workAt(i,true).z<workAt(i,false).z);for(const k of placeKeys)assert.ok(Math.hypot(placeAt(i,k,false).x-lifts[i].x,placeAt(i,k,false).z-lifts[i].z)<2.6)}
  assert.equal(isUp({step:'bay',looked:{kapott:'x',ratas:'x'}}),true);assert.equal(isUp({step:'bay',looked:{}}),false);assert.equal(isUp({step:'work',guess:'summuti'}),true)
})
test('five moves by hand: all in the middle is one, all beside it is little, and it takes its time',()=>{
  const go=off=>{let t=1000;const h=Hand.begin(t);while(h.n<Hand.moves.length&&t<1e5){t=Math.max(t,h.from)+swing.period/4+off;Hand.press(h,t,false)}return [Hand.quality(h),t,h]}
  const [good,,h]=go(0),[bad]=go(swing.period/4);assert.equal(good,1);assert.ok(bad<.3);assert.ok(!Hand.over(h,1000+R.hand.least)&&Hand.over(h,1000+Hand.LEAST)&&Hand.LEAST>R.hand.least);assert.equal(Hand.press(Hand.begin(0),100),'')
})
test('words for every state, and lifts: three, then four',()=>{
  const b=withCar();assert.equal(baysOf(b),3);assert.ok(acts.more(b,{},T0).ok);assert.equal(baysOf(b),4);assert.match(acts.more(b,{},T0).error,/Rohkem/);assert.equal(freeBay(b),0);for(const step of ['gate','bay','part','work','done'])assert.ok(stepWord(b,{...b.cars[0],step},T0));assert.equal(MINE,-1);assert.ok(closing(fresh(T0))<R.price);assert.ok(modelOf.Car)
})
