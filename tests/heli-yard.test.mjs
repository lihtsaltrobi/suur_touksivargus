// B2344: the helicopter yard (docs/salon.md): helicopters are bought there and nowhere else, what one bought waits on a pad, and a test flight's stays the yard's.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod} from '../server/msg/autod.mjs'
import {world as cityWorld} from '../server/msg/world.mjs'
import {salon,salonTick} from '../server/msg/salon.mjs'
import {salonDesk} from '../server/salon.mjs'
import {validState} from '../server/state.mjs'
import {craftBy,craftKey,crafts,mostOut,isOwn,apart} from '../public/autod-rules.js'
import {heliYard,stands,emptyStand,flight,trialKey,isTrial,placeOf,total,sales,siteBy,out} from '../public/salon-rules.js'
import {heli as Y,world as at,pots,board,byDoor} from '../public/sale-yard-rules.js'
import {pads} from '../public/heli-rules.js'
import {aprons} from '../public/airport-data.js'
import {paved,taxiways} from '../public/airport-rules.js'
import {offer,layouts} from '../public/seats.js'
import {craft as copter,stepHeli} from '../public/heli-rules.js'

const T='tab-heliyard01',S=heliYard.site,helis=crafts.filter(c=>c.kind==='heli')
function world(cash=60000){
  const money=moneyStore(':memory:',{},true),t0=1e12
  for(const u of ['me','you']){money.open(u,T+u,t0);money.adjust(u,cash,t0)}
  const store=autodStore(':memory:',money),state={values:{},rev:0},sent=[],peers=new Map()
  const w={autod:store,money,salon:salonDesk(),peers,send:(s,m)=>sent.push([s,m]),inRoom:()=>{},all:()=>{},room:()=>state,rides:null,connOf:p=>p.c,homes:{owned:()=>[]}}
  const o={money,store,state,w,now:t0}
  const player=(uid,id)=>{
    const s={},c={credits:1e6},p={id,uid,room:'city',x:S.x+3,y:27,z:S.z-9,a:0,ride:'',c};peers.set(s,p)
    const say=(f,m)=>{o.now+=1000;const n=sent.length;f(m,{s,p,now:o.now,c,w});return sent.slice(n).filter(([t])=>t===s).at(-1)?.[1]}
    return {p,c,s,cash:()=>money.state(uid,t0+1e6).cash,buy:q=>say(autod.autod,{autod:{buy:q}}).autod,salon:q=>say(salon.salong,{salong:q})?.salong,
      change(change){const n=sent.length;cityWorld.change({change,rev:state.rev,seq:1},{s,p,id,c,w,now:o.now});return !sent.slice(n).some(([,m])=>m.retry)}}
  }
  o.me=player('me',7);o.you=player('you',8)
  o.pass=ms=>{o.now+=ms;const n=sent.length;salonTick(w,o.now);return sent.slice(n).map(([,m])=>m.salong).filter(Boolean)}
  o.fly=(q=o.me,type='kiil5')=>{const t=q.salon({drive:{type,color:craftBy[type].paints[1]}}).trial;q.p.heli={s:1};return {...t,key:trialKey(t.id)}}
  return o
}
const pay=type=>({type,color:craftBy[type].paints[0],price:craftBy[type].price})

test('a helicopter is bought at the yard and nowhere else, on foot, at the price it always had',()=>{
  const x=world(300000),q=pay('saask'),before=x.me.cash(),go=o=>Object.assign(x.me.p,{room:'city',x:S.x,z:S.z-9,ride:'',heli:undefined},o)
  for(const o of [{x:0,z:0},{x:S.x+sales.heli.reach+5},{room:'salong',spot:{x:S.x,z:S.z}},{ride:'Car'},{heli:{s:1}}]){go(o);assert.match(x.me.buy(q).error,/Kopteriõu Vurr/,JSON.stringify(o))}
  go({});assert.match(x.me.buy({...q,price:1}).error,/Hind/);assert.equal(x.me.cash(),before);assert.equal(x.store.crafts('me').length,0)
  const r=x.me.buy(q);assert.ok(isOwn(r.bought));assert.equal(r.site,'vurr');assert.equal(r.to,undefined);assert.equal(x.me.cash(),before-22000)
  for(const c of helis)assert.equal(total(c.type),c.price)
})
test('it waits on a pad, kept there; with the pads full it is owned all the same and the phone brings it',()=>{
  const x=world(400000),l=[]
  for(let i=0;i<3;i++){const r=x.me.buy(pay('saask')),v=x.state.values[craftKey(r.bought)];assert.ok(v&&v.owner===undefined);assert.ok(stands(S).some(q=>q.x===v.x&&q.z===v.z));assert.equal(x.store.craft(r.bought).x,v.x);l.push(v)}
  for(let i=1;i<3;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(l[i].x-l[j].x,l[i].z-l[j].z)>12)
  assert.ok(validState('city',x.state.values));assert.equal(emptyStand(S,l),null)
  const r=x.me.buy(pay('saask'));assert.equal(r.to,'phone');assert.equal(r.crafts.find(c=>c.id===r.bought).out,false)
  assert.match(x.you.salon({drive:{type:'saask',color:craftBy.saask.paints[0]}}).error,/platsid/);assert.equal(x.w.salon.size,0)
})
test('a test flight: free, in it at once, nobody else\'s, no page makes, moves, repaints or removes one',()=>{
  const x=world(0),t=x.fly(),v=x.state.values[t.key],{owner,...left}=v
  assert.ok(isTrial(t.id)&&!isOwn(t.id)&&t.key==='craft:'+t.id);assert.equal(owner,7);assert.ok(validState('city',x.state.values));assert.equal(x.me.cash(),250)
  assert.ok(Math.hypot(x.me.p.x-v.x,x.me.p.z-v.z)<.01);assert.ok(x.me.c.leap.lift,'the guard of leaps lets the player be put there')
  for(const [who,c] of [[x.you,{...v,owner:8}],[x.you,null],[x.me,null],[x.me,{...v,color:craftBy.kiil5.paints[2]}],[x.me,{...v,type:'kotkas'}]])assert.ok(!who.change({[t.key]:c}))
  assert.ok(!x.me.change({'craft:proov-k9':{...left,id:'proov-k9'}}));assert.ok(!x.me.change({'ride:proov-k9':{type:'Car',id:'proov-k9',x:0,z:0,a:0,wear:0,tyres:0,color:1}}))
  assert.equal(x.store.crafts('me').length,0);assert.equal(x.store.craft(t.id),null)
  for(const f of ['favour','rob','firm','jaatmed'])assert.ok(x.w.salon.shut(x.me.p,f));assert.match(x.me.salon({drive:{type:'saask',color:craftBy.saask.paints[0]}}).error,/korraga|algab/)
})
test('it ends by itself and brings one back to the yard, whole and for nothing, from where one may buy',()=>{
  for(const [why,act] of Object.entries({time:x=>x.pass(flight.ms),far:x=>{x.me.p.x+=flight.far+50;return x.pass(500)},wreck:x=>[x.me.salon({wreck:true})],
    left:x=>{x.pass(1);x.me.p.heli=undefined;return x.pass(flight.out+100)},crime:x=>{x.me.p.stars=1;return x.pass(500)},back:x=>[x.me.salon({back:true})]})){
    const x=world(500),t=x.fly();assert.deepEqual(x.pass(5000),[],why+': it goes on');Object.assign(x.me.p,{x:x.me.p.x+900,y:120})
    const [m]=act(x);assert.equal(m?.over,why);assert.equal(x.state.values[t.key],undefined,why);assert.equal(x.me.cash(),750);assert.equal(x.me.p.heli===undefined,why!=='crime')
    if(why==='crime')assert.equal(m.home,false);else assert.equal(placeOf('heli',x.me.p)?.id,'vurr',why)
    if(why==='wreck')assert.match(x.me.salon({drive:{type:'saask',color:craftBy.saask.paints[0]}}).error,/Proovi \d+ sek/)
  }
  const x=world(),t=x.fly();x.w.peers.delete(x.me.s);x.pass(500);assert.equal(x.state.values[t.key],undefined,'gone with its pilot')
})
test('no test flight for whom the police look for, from elsewhere, or with a paint it does not have',()=>{
  const x=world(0),q={type:'saask',color:craftBy.saask.paints[0]};x.me.p.stars=1;assert.match(x.me.salon({drive:q}).error,/Politsei/);x.me.p.stars=0
  assert.match(x.me.salon({drive:{...q,color:5}}).error,/Vali/);assert.match(x.me.salon({drive:{type:'vaatleja',color:craftBy.vaatleja.paints[0]}}).error,/Vali/)
  x.me.p.x=0;assert.match(x.me.salon({drive:q}).error,/kopteriõuelt/);assert.equal(x.w.salon.size,0)
  Object.assign(x.me.p,{x:S.x,z:S.z});for(let i=0;i<mostOut;i++)x.state.values['craft:own-x-'+i]={id:'own-x-'+i,type:'rib',color:craftBy.rib.paints[0],x:i*50,y:0,z:0,a:0}
  assert.match(x.me.salon({drive:q}).error,/rahvast/);assert.equal(x.w.salon.size,0)
})
test('a friend gets into any helicopter but one on a test flight',()=>{
  const q={id:9,room:'city',x:1,y:0,z:0,a:0,heli:{s:1,p:0,r:0,t:'kiil5'}},p={room:'city',x:0,y:0,z:0}
  assert.equal(offer([q],7,p)?.with,9);assert.equal(offer([q],7,p,()=>0,()=>false),null)
})
test('within the limits each of the three gets out and back again',()=>{
  for(const c of helis){
    const h=Object.assign(copter({x:0,z:0,a:0}),{spec:c.fly});let t=0;while(-h.z<700&&t<flight.ms/1000){stepHeli(h,{forward:1,rise:h.y<40?1:0},1/30,()=>0,()=>false);t+=1/30}
    assert.ok(t<flight.ms/1000/3,c.type+' '+t);assert.ok(c.fly.speed*20<flight.far-flight.warn+c.fly.speed*12,'time to turn round after the word')
  }
})
test('the yard stands on the apron, clear of the taxiway, of the public helicopter and of itself',()=>{
  const all=[...Y.shows.flatMap(q=>[[q,craftBy[q.type].size],[board(q),1.3],...pots(q).map(o=>[o,.3]),[byDoor(q,layouts[q.type].pilot),.4]]),[Y.seller,.5],[Y.office,4.4],[{u:Y.gate.wide/2,v:Y.gate.v},.5],[{u:-Y.gate.wide/2,v:Y.gate.v},.5]]
  const pts=[...all.map(([q,r])=>({...at(Y,q),r})),...stands(S).map(q=>({...q,r:5.6}))]
  for(const q of pts){
    for(let i=0;i<8;i++){const a=i*Math.PI/4;assert.ok(paved(q.x+Math.cos(a)*q.r,q.z+Math.sin(a)*q.r),JSON.stringify(q))}
    for(const g of pads)assert.ok(Math.hypot(q.x-g.x,q.z-g.z)>q.r+6,'the Kiil K-2 has its room')
  }
  const s=stands(S);for(const q of s)for(const o of Y.shows){const d=at(Y,o);assert.ok(Math.hypot(q.x-d.x,q.z-d.z)>craftBy[o.type].size+5.6)}
  for(let i=1;i<3;i++)assert.ok(Math.hypot(s[i].x-s[0].x,s[i].z-s[0].z)>5.6*2&&14>apart)
  assert.ok(aprons.length&&taxiways.length&&siteBy.vurr===S&&out(S,0,-20).z>S.z)
  for(const q of Y.shows){const d=byDoor(q,layouts[q.type].pilot);for(const o of pots(q))assert.ok(Math.hypot(o.u-d.u,o.v+1-d.v)>2.2,'the door and the pots do not ask for the same E')}
})
