// B2345: the quay of the boats and the yacht (docs/salon.md): they are bought there and nowhere else, what one bought waits at a berth, a test ride's boat
// stays the quay's, and the quay lies clear of what is in the harbour.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod} from '../server/msg/autod.mjs'
import {world as cityWorld} from '../server/msg/world.mjs'
import {salon,salonTick} from '../server/msg/salon.mjs'
import {salonDesk} from '../server/salon.mjs'
import {validState} from '../server/state.mjs'
import {craftBy,craftKey,crafts,isOwn,apart} from '../public/autod-rules.js'
import {boatQuay,stands,emptyStand,cruise,trialKey,isTrial,placeOf,sales,siteBy,wareOf,valid} from '../public/salon-rules.js'
import {quay as Y,world as at,pots,board,byDoor,decks,bridge,bridgeTop,deckTop,saleDecks,onDecks} from '../public/sale-yard-rules.js'
import {boats,craft,stepBoat,ride,surface} from '../public/boat-rules.js'
import {stepFrom,lies,clearAhead} from '../public/own-place-rules.js'
import {jetties,yachts,moored} from '../public/ships-rules.js'
import {fits,level,gangway,toWorld} from '../public/yacht-rules.js'
import {inLanes} from '../public/yacht-way.js'
import {offer} from '../public/seats.js'

const T='tab-boatquay01',S=boatQuay.site,wares=crafts.filter(c=>c.kind!=='heli'&&!c.sub),small=wares.filter(c=>c.kind==='boat'),bed=-14.8
function world(cash=60000){
  const money=moneyStore(':memory:',{},true),t0=1e12
  for(const u of ['me','you']){money.open(u,T+u,t0);money.adjust(u,cash,t0)}
  const store=autodStore(':memory:',money),state={values:{},rev:0},sent=[],peers=new Map()
  const w={autod:store,money,salon:salonDesk(),peers,send:(s,m)=>sent.push([s,m]),inRoom:()=>{},all:()=>{},room:()=>state,rides:null,connOf:p=>p.c,homes:{owned:()=>[]}}
  const o={money,store,state,w,now:t0}
  const player=(uid,id)=>{
    const s={},c={credits:1e6},p={id,uid,room:'city',x:S.x+3,y:-13.8,z:S.z+8,a:0,ride:'',c};peers.set(s,p)
    const say=(f,m)=>{o.now+=1000;const n=sent.length;f(m,{s,p,now:o.now,c,w});return sent.slice(n).filter(([t])=>t===s).at(-1)?.[1]}
    return {p,c,s,cash:()=>money.state(uid,t0+1e6).cash,buy:q=>say(autod.autod,{autod:{buy:q}}).autod,salon:q=>say(salon.salong,{salong:q})?.salong,
      change(change){const n=sent.length;cityWorld.change({change,rev:state.rev,seq:1},{s,p,id,c,w,now:o.now});return !sent.slice(n).some(([,m])=>m.retry)}}
  }
  o.me=player('me',7);o.you=player('you',8)
  o.pass=ms=>{o.now+=ms;const n=sent.length;salonTick(w,o.now);return sent.slice(n).map(([,m])=>m.salong).filter(Boolean)}
  o.sail=(q=o.me,type='kala')=>{const t=q.salon({drive:{type,color:craftBy[type].paints[1]}}).trial;q.p.boat=type;return {...t,key:trialKey(t.id)}}
  return o
}
const pay=type=>({type,color:craftBy[type].paints[0],price:craftBy[type].price})

test('every boat and the yacht are bought at the quay and nowhere else, on foot, at the price they always had',()=>{
  const x=world(2e6),go=o=>Object.assign(x.me.p,{room:'city',x:S.x,z:S.z+8,ride:'',boat:undefined},o)
  assert.deepEqual(Y.shows.map(q=>q.type).sort(),wares.map(c=>c.type).sort(),'every one of them lies there')
  for(const c of wares){
    const before=x.me.cash()
    for(const o of [{x:1450,z:-1160},{x:S.x+sales.boat.reach+5},{room:'home'},{ride:'Car'},{boat:'rib'}]){go(o);assert.match(x.me.buy(pay(c.type)).error,/Märg Varvas/,c.type+JSON.stringify(o))}
    go({});assert.match(x.me.buy({...pay(c.type),price:1}).error,/Hind/);assert.equal(x.me.cash(),before)
    const r=x.me.buy(pay(c.type));assert.ok(isOwn(r.bought));assert.equal(r.site,'varvas');assert.equal(x.me.cash(),before-c.price)
  }
})
test('the submarines have no place there: the phone sells them as before, and no test ride has one',()=>{
  const x=world(1e6);x.me.p.x=0;for(const c of crafts.filter(c=>c.sub)){assert.equal(wareOf(c.type),'sub');assert.ok(!valid({type:c.type,color:c.paints[0]}))}
  assert.ok(x.me.buy(pay('vaatleja')).bought);x.me.p.x=S.x;assert.ok(x.me.salon({drive:{type:'vaatleja',color:craftBy.vaatleja.paints[0]}}).error);assert.equal(x.w.salon.size,0)
})
test('what one bought waits at a berth, kept there; with the berths full it is owned all the same and the phone brings it',()=>{
  const x=world(9e5),berths=stands(S);assert.equal(berths.length,3)
  for(let i=0;i<3;i++){const r=x.me.buy(pay('rib')),v=x.state.values[craftKey(r.bought)];assert.ok(v&&v.owner===undefined&&!r.to);assert.ok(berths.some(q=>Math.abs(q.x-v.x)<.01&&Math.abs(q.z-v.z)<.01));assert.ok(Math.abs(v.y-(bed+ride))<.01);assert.equal(x.store.craft(r.bought).x,v.x)}
  assert.ok(validState('city',x.state.values));assert.equal(emptyStand(S,Object.values(x.state.values)),null);assert.equal(x.me.buy(pay('kala')).to,'phone')
  assert.match(x.you.salon({drive:pay('kala')}).error,/paadikohad/);assert.equal(x.w.salon.size,0)
  const y=x.me.buy(pay('merineitsi')),v=x.state.values[craftKey(y.bought)],[berth]=stands(S,'yacht');assert.equal(y.to,undefined);assert.ok(Math.hypot(v.x-berth.x,v.z-berth.z)<.01,'the yacht has a berth of its own')
  x.money.adjust('you',9e5,x.now);assert.equal(x.you.buy(pay('merineitsi')).to,'phone')
})
test('a test ride: free, in it at once, nobody else\'s, no page makes, moves, repaints or removes one, and no work or fish with it',()=>{
  const x=world(0),t=x.sail(),v=x.state.values[t.key],{owner,...left}=v
  assert.ok(isTrial(t.id)&&!isOwn(t.id)&&t.key==='craft:'+t.id);assert.equal(owner,7);assert.ok(validState('city',x.state.values));assert.equal(x.me.cash(),250);assert.ok(x.me.c.leap.lift)
  for(const [who,c] of [[x.you,{...v,owner:8}],[x.you,null],[x.me,null],[x.me,{...v,color:craftBy.kala.paints[2]}],[x.me,{...v,type:'kaater'}]])assert.ok(!who.change({[t.key]:c}))
  assert.ok(!x.me.change({'craft:proov-k9':{...left,id:'proov-k9'}}));assert.equal(x.store.crafts('me').length,0)
  for(const f of ['fish','seaboss','mission','vedu','kohver','kilekott','rob','courier'])assert.ok(x.w.salon.shut(x.me.p,f),f);assert.ok(!x.w.salon.shut(x.you.p,f0))
  assert.match(x.me.salon({drive:pay('rib')}).error,/korraga|algab/);assert.match(x.you.salon({drive:pay('merineitsi')}).error,/Jahiga/)
})
const f0='fish'
test('it ends by itself and brings one back to the quay, whole and for nothing, from where one may buy',()=>{
  for(const [why,act] of Object.entries({time:x=>x.pass(cruise.ms),far:x=>{x.me.p.x+=cruise.far+50;return x.pass(500)},wreck:x=>[x.me.salon({wreck:true})],
    left:x=>{x.pass(1);x.me.p.boat=undefined;return x.pass(cruise.out+100)},crime:x=>{x.me.p.stars=1;return x.pass(500)},back:x=>[x.me.salon({back:true})]})){
    const x=world(500),t=x.sail();assert.deepEqual(x.pass(5000),[],why+': it goes on');Object.assign(x.me.p,{z:x.me.p.z-900})
    const [m]=act(x);assert.equal(m?.over,why);assert.equal(x.state.values[t.key],undefined,why);assert.equal(x.me.cash(),750)
    if(why==='crime')assert.equal(m.home,false);else{assert.equal(x.me.p.boat,undefined);assert.equal(placeOf('boat',x.me.p)?.id,'varvas',why)}
    if(why==='wreck')assert.match(x.me.salon({drive:pay('rib')}).error,/Proovi \d+ sek/)
  }
})
test('nobody gets into the boat of a test ride',()=>{
  const q={id:9,room:'city',x:1,y:0,z:0,a:0,boat:'kala'},p={room:'city',x:0,y:0,z:0}
  assert.equal(offer([q],7,p)?.with,9);assert.equal(offer([q],7,p,()=>0,()=>false),null)
})

// ---- The place. The sea there: open, but the decks and what lies at them, as boat-quay.js tells the boats.
const box=(b,x,z,l,w)=>{const c=Math.cos(b.a),n=Math.sin(b.a),dx=x-b.x,dz=z-b.z;return Math.abs(dx*c-dz*n)<w/2&&Math.abs(dx*n+dz*c)<l/2}
const shown=Y.shows.map(q=>({...at(Y,q),type:q.type,l:boats[q.type]?.length||52,w:boats[q.type]?.beam||10}))
const shore=-1628.5,ground=(x,z)=>z<-1650?bed:Math.min(-12.6,bed+(z+1650)*.0745)
const water=(x,z)=>z<shore&&!onDecks(x,z,.2)&&!shown.some(b=>box(b,x,z,b.l+.4,b.w+.4))
test('it is clear of the jetties, their yachts, the ships at the quays and the ways of the ferries',()=>{
  const pts=[...decks.flatMap(q=>[-.5,0,.5].flatMap(i=>[-.5,0,.5].map(k=>({x:S.x+q.u+i*q.w,z:S.z+q.v+k*q.d,r:2})))),...shown.map(b=>({x:b.x,z:b.z,r:b.w/2+2})),...stands(S).map(b=>({...b,r:5})),...stands(S,'yacht').map(b=>({...b,r:7}))]
  const line=([x,z,u,v],q)=>{const l=(u-x)**2+(v-z)**2,k=Math.max(0,Math.min(1,((q.x-x)*(u-x)+(q.z-z)*(v-z))/l));return Math.hypot(x+(u-x)*k-q.x,z+(v-z)*k-q.z)}
  for(const q of pts){
    for(const list of Object.values(jetties))for(const j of list)assert.ok(line(j,q)>q.r+(j[4]||2)/2,JSON.stringify([q,j]))
    for(const name of ['lennusadam','noblessner'])for(const b of yachts(name,'suvi'))assert.ok(Math.hypot(b.x-q.x,b.z-q.z)>q.r+4.7,JSON.stringify([q,b]))
    for(const s of moored('suvi'))assert.ok(Math.hypot(s.x-q.x,s.z-q.z)>q.r+s.length/2)
    assert.equal(inLanes(q.x,q.z,20).length,0)
  }
})
test('one walks from the shore onto the pontoon, along the fingers, and straight aboard the yacht',()=>{
  let was=null;for(let v=bridge.to;v>=bridge.from;v-=.25){const h=bridgeTop(v,bed,ground(S.x,S.z+v));assert.ok(h>=ground(S.x,S.z+v)+.05);if(S.z+v<shore+.5)assert.ok(h>ground(S.x,S.z+v)+.7,'nobody swims on the bridge '+v);if(was!==null)assert.ok(Math.abs(h-was)<.12,'no step at '+v);was=h}
  assert.ok(Math.abs(was-(bed+deckTop))<.01);assert.ok(bridgeTop(bridge.to,bed,ground(S.x,S.z+bridge.to))-ground(S.x,S.z+bridge.to)<.12)
  const floors=saleDecks(ground);assert.equal(floors.length,decks.length+1);for(const f of floors)assert.ok(Math.abs(f.roofAt(f.x,f.z))<20)
  const ship=shown.find(b=>b.type==='merineitsi'),step=toWorld({x:ship.x,y:bed+surface,z:ship.z,a:ship.a},gangway);assert.ok(Math.abs(step.y-(bed+deckTop))<.15);assert.ok(!onDecks(step.x,step.z)&&onDecks(step.x,step.z+2.2),'the platform reaches the pontoon')
  for(const q of [...Y.shows.filter(q=>q.door).map(q=>byDoor(q,[0,0])),...Y.shows.flatMap(q=>[board(q),...pots(q).flatMap(o=>[o,{u:o.u,v:o.v+1}])]),Y.seller,Y.office,Y.ask,{u:0,v:Y.back}]){const g=at(Y,q);assert.ok(onDecks(g.x,g.z,.3),JSON.stringify(q))}
  const things=Y.shows.flatMap(q=>[[board(q),1.35],...pots(q).map(o=>[o,.23])]);for(const [i,[a,r]] of things.entries())for(const [b,s] of things.slice(0,i))if(a.v!==b.v)assert.ok(Math.abs(a.u-b.u)>r+s,JSON.stringify([a,b]))
  for(const q of Y.shows.filter(q=>q.door))for(const o of [...pots(q),board(q)])assert.ok(Math.hypot(o.u-byDoor(q,[0,0]).u,o.v+1-byDoor(q,[0,0]).v)>2.2,'the door and the pots do not ask for the same E')
})
test('every boat gets away from every berth, and one steps off it onto the finger',()=>{
  const l=stands(S);for(let i=1;i<3;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(l[i].x-l[j].x,l[i].z-l[j].z)>apart)
  const env={known:()=>true,water,stand:(x,z)=>onDecks(x,z)?bed+deckTop:null}
  for(const {type} of small)for(const q of l){
    assert.ok(lies(type,q.x,q.z,q.a,water,.1),type);assert.ok(clearAhead(type,q.x,q.z,q.a,env)>=12,type+clearAhead(type,q.x,q.z,q.a,env));assert.ok(stepFrom({type,...q},bed+ride,env),type)
    const b=craft(type,q);let far=0;for(let t=0;t<40&&far<60;t+=1/30){stepBoat(b,{throttle:.6,turn:b.a>.2?-1:0},1/30,water);far=q.z-b.z}
    assert.ok(far>=60,type+' got out to the bay: '+far.toFixed(0))
  }
  const [y]=stands(S,'yacht'),clear=(x,z)=>water(x,z);let z=y.z;for(;z>y.z-60;z-=3)if(z<y.z-3)assert.ok(fits(y.x,z,0,clear),'the yacht goes straight out '+z);assert.ok(Math.abs(level.platform-(deckTop-surface))<.15)
})
