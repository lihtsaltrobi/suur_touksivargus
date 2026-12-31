// B1945: the courier job: the time from the walk's length, the pay from the seconds saved and the parcel's state, its
// limits, what happens on the way, and that a page cannot talk the server into anything.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/courier-rules.js'
import {caps} from '../public/earn-rules.js'
import {WALK,SPRINT} from '../public/boost.js'
import {graph} from '../public/taxi.js'
import {courierKeeper,region,streets,rainAt,near} from '../server/courier.mjs'
import {courier as handler,courierTick} from '../server/msg/courier.mjs'
import {moneyStore,start as startCash} from '../server/money.mjs'
import {data} from '../server/geo.mjs'

const [first,second,third]=R.routes
const T0=1e12
// Straight footpaths every 30 m round a place: a small town for the planner.
function town(at){
  const ways=[]
  for(let k=-10;k<=10;k++){
    ways.push({width:2,line:Array.from({length:21},(_,i)=>[at.x+(i-10)*30,at.z+k*30])})
    ways.push({width:2,line:Array.from({length:21},(_,i)=>[at.x+k*30,at.z+(i-10)*30])})
  }
  return region(graph(ways,.5),[[at.x+30,at.z+60,'Telliskivi','60/2','office','']])
}
// A random that gives these numbers, then .99.
const dice=(...l)=>()=>l.length?l.shift():.99
function setup({random=dice(),rain=()=>0,tier=()=>0,kinds,more}={}){
  const paid=[],k=courierKeeper({around:async at=>town(at),pay:(uid,n)=>{paid.push(n);return {cash:n}},tier,rain,random,more})
  const p={uid:'u1',room:'city',ride:'',x:first.from.x,y:0,z:first.from.z,health:100,fall:0}
  const me={k,p,paid,now:T0,
    go:q=>{p.x=q.x;p.z=q.z},
    tick(ms=250){me.now+=ms;return k.tick(me.now,uid=>uid===p.uid?p:undefined)[0]||{}},
    async begin(){await k.take(p,me.now);me.go(k.view('u1').from);return k.pick(p,me.now)},
    view:()=>k.view('u1'),left:()=>(k.view('u1').until-me.now)/1000}
  return me
}

test('the time fits the walk: a sprint saves seconds, walking all the way is late',()=>{
  for(const metres of [150,311,600,1200]){
    const t=R.timeFor(metres)
    assert.ok(metres/SPRINT<t-5,'sprint '+metres);assert.ok(metres/WALK>t,'walk '+metres)
  }
  assert.ok(R.timeFor(600)>R.timeFor(300));assert.equal(R.timeFor(300,true)-R.timeFor(300),R.train)
})
test('the real streets: Industry62 to Balti jaam is measured along the paths',async()=>{
  const {gunzipSync}=await import('node:zlib'),of=streets({load:async(i,j)=>JSON.parse(gunzipSync(await data('walks',i,j)))})
  const area=await of(first.to),m=area.length(first.from,first.to),t=R.timeFor(m)
  assert.ok(m>R.gap(first.from,first.to)&&m<450,m);assert.ok(t>=45&&t<=70,t)
  assert.equal(await of(first.to),area,'made once')
  let found=0
  for(let i=0;i<20;i++){
    const q=area.moved(first.to,Math.random),e=area.second(first.from,first.to,Math.random)
    if(q){found++;assert.ok(R.gap(q,first.to)>=45&&R.gap(q,first.to)<=110)}
    if(e)assert.ok(area.length(first.from,e)+area.length(e,first.to)-m<=60.1)
  }
  assert.ok(found>=15,'the customer nearly always has somewhere to go: '+found)
})
test('nobody waits for a parcel on a car street',()=>{
  const at=first.to,path={width:2,line:[[at.x-100,at.z+70],[at.x,at.z+70],[at.x+70,at.z],[at.x,at.z]]},road={width:9,line:[[at.x-100,at.z+70],[at.x+100,at.z+70]]}
  const area=region(graph([path,road],.5),[],[road])
  for(let i=0;i<30;i++){const q=area.moved(at,Math.random);if(q)assert.ok(Math.abs(q.z-at.z)<1,JSON.stringify(q))}
})
test('pay: every second saved counts evenly; the bag\'s seconds are only time',()=>{
  const r=R.offer(first,311)
  assert.equal(R.worth(r,0),first.pay);assert.equal(R.worth(r,r.seconds),first.pay+r.bonus);assert.equal(R.worth(r,999),first.pay+r.bonus)
  for(let s=1;s<=r.seconds;s++)assert.ok(R.worth(r,s)>=R.worth(r,s-1))
  const bag=R.offer(first,311,1);assert.equal(bag.extra,30);assert.equal(R.worth(bag,30),bag.pay);assert.equal(R.worth(bag,30+bag.seconds),bag.pay+bag.bonus)
})
test('pay: the parcel\'s state, the least and the most',()=>{
  const r=R.offer(third,311);r.state=50;const half=R.worth(r,0)
  assert.ok(half<third.pay&&half>third.pay*.5);r.state=0;assert.equal(R.worth(r,0),Math.round(third.pay*R.least));assert.ok(R.worth(r,0)>0)
  for(const route of R.routes)for(const tier of [0,1,2]){const b=R.offer(route,2000,tier);b.add=R.added(route,'extra');assert.ok(R.worth(b,1e6)<=caps.parcel.each)}
})
test('the parcel: only a fragile one minds a fall, any one a dog, a paper bag the rain down to a point',()=>{
  const plain={state:100},glass={state:100,fragile:true},bag={state:100,event:'rain'}
  assert.equal(R.damage(plain,'fall'),0);assert.equal(R.damage(glass,'fall'),R.harm.fall);assert.equal(R.damage(plain,'dog'),R.harm.dog)
  assert.equal(R.damage(plain,'rain',10),0)
  for(let i=0;i<99;i++)R.damage(bag,'rain',5);assert.equal(bag.state,R.soaked)
  for(let i=0;i<9;i++)R.damage(glass,'crash');assert.equal(glass.state,0);assert.equal(R.damage(glass,'crash'),0)
  for(const c of [...Object.keys(R.harm),'rain'])assert.ok(R.ouch[c]&&R.ouch[c].length<=70,c)
  assert.deepEqual([100,85,84,45,44,0].map(R.stage),[0,0,1,1,2,2])
  assert.notEqual(R.thanks({state:100},()=>0),R.thanks({state:60},()=>0));assert.match(R.thanks({state:60,event:'rain'},()=>0),/kott/i)
})
test('the line: time and present pay run down, the parcel\'s state is in it',()=>{
  const r={...R.offer(first,311),picked:1,fragile:true,state:70}
  const at=left=>R.line(r,{left,d:120,label:'Balti jaam'})
  assert.match(at(40.2),/^Vii õrn pakk: Balti jaam · 120 m · 41 s · €\d+ · terve 70%$/);assert.match(at(9),/⚠ 9 s/)
  assert.ok(+at(50).match(/€(\d+)/)[1]>+at(1).match(/€(\d+)/)[1])
  assert.match(R.line({...r,fragile:false,state:100},{left:5,d:3,at:'Anna pakk üle',label:'x'}),/^J · Anna pakk üle/)
})
test('events: never the same twice in a row, only what the trip allows',()=>{
  const spots={move:{},extra:{}},all=R.possible({metres:311,rain:.5,spots})
  assert.deepEqual(all,['move','extra','dog','rain']);assert.deepEqual(R.possible({metres:311,spots}),['move','extra','dog']);assert.deepEqual(R.possible({metres:0,rain:1,spots}),['move','extra'])
  let last='';const seen=new Set()
  for(let i=0;i<500;i++){const k=R.choose(i%3===1?R.possible({metres:0,spots}):all,last);assert.ok(k&&k!==last);seen.add(last=k)}
  assert.equal(seen.size,4);assert.equal(R.choose(['dog'],'dog'),'')
})
test('events over many real trips of one player do not repeat',async()=>{
  const me=setup({random:Math.random});let last=''
  for(let i=0;i<60;i++){
    await me.begin();me.go(me.view().to)
    for(let k=0;k<200;k++)me.tick()
    const r=me.k.give(me.p,me.now),again=r.did==='event'
    if(again){me.go(me.view().to);me.now+=15000}
    const v=me.view(),e=v?.event
    if(e)assert.notEqual(e,last);last=e
    me.k.drop(me.p);me.now+=1000
  }
})
test('a whole trip: order, pick up, hand over; the server pays by its own clock',async()=>{
  const me=setup();assert.equal((await me.k.take(me.p,me.now)).did,'take')
  assert.equal(me.view().picked,undefined)
  assert.equal(me.k.pick(me.p,me.now).did,'pick');const v=me.view()
  assert.equal(v.until,me.now+(v.seconds+v.extra)*1000)
  me.go(v.to);me.now+=(v.seconds-5)*1000
  const r=me.k.give(me.p,me.now);assert.equal(r.did,'give');assert.equal(r.saved,5)
  assert.equal(me.paid[0],R.worth({...v,state:100},5));assert.equal(me.view(),null)
  assert.equal(me.k.next('u1',me.p,me.now),1,'the next order in turn')
  assert.deepEqual(me.k.give(me.p,me.now),{},'paid once')
})
test('B913: the district of the player\'s gang adds a tenth, by the server',async()=>{
  const {courierPay}=await import('../public/crew-rules.js'),me=setup({more:(uid,n)=>courierPay(uid==='u1',n)});await me.begin();const v=me.view()
  me.go(v.to);me.now+=(v.seconds-5)*1000;const plain=R.worth({...v,state:100},5),r=me.k.give(me.p,me.now)
  assert.equal(r.did,'give');assert.equal(me.paid[0],courierPay(true,plain));assert.ok(me.paid[0]>plain||plain<10)
})
test('cheating: too far, too soon, too late, no parcel, an order from another town',async()=>{
  const me=setup();me.go({x:300,z:300});await me.k.take(me.p,me.now)
  assert.ok(me.k.pick(me.p,me.now).error,'pick-up from afar');assert.deepEqual(me.k.give(me.p,me.now),{},'nothing picked up')
  me.go(first.from);me.k.pick(me.p,me.now)
  me.now+=20000;assert.ok(me.k.give(me.p,me.now).error,'hand over from afar')
  const v=me.view();me.now=v.picked+1000;me.go(v.to);assert.ok(me.k.give(me.p,me.now).error,'too soon')
  me.p.room='poker';me.now=v.picked+20000;assert.ok(me.k.give(me.p,me.now).error,'from a room');me.p.room='city'
  assert.deepEqual(await me.k.take(me.p,me.now),{},'a second order changes nothing');assert.equal(me.view().picked,v.picked)
  me.now=v.until+1;assert.equal(me.k.give(me.p,me.now).did,'late');assert.deepEqual(me.paid,[])
  assert.equal(R.nextFor(2,first.from),0,'the parcel in Tartu does not wait for one who is in Tallinn')
  assert.equal(R.nextFor(2,second.to),2)
})
test('the run ends by itself when the time is up',async()=>{
  const me=setup();await me.begin();me.go({x:me.p.x+20,z:me.p.z})
  me.now=me.view().until;assert.equal(me.tick(251).did,'late');assert.equal(me.view(),null)
})
// random: the move's spot, the second's spot(s), the event, the share of fragile
const fragile=o=>{let r;const me=setup({...o,random:()=>r??.0});return me}
test('a fragile parcel: a fall, a blow, a crash, a high jump and the water, once each',async()=>{
  const me=fragile();await me.begin();assert.equal(me.view().fragile,true);me.tick()
  const hurts=(o,n=9)=>{Object.assign(me.p,o);const r=me.tick();for(let i=0;i<n;i++)assert.equal(me.tick().hurt,undefined);return r.hurt}
  let was=100;const lost=()=>{const d=was-me.view().state;was=me.view().state;return d}
  assert.equal(hurts({fall:me.now}),'fall');assert.equal(lost(),R.harm.fall)
  assert.equal(hurts({fall:0}),undefined);assert.equal(hurts({health:80}),'hit');assert.equal(lost(),R.harm.hit)
  assert.equal(hurts({health:100}),undefined)
  hurts({ride:'Bolt',speed:10});assert.equal(hurts({speed:2}),'crash');assert.equal(lost(),R.harm.crash)
  hurts({ride:'',speed:undefined,y:3});assert.equal(hurts({y:0,landed:me.now}),'jump');assert.equal(lost(),R.harm.jump)
  assert.equal(hurts({swimming:true}),'swim');assert.equal(me.view().state,0)
})
test('only a test server lets a page choose what a trip brings',async()=>{
  for(const open of [false,true]){
    const k=courierKeeper({around:async at=>town(at),pay:()=>null,random:()=>.99,open}),p={uid:'u1',room:'city',x:first.from.x,y:0,z:first.from.z}
    k.wish(p,{fragile:true},T0);await k.take(p,T0);k.pick(p,T0);assert.equal(k.view('u1').fragile,open)
  }
})
test('a sturdy parcel does not mind a fall',async()=>{
  const me=setup();await me.begin();assert.equal(me.view().fragile,false);me.tick();me.p.fall=me.now;assert.equal(me.tick().hurt,undefined);assert.equal(me.view().state,100)
})
async function withEvent(kind,o={}){
  for(let i=0;i<200;i++){
    const me=setup({...o,random:Math.random});await me.begin()
    const v=me.view();for(let k=0;k<80&&!me.view()?.event;k++){me.p.x+=(v.to.x-me.p.x)*.02;me.p.z+=(v.to.z-me.p.z)*.02;me.said=me.tick()}
    if(me.view()?.event===kind&&!me.view().fragile)return me
  }
  throw Error('no '+kind)
}
test('the customer moves: a new place near by, fair time and a little pay on top',async()=>{
  const me=await withEvent('move'),v=me.view();assert.match(me.said.say,/uus koht/)
  assert.ok(R.gap(v.to,first.to)>=45);assert.equal(v.add,R.added(first,'move'));assert.ok(v.until>=v.picked+(R.timeFor(311)-20)*1000)
  assert.equal(v.until,v.picked+(v.seconds+v.extra)*1000);me.go(first.to)
  if(R.gap(v.to,first.to)>near)assert.ok((me.now+=9000,me.k.give(me.p,me.now)).error,'the old address does not count')
})
test('the second parcel: taken once at its place, or left',async()=>{
  const me=await withEvent('extra'),at=me.view().second;assert.ok(at)
  me.go({x:at.x+60,z:at.z});assert.deepEqual(me.k.second(me.p),{});me.go(at);assert.equal(me.k.second(me.p).did,'second')
  assert.deepEqual(me.k.second(me.p),{});assert.equal(me.view().add,R.added(first,'extra'));assert.equal(me.view().second,null)
})
test('the dog bites the parcel of one who stops and gives up on one who sprints',async()=>{
  const slow=await withEvent('dog');assert.ok(slow.view().dog);let r;for(let i=0;i<40&&slow.view().dog;i++)r=slow.tick()
  assert.equal(r.hurt,'dog');assert.equal(slow.view().state,100-R.harm.dog)
  const fast=await withEvent('dog');for(let i=0;i<60&&fast.view()?.dog;i++){fast.p.x+=SPRINT/4;r=fast.tick()}
  assert.equal(r.say,R.escaped);assert.equal(fast.view().state,100)
})
test('rain soaks the paper bag, an umbrella or a car keeps it dry, and snow is no rain',async()=>{
  const me=await withEvent('rain',{rain:()=>.6});me.p.umbrella=1;const s=me.view().state
  for(let i=0;i<20;i++)me.tick();assert.equal(me.view().state,s);me.p.umbrella=undefined;me.p.ride='Car';me.tick();assert.equal(me.view().state,s)
  me.p.ride='';for(let i=0;i<200&&me.view();i++)me.tick(100);assert.ok(!me.view()||me.view().state<s&&me.view().state>=R.soaked)
  const wx={season:'summer',weather:{kind:'vihm',until:T0+3e5}},dry={season:'summer',weather:{kind:'selge',until:T0+3e5}}
  assert.ok(rainAt(T0,wx)>=R.enoughRain);assert.equal(rainAt(T0,dry),0);assert.equal(rainAt(T0,{...wx,season:'winter'}),0)
})
test('a run goes on over a reconnect, and two players do not mix',async()=>{
  const me=setup({random:Math.random});await me.begin();const v=me.view(),q={...me.p,uid:'u2'}
  me.k.tick(me.now+=1000,()=>undefined);assert.equal(me.view().until,v.until)
  me.go(first.from);await me.k.take(q,me.now);assert.equal(me.k.pick(q,me.now).did,'pick');me.k.drop(me.p);assert.equal(me.view(),null);assert.ok(me.k.view('u2'))
})
test('the messages: no sum, time or place in a packet counts; the purse gets it under the caps',async()=>{
  const money=moneyStore(':memory:',{}),sent=[],s={money:{tab:'tab-aaaaaaaa'}},p={uid:'u1',room:'city',x:first.from.x,y:0,z:first.from.z,health:100,active:1}
  money.open('u1','tab-aaaaaaaa',T0)
  const parcels=courierKeeper({around:async at=>town(at),pay:(uid,n,now)=>money.earn(uid,n,now,'parcel'),random:dice()})
  const w={parcels,money,peers:new Map([[s,p]]),send:(t,m)=>sent.push(m),leaps:{calm:l=>!!l}},c={credits:100};let now=T0
  const say=async o=>{now+=500;sent.length=0;handler.courier({courier:o},{s,p,now,c,w});await new Promise(r=>setTimeout(r,5));return sent.map(m=>m.courier).filter(Boolean).at(-1)}
  assert.equal((await say({look:true})).run,null)
  let r=await say({take:true,pay:9999,seconds:9999,tier:2});assert.equal(r.did,'take');assert.equal(r.run.pay,first.pay)
  c.leap=1;assert.ok((await say({pick:true})).error,'not straight after a jump');c.leap=0
  r=await say({pick:true,until:1e15,fragile:false});assert.equal(r.did,'pick');const {to,seconds}=r.run
  assert.ok((await say({give:true,x:to.x,z:to.z,pay:500})).error,'the server\'s own copy of the player counts')
  p.x=to.x;p.z=to.z;now+=(seconds-3)*1000;r=await say({give:true,pay:500,state:100});assert.equal(r.did,'give');assert.equal(r.money,undefined)
  assert.ok(r.paid>=first.pay&&r.paid<=first.pay*1.4);assert.equal(money.state('u1',now).cash,startCash+r.paid);assert.equal(money.log('u1')[0].why,'parcel')
  assert.equal(await say({give:true}).then(o=>o?.did),undefined)
  assert.equal(await say({look:true}).then(o=>o.next),1);courierTick(w,now)
  for(let i=0,got=0;i<20;i++){const st=money.earn('u1',caps.parcel.each,now,'parcel');got+=st?caps.parcel.each:0;assert.ok(got+r.paid<=caps.parcel.hour)}
  money.close()
})
