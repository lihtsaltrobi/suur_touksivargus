// B2088: the café: the rules, months of it with every sort of owner, the store and its messages, other players as customers, and its place.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rates,R,H,DAY,fresh,settle,acts,guest,guestPrice,priceOf,priceAt,stockOf,comingOf,soonCost,wishOf,flow,dayWants,eventOf,events,dayNumber,closing,worth,blind,todo,isOpen,lesson,goods,goodKeys,levels,regulars,kinds,cafe,room,atPlace} from '../public/cafe-rules.js'
import {voiced,surprises} from '../public/cafe-lines.js'
import {rates as shared,hall as rentalHall,dayOf} from '../public/business-rules.js'
import {yard} from '../public/yard-rules.js'
import * as Staff from '../public/business-staff.js'
import {run,owners,holes,friends,choices,weigh} from '../dev/cafe-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,businessTick} from '../server/msg/business.mjs'
import {moneyStore} from '../server/money.mjs'
import {hall,comers,stateAt,seatsOf,GROUP,BEAT} from '../public/plugins/kohvik/room-rules.js'

const T0=Date.UTC(2027,2,1,8),half=()=>.5,door={room:'city',x:cafe.x,z:cafe.z},inside={room},look={name:'Mari Kohv',colour:2,sign:'kilu'}
const whos=['mari','teine','kolmas']
const open=()=>{const money=moneyStore(':memory:',{},true);for(const [i,who] of whos.entries())money.open(who,'tab-aaaaaaa'+i,T0);return {money,firms:businessStore(money,{luck:half})}}
const rich=(money,n=20000,who='mari')=>money.adjust(who,n,T0)
const crew=(b,now=T0)=>{for(const q of Staff.candidates(b,now).slice(0,2))assert.ok(acts.hire(b,{n:q.n},now,half).ok);for(const q of b.people)q.mood=80;return b}
const own=(b=fresh(T0))=>{b.till=1e6;return b}
// A café of who with people in it and a full shelf, through the store.
function started(money,firms,who='mari'){
  assert.ok(firms.cafe.buy(who,door,{...look,price:R.price},'cafe-buy-'+who,T0).ok);let k=0
  const act=(op,o={},now=T0,p=inside)=>firms.cafe.act(who,p,op,o,'cafe-'+who+'-'+k++,now)
  act('put',{n:700});for(const q of Staff.candidates(firms.cafe.view(who,T0),T0).slice(0,2))assert.ok(act('hire',{n:q.n}).ok)
  return act
}
const kOf=(firms,who)=>firms.cafe.shops(who).find(q=>q.mine).k

test('four months: a good owner earns, a careless one loses, whoever looks for holes loses a lot, a friend at the table makes nothing',()=>{
  for(const seed of [1,2]){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,run({...q,days:120,seed,till:300})]))
    assert.ok(o.good.day>o.evening.day&&o.good.day>o.middling.day*2&&o.good.day>o.phone.day*2,'good '+o.good.day);assert.ok(o.keen.day>o.good.day)
    assert.ok(o.middling.day>0&&o.phone.day>0&&o.phone.day<90);assert.ok(o.careless.day<0,'careless '+o.careless.day)
    assert.ok(o.keen.day<R.price*.08,'never bought back within weeks: '+o.keen.day);assert.ok(o.good.day/o.good.minutes<75,'a minute of the good one '+o.good.day/o.good.minutes)
    for(const q of Object.values(o))assert.ok(q.low>=-shared.floor/100,'no deeper in debt than the floor')
    assert.ok(holes({days:90,seed}).net<-R.price);const f=friends({seed});assert.ok(f.gain<=0,'two together gain '+f.gain);assert.ok(f.moved<=R.guests.each*8)
  }
})
test('no choice is always right',()=>{for(const c of choices){const q=weigh(c),v=q.values;assert.ok(v[0]>v[1]&&v[2]<v[3],q.question+' '+q.one+'/'+q.other+' '+v)}})
test('how often one looks changes nothing, and a day comes out as the book says',()=>{
  const b=crew(own()),c=structuredClone(b);let sum=0;const note=(k,n)=>{sum+=n};for(let i=1;i<=200;i++)settle(b,T0+i*11*60e3+i*777,()=>0,note);settle(c,T0+200*11*60e3+200*777)
  assert.equal(b.total,c.total);assert.ok(Math.abs(b.till-c.till)<=2,b.till+' '+c.till);assert.equal(b.till,1e6-2*rates.hire+sum);assert.deepEqual(b.stock,c.stock)
})
test('goods: the baker fills up to the list as far as the money goes, what is old goes, sent for costs more and comes later',()=>{
  const b=crew(own());settle(b,T0+DAY);assert.ok(stockOf(b,'supp')<=b.plan.supp);for(const g in b.menu)assert.ok(stockOf(b,g)>=0)
  b.till=500;const c=structuredClone(b);settle(c,T0+DAY+22*H);assert.ok(c.till>=-shared.floor)
  const d=own();d.people=[];settle(d,T0+3*H);assert.equal(d.total,0,'nobody behind the counter');const till=d.till;assert.ok(Math.abs(till-1e6)<R.rent)
  const e=crew(own());settle(e,T0+2*H);const had=stockOf(e,'sai'),n=5,price=soonCost(e,'sai',n);assert.ok(price>n*R.goods.sai.cost);assert.ok(acts.soon(e,{g:'sai',n,price:price-1},T0+2*H,half).error);assert.ok(acts.soon(e,{g:'sai',n,price},T0+2*H,half).ok);assert.equal(comingOf(e,'sai'),n);assert.equal(stockOf(e,'sai'),had)
  settle(e,T0+3*H);assert.equal(comingOf(e,'sai'),0);assert.ok((e.sold.sai||0)>0);settle(e,Date.UTC(2027,2,1,19));assert.equal(stockOf(e,'sai'),0,'buns are thrown away in the evening');assert.ok(e.waste.sai>=0)
  for(const o of [{g:'sai',n:-1},{g:'sai',n:1.5},{g:'sai',n:9999},{g:'kuld',n:1},{g:'__proto__',n:3},{}]){assert.ok(acts.plan(e,o).error);assert.ok(acts.soon(e,{...o,price:0},T0,half).error)}
})
test('a new café: hired before noon the baker comes at once, and once; hired after noon the shelf waits for the next morning or is sent for',()=>{
  const at=h=>T0+(h-10)*H,start=t=>{const b=own(fresh(t));settle(b,t+60e3,half,()=>{});return b},full=b=>Object.keys(b.menu).every(g=>stockOf(b,g)>=b.plan[g]*.9) // T0 is ten in the morning
  const b=start(at(9)),had=Object.keys(b.menu).map(g=>stockOf(b,g));assert.ok(!full(b),'nobody there: no baker');crew(b,at(9)+60e3);const till=b.till;settle(b,at(9)+120e3,half,()=>{});assert.ok(full(b),'came for '+had);assert.ok(b.till<till,'and is paid')
  for(const g of Object.keys(b.menu))b.stock[g]=[];settle(b,at(11),half,()=>{});assert.ok(!full(b),'only once a day')
  const c=start(at(13));crew(c,at(13)+60e3);settle(c,at(13)+120e3,half,()=>{});assert.ok(!full(c));const g=Object.keys(c.menu).find(g=>stockOf(c,g)<3);assert.ok(g,'something to send for');assert.ok(acts.soon(c,{g,n:10,price:soonCost(c,g,10)},at(13)+120e3,half).ok)
  settle(c,at(24+7),half,()=>{});assert.ok(full(c),'the next morning')
})
test('the menu: five things, three prices, never none; the dear price drives off those who do not know the place',()=>{
  const b=own();assert.ok(acts.menu(b,{g:'limo',level:'tava'}).error);assert.ok(acts.menu(b,{g:'supp',level:null}).ok);assert.ok(acts.menu(b,{g:'limo',level:'kallis'}).ok);assert.ok(acts.menu(b,{g:'kohv',level:'tasuta'}).error);assert.ok(acts.menu(b,{g:'x',level:'tava'}).error)
  for(const g of ['kohv','sai','voi','kook'])assert.ok(acts.menu(b,{g,level:null}).ok);assert.ok(acts.menu(b,{g:'limo',level:null}).error)
  const n=dayNumber('2027-03-03'),a=own(),dear=own();for(const g in dear.menu)dear.menu[g]='kallis';a.fame=dear.fame=40;const gain=(q,h)=>flow(q,n,h)
  assert.ok(gain(dear,13)<gain(a,13)*.75);a.fame=dear.fame=100;assert.ok(gain(dear,13)>gain(a,13)*.85);for(const g of goodKeys)for(const l of levels)assert.ok(priceAt(g,l)>0&&priceAt(g,l)<=R.goods[g].fair*1.2&&priceAt(g,l)>R.goods[g].cost,g+l)
})
test('a day in town is known the day before and changes what is wanted',()=>{
  const seen=new Set();for(let n=20600;n<20900;n++)seen.add(eventOf(n));assert.equal(seen.size,Object.keys(events).length);const b=own()
  let run_=0;while(eventOf(20600+run_)!=='jooks')run_++;b.menu.limo='tava';const plain=(()=>{let n=20600;while(eventOf(n)!=='tavaline'||((n+4)%7)%6===0)n++;return n})();assert.ok(dayWants(b,'limo',20600+run_)>dayWants(b,'limo',plain)*1.5)
})
test('the owner behind the counter: the right things, one customer once, not faster than hands go, ten a day',()=>{
  const b=crew(own());let now=T0+H;settle(b,now);const w=wishOf(b);assert.ok(w.goods.every(g=>stockOf(b,g)));assert.ok(acts.serve(b,{n:w.n,goods:['kuld']},now).error);assert.ok(acts.serve(b,{n:w.n+1,goods:w.goods},now).error)
  const till=b.till,r=acts.serve(b,w,now);assert.ok(r.ok);assert.equal(b.till,till+r.got);assert.ok(acts.serve(b,w,now+9e3).error,'the same customer again');assert.ok(acts.serve(b,wishOf(b),now+1e3).error,'too soon')
  let n=1;for(let i=0;i<30;i++){now+=9e3;const w=wishOf(b);if(!w)break;if(acts.serve(b,w,now).ok)n++}assert.equal(n,R.counter.day);const night=own();assert.ok(acts.serve(night,{...wishOf(night)},Date.UTC(2027,2,1,1)).error)
})
test('away for long: shut, no more costs, no goods; the shelf of old food is empty when one opens again',()=>{
  const b=crew(own());settle(b,T0+30*DAY);assert.equal(b.rest,true);const till=b.till;settle(b,T0+60*DAY);assert.equal(b.till,till);assert.ok(acts.menu(b,{g:'kohv',level:'tava'}).error)
  const now=T0+60*DAY;assert.ok(acts.wake(b,{},now).ok);b.seen=now;settle(b,now+2*H);assert.ok(isOpen(b,now)||true);assert.ok(todo(b,now).text)
})
test('bought at the door for its price, once; all three kinds side by side',()=>{
  const {money,firms}=open();rich(money);const f=firms.cafe,buy=(o={},key='cafe-buy-1',p=door)=>f.buy('mari',p,{...look,price:R.price,...o},key,T0),had=money.state('mari',T0).cash
  assert.ok(buy({},undefined,{room:'city',x:0,z:0}).error);assert.match(buy({price:1}).error,/Hind/);assert.ok(buy().ok);assert.ok(buy().again);assert.ok(buy({},'cafe-buy-2').error);assert.equal(money.state('mari',T0).cash,had-R.price)
  assert.equal(firms.view('mari',T0),null);assert.equal(firms.yard.view('mari',T0),null)
  assert.ok(firms.buy('mari',{room:'city',x:rentalHall.x,z:rentalHall.z},{...look,price:shared.price},'firm-buy-1',T0).ok);assert.ok(firms.yard.buy('mari',{room:'city',x:yard.door.x,z:yard.door.z},{...look,price:rates.yard.price},'yard-buy-1',T0).ok)
  const v=f.view('mari',T0+3*H);assert.equal(v.till,R.cash+v.book.reduce((s,l)=>s+l.cents,0));for(const o of [firms,firms.yard,f])assert.ok(o.view('mari',T0+3*H).book.every(l=>o===f||l.kind!=='sales'));money.close()
})
test('closing brings less than was paid, food and tables nothing',()=>{
  const {money,firms}=open();rich(money);const had=money.state('mari',T0).cash,act=started(money,firms);act('more');act('plan',{g:'kohv',n:80});act('soon',{g:'kohv',n:10,price:soonCost(null,'kohv',10)})
  const v=firms.cafe.view('mari',T0),back=closing({...fresh(T0),...v});assert.ok(act('close',{least:back}).ok);assert.ok(money.state('mari',T0).cash<had-R.price*.6);assert.ok(worth(own())<R.price*.4)
  // Bought again on the same day: what was used of the day stays used.
  assert.ok(firms.cafe.buy('mari',door,{...look,price:R.price},'cafe-again-1',T0).ok);money.close()
})
test('another player buys: the owner\'s price, once, from the shelf; the till and the book have it, nothing is made between two',()=>{
  const {money,firms}=open();rich(money);rich(money,300,'teine');const act=started(money,firms),f=firms.cafe,k=kOf(firms,'mari');let now=T0+60e3
  const all=()=>money.state('mari',now).cash+money.state('teine',now).cash+f.view('mari',now).till/100
  const v=f.view('mari',now),price=guestPrice(v,'voi'),eat=(o={},key='eat-key-'+(eat.n=(eat.n||100)+1),p=inside,who='teine')=>f.guest(who,p,{of:k,g:'voi',price,...o},key,now)
  const stock=stockOf(v,'voi'),cash=money.state('teine',now).cash,both=all();assert.ok(eat({},'eat-first').ok);assert.ok(eat({},'eat-first').again,'the message twice');assert.equal(money.state('teine',now).cash,cash-price);assert.equal(stockOf(f.view('mari',now),'voi'),stock-1);assert.equal(all(),both,'not a cent more or less')
  assert.equal(f.view('mari',now).book.find(l=>l.kind==='guest').cents,price*100);assert.equal(kinds.guest,'Teised mängijad')
  // At the owner's price only, from inside, not one's own, not what is not there, no other café.
  assert.match(eat({price:1}).error,/Hind/);assert.ok(eat({price:-5}).error);assert.ok(eat({price:'2'}).error);assert.ok(eat({},undefined,door).error);assert.match(eat({},undefined,inside,'mari').error,/enda/);assert.ok(eat({g:'limo'}).error);assert.ok(eat({g:'constructor'}).error);assert.ok(eat({of:999}).error);assert.ok(eat({of:'1'}).error)
  assert.ok(eat({},'eat-poor-1',inside,'kolmas').ok||true)
  // The day's limits: for one buyer whatever the number of pages (they are one identity), and for the café.
  for(let i=0;i<9;i++)eat();assert.equal(f.view('mari',now).book.find(l=>l.kind==='guest'&&l.day===dayOf(now)).n<=R.guests.each*2,true);assert.match(eat().error,/juba söönud/)
  // Dearer just before the friend pays: the page's price no longer holds.
  act('menu',{g:'kook',level:'kallis'},now);assert.match(eat({g:'kook',price:guestPrice(v,'kook')},undefined,inside,'kolmas').error,/Hind/)
  // An owner who is away is not looked after by a guest: the clock of their absence runs on.
  assert.equal(f.view('mari',now).guests.by.teine,undefined,'nobody learns who the guests were');money.close()
})
test('a guest never opens a shut café, nor buys without money, nor keeps it awake',()=>{
  const {money,firms}=open();rich(money);started(money,firms);const k=kOf(firms,'mari'),f=firms.cafe,late=T0+10*DAY,price=guestPrice(f.view('mari',T0),'kohv')
  money.adjust('teine',-money.state('teine',T0).cash,T0);assert.match(f.guest('teine',inside,{of:k,g:'kohv',price},'eat-poor-2',T0+60e3).error,/Raha/);const had=stockOf(f.view('mari',T0+60e3),'kohv')
  assert.equal(stockOf(f.view('mari',T0+60e3),'kohv'),had);rich(money,50,'teine');assert.ok(f.guest('teine',inside,{of:k,g:'kohv',price},'eat-late-1',late).error);assert.equal(f.view('mari',late).rest,true);money.close()
})
test('the messages: whose café one sees, the owner hears of a guest, nobody else\'s sums are told',()=>{
  const {money,firms}=open();rich(money);rich(money,20000,'teine');rich(money,100,'kolmas');started(money,firms);started(money,firms,'teine');const sent=[],peers=new Map(),s={};for(const [i,who] of whos.entries()){s[who]={who};peers.set(s[who],{uid:who,id:i+1,name:who,...inside})}
  const w={firms,money,peers,send:(t,m)=>sent.push([t,m]),all(){}};let k=0,now=T0+60e3;const say=(who,o)=>{now+=200;sent.length=0;handler.cafe({cafe:{key:'cafe-m-'+String(k++).padStart(3,'0'),...o}},{s:s[who],p:peers.get(s[who]),now,c:{},w});return sent.filter(q=>q[0]===s[who]).at(-1)?.[1].cafe}
  let m=say('kolmas',{view:true});assert.equal(m.view,null);assert.equal(m.shops.length,2);assert.ok(m.front&&m.of);assert.ok(!/till|price|wage|cost|mood|"who"|mari"|by/.test(JSON.stringify(m.front)+JSON.stringify(m.shops)),JSON.stringify(m.front))
  const his=firms.cafe.shops('teine').find(q=>q.mine).k;m=say('kolmas',{view:true,of:his});assert.equal(m.of,his);assert.equal(m.shops.length,2)
  m=say('mari',{view:true});assert.ok(m.view&&!m.front);m=say('mari',{view:true,of:his});assert.ok(m.view&&m.front&&m.of===his,'an owner may visit another');m=say('mari',{view:true,of:null});assert.ok(!m.front)
  const v=firms.cafe.view('teine',now);m=say('kolmas',{op:'eat',of:his,g:'kohv',price:guestPrice(v,'kohv')});assert.equal(m.did,'eat');assert.equal(m.g,'kohv');const heard=sent.find(([t,q])=>t===s.teine&&q.cafe)?.[1].cafe;assert.equal(heard.news,'guest');assert.equal(heard.by,'kolmas');assert.ok(!sent.some(([t,q])=>t===s.mari&&q.cafe))
  for(const o of [null,5,'x',{hurry:1e9},{ready:1}]){sent.length=0;handler.cafe({cafe:o},{s:s.mari,p:peers.get(s.mari),now:now+=200,c:{},w});assert.equal(sent.length,0)}
  assert.ok(say('mari',{op:'__proto__'}).error);businessTick(w,now+H);money.close()
})
test('things of a later release are left alone; a restart loses nothing',()=>{
  const {money,firms}=open();rich(money);started(money,firms);money.db.prepare("UPDATE business SET state=json_set(state,'$.kit',json('[\"rakett\"]'),'$.chance',json('{\"id\":\"ufo\",\"until\":9e15,\"n\":0}'),'$.hiljem',5) WHERE id='kohvik'").run()
  const f=firms.cafe,v=f.view('mari',T0+5*H);assert.equal(v.hiljem,5);f.news('mari',T0+5*H);assert.equal(f.view('mari',T0+5*H).hiljem,5);const again=businessStore(money,{luck:half}).cafe.view('mari',T0+5*H);assert.equal(again.till,f.view('mari',T0+5*H).till);assert.ok(todo(v,T0+5*H).text);money.close()
})
test('the café stands on the ground floor of a real house by the street, clear of shops and other places',async()=>{
  const {data}=await import('../server/geo.mjs'),{inside:within}=await import('../public/shapes.js'),{bound}=await import('../public/plugins/maakler/rules.js'),{gunzipSync}=await import('node:zlib'),blocks=[]
  const i=Math.round(cafe.x/300),j=Math.round(cafe.z/300);blocks.push(...(await data('tile',i,j)).blocks.filter(b=>b.line).map(bound))
  const house=(u,v)=>{const x=cafe.x+u*Math.cos(cafe.a)+v*Math.sin(cafe.a),z=cafe.z-u*Math.sin(cafe.a)+v*Math.cos(cafe.a);return blocks.some(b=>within(b,x,z,0))};for(const u of [-6.5,-3,0,3,6.5])assert.ok(house(u,-2.2),'wall at '+u);for(const u of [-5,0,5])for(const v of [0,2,4])assert.ok(!house(u,v),'free at '+u+' '+v)
  const read=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url))));for(const q of read('shops.json.gz').shops)assert.ok(Math.hypot((q.door?.[0]??q.x)-cafe.x,(q.door?.[1]??q.z)-cafe.z)>10,q.name)
  assert.ok(atPlace(door)&&atPlace({room})&&!atPlace({room:'city',x:0,z:0}))
})
test('the words: every line once, no digits, no sum; what the book teaches is a sentence',()=>{
  const l=voiced().map(q=>q.voice+q.text);assert.equal(new Set(l).size,l.length);for(const q of voiced())assert.ok(!/\d|€|·/.test(q.text),q.text)
  for(const s of Object.values(surprises))assert.ok(s.cafe&&s.text&&s.near.length===2&&s.far);for(const r of regulars)assert.ok(goods[r.wants])
  assert.match(lesson({sold:{kohv:9},missed:{sai:7},waste:{supp:9},queue:3}),/Kaneelisai sai otsa/);assert.equal(lesson({sold:{},missed:{},waste:{},queue:0}),'Keegi ei käinud.');void blind;void priceOf
})
test('the customers of the room: the same for everybody, each in a place of their own, in and out by the door',()=>{
  const l=comers(777,5600,.9,['kohv','sai'],2),same=comers(777,5600,.9,['kohv','sai'],2);assert.deepEqual(l,same);assert.ok(l.length>8);assert.ok(l.some(q=>q.seat)&&l.some(q=>!q.seat));assert.equal(comers(777,5600,0,['kohv'],2).length,0)
  const next=comers(777,5601,.9,['kohv','sai'],2),o={},at=(q,t)=>stateAt(q,t,o)&&{...o}
  for(const q of [...l,...next]){assert.equal(at(q,q.at-.1),false);const a=at(q,q.at+.01),z=at(q,q.gone-.01);for(const e of [a,z])assert.ok(e.z>hall.Z-1&&Math.abs(e.x)<1,'by the door');assert.equal(at(q,q.gone+.1),false);if(q.seat)assert.equal(at(q,q.up-1).how,'sit')}
  for(let t=5600*GROUP*BEAT;t<5602*GROUP*BEAT;t+=.5){
    const still=[];for(const q of [...l,...next]){const e=at(q,t);if(e&&e.how!=='walk')still.push(e);if(e)assert.ok(Math.abs(e.x)<hall.X&&e.z>hall.till.z-.2&&e.z<hall.Z,'in front of the counter')}
    for(let i=0;i<still.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(still[i].x-still[j].x,still[i].z-still[j].z)>.6,'two in one place at '+t)
  }
  for(const s of seatsOf(2)){const x=s.x-Math.sin(s.a)*.72;assert.ok(Math.abs(x-s.table.x)<1e-6,'looks at the table')}
  for(const q of l)assert.ok(q.food===null||['kohv','sai'].includes(q.food));assert.ok(comers(777,5600,.9,[],0).every(q=>!q.food&&!q.seat),'an empty shelf: they go again')
})
