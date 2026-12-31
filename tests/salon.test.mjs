// B2343: the car salon (docs/salon.md): what a car costs, that it is bought there and nowhere else, and that a test car stays the salon's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod} from '../server/msg/autod.mjs'
import {salon,salonTick} from '../server/msg/salon.mjs'
import {salonDesk} from '../server/salon.mjs'
import {jasperStore} from '../server/jasper.mjs'
import {worn} from '../server/msg/tyres.mjs'
import {validState} from '../server/state.mjs'
import {catalogue,byType,colors,crafts,square,sellFor,isOwn} from '../public/autod-rules.js'
import {kinds} from '../public/tyre-rules.js'
import {takes} from '../public/kapajev-rules.js'
import {bay,into,world as yard} from '../public/jasper-rules.js'
import {sites,siteBy,total,placeOf,sales,stands,freeStand,trial,over,isTrial,shut,out} from '../public/salon-rules.js'

const T='tab-salon001'
function world(cash=60000){
  const money=moneyStore(':memory:',{},true),t0=1e12
  money.open('me',T,t0);money.adjust('me',cash,t0)
  const cars=autodStore(':memory:',money),room={values:{},rev:0},sock={},sent=[],c={}
  const p={id:7,uid:'me',room:'salong',x:0,z:0,a:0,spot:{x:siteBy.tallinn.x,z:siteBy.tallinn.z}}
  const w={autod:cars,money,salon:salonDesk(),peers:new Map([[sock,p]]),send:(s,m)=>sent.push(m),inRoom:()=>{},room:()=>room,rides:{gone(){}},connOf:()=>c,homes:{owned:()=>[]}}
  const o={money,cars,w,p,c,room,sent,now:t0,cash:()=>money.state('me',t0+1e6).cash,
    buy:q=>{o.now+=1000;autod.autod({autod:{buy:q}},{s:sock,p,now:o.now,c,w});return sent.at(-1).autod},
    say:q=>{o.now+=1000;salon.salong({salong:q},{s:sock,p,now:o.now,c,w});return sent.at(-1)?.salong},
    pass:ms=>{o.now+=ms;const n=sent.length;salonTick(w,o.now);return sent.slice(n).map(m=>m.salong).filter(Boolean)}}
  return o
}
// Into the test car, as its page does.
function drive(x,type='Sport',tyre='winter'){
  const t=x.say({drive:{type,color:colors[1],tyre}}).trial,key='ride:'+t.id
  const change={[key]:{...x.room.values[key],owner:x.p.id}}
  assert.equal(x.w.salon.guard(x.p,x.room.values,change),'')
  x.room.values={...x.room.values,...change};Object.assign(x.p,{room:'city',ride:type,x:t.car.x,z:t.car.z,wear:0,stars:0})
  return {...t,key}
}
test('the prices are those the phone asked, tyres as at Jasper\'s, paint for nothing',()=>{
  assert.deepEqual(catalogue.map(c=>[c.type,total(c.type)]),catalogue.map(c=>[c.type,c.price]))
  for(const k in kinds)assert.equal(total('Laada',k),byType.Laada.price+kinds[k].price)
  assert.equal(total('Nope'),null)
})
test('a car is bought in the salon and nowhere else, whatever a page says',()=>{
  const x=world(),before=x.cash(),q={type:'Laada',color:colors[0]}
  x.p.room='city';assert.match(x.buy(q).error,/autosalongis/)
  Object.assign(x.p,{room:'salong',spot:{x:0,z:0}});assert.match(x.buy(q).error,/autosalongis/,'the room, but from no door of a salon')
  x.p.spot=null;assert.match(x.buy(q).error,/autosalongis/)
  x.p.room='garaaz';x.p.spot=siteBy.tallinn;assert.match(x.buy(q).error,/autosalongis/)
  assert.equal(x.cash(),before);assert.equal(x.cars.list('me').length,0)
  for(const s of sites){x.p.room='salong';x.p.spot={x:s.x+5,z:s.z-3};const r=x.buy(q);assert.ok(isOwn(r.bought));assert.equal(r.site,s.id)}
  assert.equal(x.cash(),before-2*byType.Laada.price)
})
test('B2345: only the submarines, which have no place of their own, are still bought in the phone',()=>{
  assert.deepEqual(Object.keys(sales),['car','heli','boat','yacht'])
  const x=world(9e6);x.p.room='city'
  for(const c of crafts){const r=x.buy({type:c.type,color:c.paints[0]});if(c.sub)assert.ok(r.bought,c.type);else assert.ok(r.error,c.type)}
})
test('one price for car and tyres; the car sells for what it was worth, the tyres stay on it',()=>{
  const x=world(),before=x.cash(),sum=total('Car','winter')
  assert.match(x.buy({type:'Car',color:colors[2],tyre:'winter',price:byType.Car.price}).error,/Hind on nüüd/)
  const r=x.buy({type:'Car',color:colors[2],tyre:'winter',price:sum}),car=x.cars.get(r.bought)
  assert.equal(x.cash(),before-sum);assert.equal(car.price,byType.Car.price);assert.equal(sellFor(car),sellFor({type:'Car',price:byType.Car.price}))
  assert.equal(car.tyre,'winter');assert.deepEqual(worn(car,1),{rubber:'winter'},'no song before Jasper has played one')
  // Before the hall, for its owner to drive off.
  const v=x.room.values['ride:'+r.bought];assert.ok(v&&!v.owner);assert.equal(v.rubber,'winter');assert.ok(validState('city',x.room.values))
  assert.ok(stands(siteBy.tallinn).some(q=>q.x===v.x&&q.z===v.z))
  const second=x.buy({type:'Laada',color:colors[0]}),u=x.room.values['ride:'+second.bought]
  assert.ok(Math.hypot(u.x-v.x,u.z-v.z)>3,'two cars on two stands')
})
test('a new car goes to the garage that was chosen; into a full one or another\'s nothing is bought',()=>{
  const x=world(),q={type:'Laada',color:colors[0],to:square},before=x.cash()
  assert.match(x.buy(q).error,/täis/);assert.match(x.buy({...q,to:'villa'}).error,/pole sinu/);assert.match(x.buy({...q,to:{}}).error,/pole sinu/)
  assert.equal(x.cash(),before)
  x.cars.buyGarage?.('me',2,x.now);if(!x.cars.bays('me'))return assert.fail('no way to a garage in this test')
  const r=x.buy(q);assert.equal(r.to,square);assert.equal(x.room.values['ride:'+r.bought],undefined);assert.equal(x.cars.get(r.bought).bay,0)
})
test('too little money buys nothing, and a car owned before stays as it was',()=>{
  const x=world(byType.Laada.price+10),old=x.buy({type:'Laada',color:colors[0]}).bought,was=x.cars.get(old),had=x.cash()
  assert.match(x.buy({type:'Sport',color:colors[0],tyre:'gravel'}).error,/ei jätku/);assert.equal(x.cash(),had);assert.deepEqual(x.cars.get(old),was)
})
test('a test drive: the car is the salon\'s, only its driver sits in it, no page makes one or takes one away',()=>{
  const x=world(0),t=x.say({drive:{type:'Sport',color:colors[1],tyre:'winter'}}).trial,key='ride:'+t.id,v=x.room.values[key]
  assert.ok(isTrial(t.id)&&!isOwn(t.id));assert.equal(v.rubber,'winter');assert.ok(validState('city',x.room.values))
  const g=(p,c)=>x.w.salon.guard(p,x.room.values,c)
  assert.equal(g(x.p,{[key]:{...v,owner:7}}),'');assert.equal(g({id:8,uid:'other'},{[key]:{...v,owner:8}}),'driver')
  assert.equal(g(x.p,{[key]:null}),'shape');assert.equal(g(x.p,{[key]:{...v,type:'Crossover'}}),'shape');assert.equal(g(x.p,{['ride:proov-9']:{...v,id:'proov-9'}}),'shape')
  assert.equal(g(x.p,{'ride:x':{...v,id:'x'}}),'')
  // Kapajev and Jasper leave it alone, and it is on nobody's list.
  assert.equal(takes({...v,x:0,z:0}),false)
  const at=yard(bay.u,22),j=jasperStore(':memory:',x.money),r=j.sell({...x.p,room:'city',...at},{...v,...at,a:into},x.now);assert.match(r.error,/salongi auto/)
  assert.equal(x.cars.list('me').length,0);assert.equal(x.cars.get(t.id),null)
  assert.match(x.say({drive:{type:'Sport',color:colors[1]}}).error,/korraga/)
})
test('a test drive starts in the salon only, with a car it sells',()=>{
  const x=world(0);x.p.room='city';assert.match(x.say({drive:{type:'Car',color:colors[0]}}).error,/autosalongist/)
  x.p.room='salong';assert.match(x.say({drive:{type:'Tractor',color:colors[0]}}).error,/Vali/);assert.match(x.say({drive:{type:'Car',color:1}}).error,/Vali/)
  x.p.stars=2;assert.match(x.say({drive:{type:'Car',color:colors[0]}}).error,/Politsei/);assert.equal(x.w.salon.size,0)
})
test('it ends by itself: time, distance, a wreck, left behind, the police, gone; and costs nothing',()=>{
  for(const [why,act] of Object.entries({
    time:x=>x.pass(trial.ms),far:x=>{x.p.x+=trial.far+20;return x.pass(500)},wreck:x=>{x.p.wear=3;return x.pass(500)},
    left:x=>{x.pass(1);x.p.ride='';return x.pass(trial.out+100)},crime:x=>{x.p.stars=1;return x.pass(500)},back:x=>[x.say({back:true})]
  })){
    const x=world(500),t=drive(x),cash=x.cash();assert.deepEqual(x.pass(trial.out/2),[],why+': it goes on')
    const [m]=act(x);assert.equal(m?.over,why);assert.equal(x.room.values[t.key],undefined,why);assert.equal(x.cash(),cash);assert.equal(x.cars.list('me').length,0)
    // Back at the door it was taken from, from where one may buy; whoever the police want stays where they are.
    if(why==='crime'){assert.equal(m.home,false);assert.notEqual(x.p.x,siteBy.tallinn.x)}
    else{assert.equal(x.p.x,siteBy.tallinn.x);x.p.room='salong';assert.equal(placeOf('car',x.p)?.id,'tallinn')}
  }
  const x=world(),t=drive(x);x.w.peers.clear();x.pass(500);assert.equal(x.room.values[t.key],undefined)
  const y=world(),u=y.say({drive:{type:'Car',color:colors[0]}}).trial;y.pass(trial.start+100);assert.equal(y.room.values['ride:'+u.id],undefined,'never got in')
})
test('no work with a test car: the server hears none of it meanwhile, and only then',()=>{
  const x=world();assert.equal(x.w.salon.shut(x.p,'jasper'),false);drive(x)
  for(const f of shut)assert.ok(x.w.salon.shut(x.p,f));for(const f of ['pos','change','autod','salong','hit','crime','money'])assert.equal(x.w.salon.shut(x.p,f),false)
  assert.equal(x.w.salon.shut({id:8,uid:'other'},'jasper'),false)
  assert.equal(over({until:10,site:'tallinn'},{...out(siteBy.tallinn,0,10),wear:0,stars:0},5),'')
})
test('the stands before each hall lie apart',()=>{
  for(const s of sites){const l=stands(s);for(let i=1;i<l.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(l[i].x-l[j].x,l[i].z-l[j].z)>3);assert.notDeepEqual(freeStand(s,[l[0]]),l[0])}
})
