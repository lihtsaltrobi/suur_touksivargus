// B2091: the submarine yard: the rules, months of it with every sort of owner, the store and its messages, launch and trial, and its place.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rates,R,H,DAY,fresh,settle,acts,offers,priceOf,needOf,goes,result,leakCost,dropCost,closing,worth,mayClose,blind,todo,yard,at,quay,atPlace,showLong,clients,models,stages,room,kinds} from '../public/yard-rules.js'
import {voiced,surprises,said} from '../public/yard-lines.js'
import {voiced as rental} from '../public/business-lines.js'
import {rates as shared,hall as rentalHall,dayOf} from '../public/business-rules.js'
import * as Staff from '../public/business-staff.js'
import {launchOf,trialOf,path,confettiAt,tune} from '../public/yard-launch-rules.js'
import {hall,floor,workAt,waitAt} from '../public/plugins/laevatehas/hall-rules.js'
import {run,owners,holes,choices,weigh} from '../dev/yard-year.mjs'
import {businessStore} from '../server/business.mjs'
import {business as handler,businessTick} from '../server/msg/business.mjs'
import {moneyStore} from '../server/money.mjs'

const T0=Date.UTC(2027,2,1,8),half=()=>.5,door={room:'city',x:yard.door.x,z:yard.door.z},look={name:'Mari Laevad',colour:2,sign:'kilu'}
const open=()=>{const money=moneyStore(':memory:',{},true);for(const [i,who] of ['mari','teine'].entries())money.open(who,'tab-aaaaaaa'+i,T0);return {money,firms:businessStore(money,{luck:half})}}
const rich=(money,n=20000,who='mari')=>money.adjust(who,n,T0)
const own=(b=fresh(T0))=>{b.till=1e6;return b}
const with2=b=>{for(const q of Staff.candidates(b,T0).slice(0,2))assert.ok(acts.hire(b,{n:q.n},T0,half).ok);return b}
const begun=(b=with2(own()))=>{assert.ok(acts.order(b,{n:offers(b,T0)[0].n},T0,half).ok);for(const [what,from] of [['steel','ladu'],['motor','tramm']])assert.ok(acts.buy(b,{what,from,price:priceOf(b,what,from,T0)},T0,half).ok);return b}
// Lets it be built, looked at twice a day.
function built(b,until='ready',now=T0){
  for(let i=0;i<200&&b.ship.stage!==until;i++){now+=3*H;settle(b,now);b.seen=now;if(b.ship.ready)acts.next(b,{},now,half);if(b.till<5e4)b.till=2e5;for(const q of b.people)q.mood=80}
  assert.equal(b.ship.stage,until);return now
}

test('four months: a good owner earns, a careless one loses, whoever looks for holes loses a lot',()=>{
  for(const seed of [1,2]){
    const o=Object.fromEntries(Object.entries(owners).map(([k,q])=>[k,run({...q,days:120,seed,till:600})]))
    assert.ok(o.good.day>o.phone.day*1.8&&o.good.day>o.middling.day*1.8,'good '+o.good.day);assert.ok(o.keen.day>o.good.day)
    assert.ok(o.middling.day>0&&o.phone.day>0);assert.ok(o.careless.day<0,'careless '+o.careless.day)
    assert.ok(o.keen.day<R.price*.04,'never bought back within weeks: '+o.keen.day);assert.ok(o.good.day/o.good.minutes<60,'a minute of the good one '+o.good.day/o.good.minutes)
    assert.ok(o.good.each>=3.5&&o.good.each<=7,'a ship takes some days: '+o.good.each)
    for(const q of Object.values(o))assert.ok(q.low>=-shared.floor/100,'no deeper in debt than the floor')
    assert.ok(holes({days:90,seed}).net<-R.price)
  }
})
test('no choice is always right',()=>{for(const c of choices){const q=weigh(c),v=q.values;assert.ok(v[0]>v[1]&&v[2]<v[3],q.question+' '+q.one+'/'+q.other+' '+v)}})
test('one ship from the order to the hand-over, and how often one looks changes nothing',()=>{
  const b=begun(),c=structuredClone(b);for(let i=1;i<=40;i++)settle(b,T0+i*H/2);settle(c,T0+20*H);assert.ok(Math.abs(b.ship.done-c.ship.done)<1e-6);assert.ok(Math.abs(b.till-c.till)<=1)
  let now=built(b),had=b.till;assert.match(acts.trial(b,{},now,half).error,/vees/);assert.match(acts.hand(b,{},now,half).error,/./)
  assert.ok(acts.launch(b,{party:true},now,half).ok);assert.equal(b.till,had-R.party);assert.ok(acts.launch(b,{party:true},now,half).error,'once')
  const t=acts.trial(b,{},now,half);assert.ok(t.ok);assert.equal(b.ship.trial.leaks,t.leaks);had=b.till
  const {off,get}=result(b.ship);assert.equal(off+get,b.ship.price-b.ship.first);assert.ok(off<=b.ship.price*R.worst+100);const h=acts.hand(b,{},now,half);assert.ok(h.ok);assert.equal(b.till,had+get);assert.equal(b.ship,null);assert.equal(b.built,1);assert.equal(b.log.length,1)
})
test('nothing goes on without steel, an engine, people or the owner\'s look',()=>{
  const b=with2(own());acts.order(b,{n:offers(b,T0)[0].n},T0,half);settle(b,T0+5*H);assert.equal(b.ship.done,0);assert.ok(!goes(b.ship))
  const c=begun();settle(c,T0+30*H);c.seen=T0+30*H;assert.ok(c.ship.done<=needOf(c.ship));assert.equal(c.ship.stage,'hull','waits for the owner')
  const d=begun(own());settle(d,T0+20*H);assert.equal(d.ship.done,0,'nobody works there')
})
test('late costs the till a fine by the day, up to a week, and never the purse; a long absence stops it all',()=>{
  const b=begun(own()),due=b.ship.due;b.seen=due+DAY*9;settle(b,due+DAY*9);assert.ok(b.ship.fined>0);assert.ok(b.ship.fined<=b.ship.late*R.lateMost);assert.ok(b.till>=-shared.floor)
  const c=begun();settle(c,T0+30*DAY);assert.equal(c.rest,true);const till=c.till;settle(c,T0+60*DAY);assert.equal(c.till,till,'a shut yard costs nothing')
})
test('leaks: a hurry and scrap leave more, a pressure test finds them before the client does',()=>{
  const of=(pace,steel,test)=>{const b=with2(own());acts.order(b,{n:offers(b,T0)[0].n},T0,half);acts.buy(b,{what:'steel',from:steel,price:priceOf(b,'steel',steel,T0)},T0,half);acts.buy(b,{what:'motor',from:'tramm',price:priceOf(b,'motor','tramm',T0)},T0,half);acts.pace(b,{pace},T0,half)
    let now=built(b);if(test){assert.ok(acts.check(b,{},now,half).ok);assert.match(acts.launch(b,{party:false},now,half).error,/Surveproov/);for(let i=0;i<40&&(b.ship.check||b.ship.found);i++){now+=2*H;settle(b,now);b.seen=now;b.till=Math.max(b.till,1e5)}}
    acts.launch(b,{party:false},now,half);return acts.trial(b,{},now,half).leaks}
  const calm=of('hoolas','ladu'),wild=of('kiire','vana');assert.ok(wild>calm*2,calm+' / '+wild);assert.ok(of('kiire','vana',true)<wild/2)
})
test('what the page gets tells neither the leaks nor the engine before the trial',()=>{
  const b=begun();b.ship.hid=7;b.ship.trouble=1;const s=JSON.stringify(blind(structuredClone(b)));assert.ok(!/"dice":[1-9]|"rolls":[1-9]/.test(s));assert.ok(!/"hid":7/.test(s)&&!/"trouble":1/.test(s))
})
test('bought at the door for its price, once; both kinds side by side in one book each',()=>{
  const {money,firms}=open();rich(money);const f=firms.yard,buy=(o={},key='yard-buy-1',p=door)=>f.buy('mari',p,{...look,price:R.price,...o},key,T0),had=money.state('mari',T0).cash
  assert.ok(buy({},undefined,{room:'city',x:0,z:0}).error);assert.match(buy({price:shared.price}).error,/Hind/);assert.ok(buy().ok);assert.ok(buy().again);assert.ok(buy({},'yard-buy-2').error)
  assert.equal(money.state('mari',T0).cash,had-R.price);assert.equal(firms.view('mari',T0),null,'no rental came with it');assert.ok(f.buy('teine',door,{...look,price:R.price},'yard-buy-3',T0).error,'without money')
  assert.ok(firms.buy('mari',{room:'city',x:rentalHall.x,z:rentalHall.z},{...look,name:'Kiire Kilu',price:shared.price},'firm-buy-1',T0).ok)
  assert.equal(f.view('mari',T0).name,'Mari Laevad');assert.equal(firms.view('mari',T0).name,'Kiire Kilu')
  const n=offers(f.view('mari',T0),T0)[0].n;assert.ok(f.act('mari',door,'order',{n},'yard-a-001',T0).ok);assert.ok(f.act('mari',door,'order',{n},'yard-a-001',T0).again)
  const v=f.view('mari',T0+2*H);assert.equal(v.till,R.cash+v.book.reduce((s,l)=>s+l.cents,0));assert.ok(!firms.view('mari',T0+2*H).book.some(l=>l.kind==='first'),'each its own book');assert.ok(firms.act('mari',door,'order',{n},'yard-a-002',T0).error,'the rental takes no ships');money.close()
})
test('the first payment is no gift: taken out and the yard closed, one has lost',()=>{
  const {money,firms}=open();rich(money);const f=firms.yard,had=money.state('mari',T0).cash;f.buy('mari',door,{...look,price:R.price},'yard-buy-1',T0);let k=0
  const act=(op,o={},now=T0)=>f.act('mari',door,op,o,'yard-h-'+k++,now);for(const q of [1,2,3]){void q;const o=offers(f.view('mari',T0),T0)[0];if(o)act('order',{n:o.n})}
  act('take',{n:500});const v=f.view('mari',T0),back=closing({...fresh(T0),...v});assert.ok(act('close',{least:back}).ok);assert.equal(f.view('mari',T0),null);assert.ok(money.state('mari',T0).cash<had-R.price*.4)
  assert.ok(worth(own())<R.price);assert.ok(dropCost({first:50000,price:100000})>50000);money.close()
})
test('launch and trial: told to everybody, one at a time, and without a sum',()=>{
  const {money,firms}=open();rich(money);rich(money,20000,'teine');const f=firms.yard,sent=[],a={},b={},p={uid:'mari',id:1,...door},q={uid:'teine',id:2,...door},peers=new Map([[a,p],[b,q]])
  const w={firms,money,peers,send:(t,m)=>sent.push([t,m]),all:m=>{for(const t of peers.keys())sent.push([t,m])}};let k=0,now=T0
  const say=(s,o)=>{now+=200;sent.length=0;handler.yard({yard:{key:'yard-s-'+String(k++).padStart(3,'0'),...o}},{s,p:peers.get(s),now,c:{},w});return sent}
  for(const s of [a,b])assert.ok(say(s,{op:'found',...look,price:R.price}).some(([t,m])=>t===s&&m.yard.did==='found'))
  for(const who of ['mari','teine']){const ship={...begun().ship,stage:'ready',done:0};money.db.prepare("UPDATE business SET till=50000,state=json_set(state,'$.ship',json(?)) WHERE who=? AND id='laevatehas'").run(JSON.stringify(ship),who)}
  say(a,{op:'launch',party:true});const told=sent.filter(([,m])=>m.yard.show&&!('view' in m.yard));assert.equal(told.length,2);assert.equal(told[0][1].yard.show.kind,'launch');assert.ok(!/till|price|book/.test(JSON.stringify(told[0][1])))
  assert.match(say(b,{op:'launch',party:false})[0][1].yard.error,/teise laeva/);now+=showLong.launch*1000;assert.equal(say(b,{op:'launch',party:false}).find(([t,m])=>t===b&&m.yard.did)?.[1].yard.did,'launch')
  for(const o of [null,5,'x',{hurry:1e9}]){sent.length=0;handler.yard({yard:o},{s:a,p,now:now+=200,c:{},w});assert.equal(sent.length,0)}
  assert.ok(say(a,{op:'__proto__'})[0][1].yard.error)
  // A stranger sees the ship and the people, no money.
  const c={},r={uid:'kolmas',...door};peers.set(c,r);say(c,{view:true});const front=JSON.stringify(sent[0][1].yard.front);assert.ok(front.includes('Mari Laevad'));assert.ok(!/till|price|wage|cost|first|hid|mood/.test(front),front)
  businessTick(w,now+H);money.close()
})
test('things of a later release are left alone, in the rental and in the yard',()=>{
  const {money,firms}=open();rich(money);firms.yard.buy('mari',door,{...look,price:R.price},'yard-buy-1',T0);firms.buy('mari',{room:'city',x:rentalHall.x,z:rentalHall.z},{...look,price:shared.price},'firm-buy-1',T0)
  money.db.prepare("UPDATE business SET state=json_set(state,'$.kit',json('[\"rakett\"]'),'$.chance',json('{\"id\":\"ufo\",\"until\":9e15,\"n\":0}'),'$.hiljem',5)").run();money.db.prepare("INSERT INTO business_book(who,id,day,kind,cents,n) SELECT who,id,?,'ufo',5,1 FROM business").run(dayOf(T0))
  for(const f of [firms,firms.yard]){assert.ok(f.view('mari',T0+H));f.news('mari',T0+H);assert.equal(f.view('mari',T0+H).hiljem,5);assert.ok(f.front(['mari'],T0+H));f.act('mari',door,'meet',{id:'ufo',way:'far'},'k-'+f.view('mari',T0).name.length+(f===firms?'a':'b')+'-0001',T0+H)}
  assert.ok(!kinds.ufo);assert.ok(todo(own(),T0).text);money.close()
})
test('the launch and the trial by the clock: out of the gate, into the water, home again',()=>{
  for(const m of Object.values(models))for(const party of [true,false]){
    let last=-99;for(let t=0;t<showLong.launch;t+=.25){const q=launchOf(t,m.long,quay,party,{});assert.ok(q.v>=last-1e-9&&q.v-last<4||last===-99,'on at '+t+' '+q.v);last=q.v;if(q.v+m.long/2>-1&&q.v-m.long/2<1)assert.ok(q.open>.95,'the gate is open at '+t);assert.ok(Number.isFinite(q.pitch+q.roll+q.bob+q.splash))}
    assert.ok(Math.abs(last-path.moored(m.long))<1e-6);assert.equal(launchOf(showLong.launch-1,m.long,quay,party,{}).open,0)
    for(const motor of [0,1]){let was=null;for(let t=0;t<=showLong.trial;t+=.25){const q=trialOf(t,path.moored(m.long),3,motor,{});if(was!=null)assert.ok(Math.abs(q.v-was)<1.6,'no jump at '+t+': '+(q.v-was));was=q.v;assert.ok(q.down>=0&&q.down<=1)}assert.ok(Math.abs(was-path.moored(m.long))<1e-6)}
  }
  const q={};for(let i=0;i<140;i++){confettiAt(i,12,q);assert.ok(Number.isFinite(q.x+q.y+q.z)&&Math.abs(q.x)<14)}for(let n=0;n<256;n++)for(const e of tune(n))assert.ok(e.v&&e.g>0)
})
test('the hall: a floor one can climb, people clear of the ship and of each other',()=>{
  const {stairs:s,office:o}=hall;let y=0;for(let z=s.z1+.5;z>o.z1-1;z-=.05){const h=floor(s.x,z);assert.ok(h>=y-1e-9&&h-y<.1,'step at '+z);y=h}assert.equal(y,o.floor);assert.equal(floor(0,0),0);assert.equal(floor(hall.desk.x,hall.desk.z),o.floor)
  for(const m of Object.values(models)){assert.ok(m.wide*2<hall.gate.half*2-1);for(let i=0;i<3;i++){const q=workAt(i,m.wide);assert.ok(Math.abs(q.x-hall.ship.x)>m.wide);for(let j=0;j<i;j++)assert.ok(Math.hypot(q.x-workAt(j,m.wide).x,q.z-workAt(j,m.wide).z)>1.5)}}
  assert.ok(waitAt(0).x>o.x1)
})
test('the yard stands at a real house by the water, clear of shops, and the slip is clear of houses',async()=>{
  const {data}=await import('../server/geo.mjs'),{inside}=await import('../public/shapes.js'),{bound}=await import('../public/plugins/maakler/rules.js'),{gunzipSync}=await import('node:zlib'),blocks=[]
  for(const i of new Set([-1,0].concat(Math.round(yard.x/300))))for(const j of new Set([Math.floor(yard.z/300),Math.ceil(yard.z/300)]))blocks.push(...(await data('tile',i,j)).blocks.filter(b=>b.line).map(bound))
  const house=(u,v)=>{const q=at(u,v);return blocks.some(b=>inside(b,q.x,q.z,0))};for(const u of [-6,-3,0,3,6])assert.ok(house(u,-2.5),'wall at '+u);for(const u of [-4,0,4])for(const v of [1,6,12])assert.ok(!house(u,v),'free at '+u+' '+v)
  const read=f=>JSON.parse(gunzipSync(readFileSync(new URL('../server/'+f,import.meta.url))))
  for(const q of read('shops.json.gz').shops)assert.ok(Math.hypot(q.door[0]-yard.x,q.door[1]-yard.z)>8);assert.ok(atPlace(door)&&atPlace({room})&&!atPlace({room:'city',x:0,z:0}))
})
test('the words: every line once, no digits, no sum',()=>{
  const l=voiced().map(q=>(q.speaker||q.voice||'')+q.text);assert.equal(new Set(l).size,l.length);const old=new Set(rental().map(q=>q.text));void old
  for(const q of voiced())assert.ok(!/\d|€|·/.test(q.text),q.text);for(const s of Object.values(surprises))assert.ok(s.text&&s.near.length&&s.far);assert.ok(said.hull.m&&said.hull.w);assert.equal(Object.keys(clients).length,3);assert.ok(stages.length===7&&leakCost({price:100000,leak:.1},2)===20000&&mayClose(own())==='')
})
