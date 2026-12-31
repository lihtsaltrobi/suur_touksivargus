// B2079: the yacht on the server: bought once, brought, who may come aboard and take the wheel, where it is left, the helicopter that stands
// on it, sold, and all of it over a restart (server/msg/yacht.mjs, server/msg/autod.mjs, server/autod.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod} from '../server/msg/autod.mjs'
import {yacht,parkShip,whereIs} from '../server/msg/yacht.mjs'
import {world as room} from '../server/msg/world.mjs'
import {craftBy,craftKey,craftReach} from '../public/autod-rules.js'
import {validState} from '../server/state.mjs'
import {buying} from './helpers/salon-buy.mjs' // B2344
import {toWorld,goReach} from '../public/yacht-rules.js'

const t0=1e12
function world({file=':memory:',money}={}){
  money||=moneyStore(':memory:',{},true)
  for(const who of ['me','you','she'])if(money.open(who,'tab-own00'+who,t0))money.adjust(who,900000,t0)
  const store=autodStore(file,money),state={values:{},rev:0},peers=new Map()
  const w={autod:store,money,peers,sent:[],send:(s,m)=>w.sent.push([s,m]),inRoom:()=>{},all:()=>{},room:()=>state,rides:null}
  const player=(uid,id,at={x:100,z:100})=>{
    const s={uid},p={uid,id,name:uid,room:'city',ride:'',a:0,y:0,...at},c={credits:99};peers.set(s,p);let now=t0
    const say=(fn,m)=>{now+=1000;const n=w.sent.length;fn(m,{s,p,now,c,w});return w.sent.slice(n).filter(([to])=>to===s).at(-1)?.[1]}
    return {s,p,c,say:buying(p,()=>state.values,o=>say(autod.autod,{autod:o})?.autod),ship:o=>say(yacht.yacht,{yacht:o})?.yacht,
      change(change){const n=w.sent.length;room.change({change,rev:state.rev,seq:1},{s,p,id,c,w,now});return !w.sent.slice(n).some(([,m])=>m.retry)}}
  }
  return {w,store,state,money,me:player('me',1),you:player('you',2,{x:110,z:100}),she:player('she',3,{x:90,z:100})}
}
const buy=(q,type)=>q.say({buy:{type,color:craftBy[type].paints[0],price:craftBy[type].price}}).bought
const at={x:400,y:-14.5,z:100,a:.5}
const fleet=()=>{const x=world(),id=buy(x.me,'merineitsi');assert.equal(x.me.say({call:{id,...at}}).called,id);return {...x,id,k:craftKey(id)}}

test('bought for its price once, brought within reach and never onto another',()=>{
  const x=world();assert.match(x.me.say({buy:{type:'merineitsi',color:craftBy.merineitsi.paints[0],price:1}}).error,/Hind/)
  const id=buy(x.me,'merineitsi');assert.equal(x.money.state('me',t0).cash<900000-craftBy.merineitsi.price+1000,true)
  assert.match(x.me.say({call:{id,...at,x:100+craftReach.yacht+5}}).error,/kaugel/);assert.equal(x.me.say({call:{id,...at}}).called,id);assert.ok(validState('city',x.state.values))
  const other=buy(x.you,'merineitsi');assert.match(x.you.say({call:{id:other,...at,x:430}}).error,/täis/);assert.ok(x.you.say({call:{id:other,...at,x:440}}).called)
  assert.match(x.you.say({call:{id,...at}}).error,/pole sinu/);assert.match(x.you.say({sell:id}).error,/pole sinu/)
})
test('aboard: the owner, whom they asked, and everybody while they are aboard; an invitation is taken back',()=>{
  const x=fleet();assert.equal(x.me.ship({board:x.id}).ok,true);assert.equal(x.you.ship({board:x.id}).ok,false);assert.match(x.you.ship({go:x.id}).error,/kutset/)
  assert.match(x.you.ship({invite:3,id:x.id}).error,/pole sinu/)
  assert.equal(x.me.ship({invite:2,id:x.id}).invited,2);assert.ok(x.w.sent.some(([s,m])=>s===x.you.s&&m.yacht?.asked===x.id&&m.yacht.by==='me'))
  assert.equal(x.you.ship({board:x.id}).ok,true);assert.equal(x.she.ship({board:x.id}).ok,false)
  const go=x.you.ship({go:x.id});assert.equal(go.go,x.id);assert.ok(!go.error&&Math.hypot(x.you.c.leap.lift.x-400,x.you.c.leap.lift.z-100)<30,'the leap is granted to the ship')
  x.me.p.deck={id:x.id,x:0,y:3,z:0,a:0};assert.equal(x.she.ship({board:x.id}).ok,true);x.me.p.deck=undefined
  // Taken back: who is aboard only by it is told to leave.
  x.you.p.deck={id:x.id,x:0,y:3,z:0,a:0};const n=x.w.sent.length;assert.equal(x.me.ship({shut:x.id}).shut,x.id)
  assert.ok(x.w.sent.slice(n).some(([s,m])=>s===x.you.s&&m.yacht?.board===x.id&&m.yacht.ok===false));assert.equal(x.you.ship({board:x.id}).ok,false)
})
test('taken aboard: not from a vehicle, with the police behind, or from the other end of the country',()=>{
  const x=fleet();x.me.p.ride='Car';assert.match(x.me.ship({go:x.id}).error,/sõidukist/);x.me.p.ride=''
  x.me.p.stars=2;assert.match(x.me.ship({go:x.id}).error,/Politsei/);x.me.p.stars=0
  x.me.p.x=400+goReach+50;assert.match(x.me.ship({go:x.id}).error,/kaugel/);x.me.p.x=100;assert.ok(!x.me.ship({go:x.id}).error)
  x.me.say({sell:x.id});assert.equal(x.me.ship({go:x.id}),undefined)
})
test('the wheel: only who may be aboard; it is left where it was sailed, and where its captain\'s connection dropped',()=>{
  const x=fleet(),v=()=>x.state.values[x.k];x.you.p.x=410
  assert.ok(!x.you.change({[x.k]:{...v(),owner:2}}),'not a stranger\'s');x.me.p.x=410;assert.ok(x.me.change({[x.k]:{...v(),owner:1}}))
  assert.match(x.me.say({sell:x.id}).error,/ei saa müüa/)
  x.me.p.yacht={id:x.id,x:900,z:-300,a:1,v:9,t:t0};assert.deepEqual([whereIs(x.w,{on:{id:x.id,x:0,y:3,z:0,a:0}}).x],[900])
  const {owner,...rest}=v();x.me.p.x=905;x.me.p.z=-300
  assert.ok(!x.me.change({[x.k]:{...rest,x:200,z:-300}}),'not left where it is not');assert.ok(x.me.change({[x.k]:{...rest,x:902,z:-301,a:1}}));assert.equal(v().x,902);x.me.p.yacht=undefined
  assert.ok(x.me.change({[x.k]:{...v(),owner:1}}));x.me.p.yacht={id:x.id,x:1200,z:-500,a:7,v:9,t:t0};parkShip(x.w,x.me.p)
  assert.deepEqual([v().owner,v().x,v().z],[undefined,1200,-500]);assert.ok(Math.abs(v().a)<=Math.PI);assert.equal(x.store.crafts('me')[0].x,1200);assert.ok(validState('city',x.state.values))
})
test('a helicopter on its pad: it goes along, comes back with it after a restart, and is brought anew when the ship is sold',()=>{
  const file=join(mkdtempSync(join(tmpdir(),'yacht-')),'own.db'),money=moneyStore(':memory:',{},true)
  let x=world({file,money});const id=buy(x.me,'merineitsi'),h=buy(x.me,'saask'),on={id,x:0,y:3.2,z:15.2,a:0};x.me.say({call:{id,...at}});x.me.p.x=x.you.p.x=390
  assert.equal(x.me.say({call:{id:h,...toWorld(at,on),on}}).called,h);const k=craftKey(h),v=()=>x.state.values[k];assert.deepEqual(v().on,on);assert.ok(validState('city',x.state.values))
  assert.match(x.you.say({call:{id:buy(x.you,'saask'),...toWorld(at,on),on}}).error,/pole siin/,'not on a ship one may not board')
  // Somewhere else with the ship, taken off there, and set down on land: no longer on it.
  x.state.values[craftKey(id)]={...x.state.values[craftKey(id)],x:2000};const w=whereIs(x.w,v());assert.ok(w.x>1950);Object.assign(x.me.p,{x:w.x,z:w.z})
  assert.ok(x.me.change({[k]:{...v(),owner:1}}));const {owner,...rest}=v();assert.ok(x.me.change({[k]:rest}))
  x.w.autod.place(id,x.state.values[craftKey(id)])
  x.store.close?.();x=world({file,money});x.me.say({view:true});assert.equal(x.state.values[craftKey(id)].x,2000);assert.deepEqual(x.state.values[k].on,on)
  assert.ok(x.me.say({sell:id}).sold);assert.equal(x.state.values[k],undefined);assert.equal(x.state.values[craftKey(id)],undefined);assert.equal(x.store.crafts('me').length,1)
})
