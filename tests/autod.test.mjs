// B2066: cars of one's own: bought on the server, brought to the street, never bought by Kapajev or Jasper.
import test from 'node:test'
import assert from 'node:assert/strict'
import {moneyStore} from '../server/money.mjs'
import {autodStore} from '../server/autod.mjs'
import {autod} from '../server/msg/autod.mjs'
import {catalogue,byType,isOwn,delivery,recovery,most,spotOk,colors} from '../public/autod-rules.js'
import {takes} from '../public/kapajev-rules.js'
import {validState} from '../server/state.mjs'
import {buying} from './helpers/salon-buy.mjs'

const T='tab-autod001'
function world(cash=60000){
  const money=moneyStore(':memory:',{},true),t0=1e12
  money.open('me',T,t0);money.adjust('me',cash,t0)
  const cars=autodStore(':memory:',money),sent=[],room={values:{},rev:0},gone=[]
  const w={autod:cars,money,peers:new Map(),send:(s,m)=>sent.push(m),inRoom:()=>{},room:()=>room,rides:{gone:id=>gone.push(id)}}
  const p={uid:'me',room:'city',x:100,z:100,a:0},c={}
  let now=t0
  const say=buying(p,()=>room.values,o=>{now+=1000;autod.autod({autod:o},{s:{},p,now,c,w});return sent.at(-1)?.autod})
  return {money,cars,w,p,room,gone,say,t0,cash:()=>money.state('me',now+1e6).cash}
}
test('the catalogue is priced from cheap to dear and every car is a real vehicle type',async()=>{
  const {vehicles}=await import('../public/motion.js')
  for(let i=1;i<catalogue.length;i++)assert.ok(catalogue[i].price>catalogue[i-1].price)
  for(const c of catalogue){assert.ok(vehicles[c.type],c.type);assert.ok(c.name)}
  assert.ok(recovery(byType.Fantoom)>recovery(byType.Laada));assert.equal(delivery,0)
})
test('buying takes the price on the server and keeps the car; too little money buys nothing',()=>{
  const x=world(1000),before=x.cash()
  let r=x.say({buy:{type:'Sport',color:colors[0]}})
  assert.match(r.error,/Raha ei jätku/);assert.equal(x.cars.list('me').length,0);assert.equal(x.cash(),before)
  r=x.say({buy:{type:'Laada',color:colors[1]}})
  assert.ok(r.bought&&isOwn(r.bought));assert.equal(x.cash(),before-byType.Laada.price)
  assert.equal(r.cars.length,1);assert.equal(r.cars[0].out,false)
  assert.match(x.say({buy:{type:'Nope',color:colors[0]}}).error,/ei müüda/)
  assert.match(x.say({buy:{type:'Laada',color:0x123456}}).error,/värv/)
})
test('a car is brought to the player for a fee and taken from where it stood before',()=>{
  const x=world(),id=x.say({buy:{type:'Car',color:colors[2]}}).bought,c0=x.cash()
  let r=x.say({call:{id,x:105,z:100,a:1}})
  assert.equal(r.called,id);assert.equal(r.fee,0);assert.equal(x.cash(),c0,'free')
  const v=x.room.values['ride:'+id]
  assert.deepEqual([v.type,v.x,v.z,v.wear,v.color,v.owner],['Car',105,100,0,colors[2],undefined])
  assert.ok(validState('city',x.room.values),'a ride the city takes, and one a page may drive')
  assert.ok(validState('city',{['ride:'+id]:{...v,owner:7}}))
  // Left somewhere else and called again: the old one goes, one car stands in the city.
  x.room.values['ride:'+id]={...v,x:900,z:900}
  x.p.x=300;r=x.say({call:{id,x:305,z:100,a:0}})
  assert.equal(x.room.values['ride:'+id].x,305);assert.deepEqual(x.gone,[id])
  assert.equal(Object.keys(x.room.values).length,1)
  // A wreck costs the repair and the tow.
  x.room.values['ride:'+id]={...x.room.values['ride:'+id],wear:3}
  const c1=x.cash();r=x.say({call:{id,x:302,z:100,a:0}})
  assert.equal(r.fee,recovery(byType.Car));assert.equal(x.cash(),c1-recovery(byType.Car));assert.equal(x.room.values['ride:'+id].wear,0)
})
test('the spot must be near, the car must be the player\'s, and a car someone drives stays',()=>{
  const x=world(),id=x.say({buy:{type:'Car',color:colors[0]}}).bought
  assert.match(x.say({call:{id,x:500,z:500,a:0}}).error,/kaugel/)
  assert.match(x.say({call:{id:'own-other-1',x:105,z:100,a:0}}).error,/pole sinu/)
  x.p.ride='Car';assert.match(x.say({call:{id,x:105,z:100,a:0}}).error,/Välju/);x.p.ride=''
  x.room.values['ride:'+id]={type:'Car',id,x:50,z:50,a:0,owner:'conn-9'};x.w.peers.set('s',{id:'conn-9'})
  assert.match(x.say({call:{id,x:105,z:100,a:0}}).error,/sõidab/)
  assert.equal(x.room.values['ride:'+id].x,50)
  assert.ok(!spotOk({x:0,z:0},{x:0.5,z:0,a:0}),'not under the player')
})
test('at most ten cars, and a car of one\'s own is never Kapajev\'s or Jasper\'s',async()=>{
  const x=world(500000)
  for(let i=0;i<most;i++)assert.ok(x.say({buy:{type:'Laada',color:colors[0]}}).bought)
  assert.match(x.say({buy:{type:'Laada',color:colors[0]}}).error,/juba/)
  const id=x.cars.list('me')[0].id
  assert.equal(takes({id,type:'Car'}),false);assert.equal(takes({id:'traffic-1',type:'Car'}),true)
  const {jasperStore}=await import('../server/jasper.mjs')
  const {middle,world:at,bay,inBay}=await import('../public/jasper-rules.js')
  const g=jasperStore(':memory:',x.money),q=at(bay.u,(bay.v0+bay.v1)/2)
  // The car's heading along the bay, as inBay wants it.
  const a=[0,Math.PI/2,Math.PI,-Math.PI/2].find(a=>inBay({x:q.x,z:q.z,a}))
  assert.ok(a!==undefined,'a heading that fits the bay')
  const r=g.sell({uid:'me',room:'city',x:middle.x,z:middle.z},{id,type:'Car',x:q.x,z:q.z,a},false,x.t0)
  assert.match(r.error||'',/Oma autot/,JSON.stringify(r))
})

// B2073: the garage house.
test('a garage is bought or made bigger for the difference, and an own car driven to the gate goes into a free bay',async()=>{
  const {garages,gate,exitSpot,bayAt,upgradeCost}=await import('../public/autod-rules.js')
  assert.equal(upgradeCost(2,6),garages[1].price-garages[0].price);assert.equal(upgradeCost(6,2),null)
  const x=world(80000),id=x.say({buy:{type:'Car',color:colors[0]}}).bought
  x.p.x=gate.x;x.p.z=gate.z
  x.room.values['ride:'+id]={type:'Car',id,x:gate.x,z:gate.z,a:0,owner:42};x.p.id=42
  assert.match(x.say({store:id}).error,/pole garaaži/)
  const c0=x.cash(),r=x.say({garage:2})
  assert.equal(r.bays,2);assert.equal(x.cash(),c0-garages[0].price)
  assert.match(x.say({garage:2}).error,/juba/)
  let s=x.say({store:id})
  assert.equal(s.stored,id);assert.equal(s.bay,0);assert.equal(x.room.values['ride:'+id],undefined,'gone from the city')
  assert.equal(s.cars[0].bay,0);assert.equal(s.cars[0].out,false)
  // Away from the gate a car does not go in; nor somebody else's.
  const id2=x.say({buy:{type:'Laada',color:colors[0]}}).bought
  x.room.values['ride:'+id2]={type:'Laada',id:id2,x:0,z:0,a:0,owner:42};x.p.x=0;x.p.z=0
  assert.match(x.say({store:id2}).error,/väravasse/)
  x.p.x=gate.x;x.p.z=gate.z;x.room.values['ride:'+id2].owner=7
  assert.match(x.say({store:id2}).error,/väravasse/,'not while another drives it')
  x.room.values['ride:'+id2].owner=42;assert.equal(x.say({store:id2}).bay,1)
  // Full: two bays.
  const id3=x.say({buy:{type:'Laada',color:colors[0]}}).bought
  x.room.values['ride:'+id3]={type:'Laada',id:id3,x:gate.x,z:gate.z,a:0,owner:42}
  assert.match(x.say({store:id3}).error,/täis/)
  // Driven out from the garage room: it stands at the gate, its bay free again.
  assert.match(x.say({drive:id}).error,/garaaži/);x.p.room='garaaz'
  const d=x.say({drive:id})
  assert.equal(d.driven,id);const v=x.room.values['ride:'+id]
  assert.deepEqual([v.x,v.z,v.owner],[exitSpot.x,exitSpot.z,undefined]);assert.ok(validState('city',x.room.values))
  assert.equal(x.cars.get(id).bay,null)
  // Brought from the garage by the phone: free, and the bay is free.
  x.p.room='city';x.p.x=100;x.p.z=100
  const b=x.say({call:{id:id2,x:104,z:100,a:0}})
  assert.equal(b.called,id2);assert.equal(b.fee,0);assert.equal(x.cars.get(id2).bay,null)
  for(let i=0;i<10;i++){const q=bayAt(i);assert.ok(Number.isFinite(q.x+q.z+q.a))}
})
// B2144: friends come to see the garage.
test('an owner invites a friend into the garage: the friend sees the same cars in the same bays, a stranger does not get in, and only the owner drives out',async()=>{
  const {exitSpot}=await import('../public/autod-rules.js')
  const x=world(80000),id=x.say({buy:{type:'Car',color:colors[0]}}).bought
  x.p.id=1;x.p.name='Mari';x.say({garage:2})
  x.room.values['ride:'+id]={type:'Car',id,x:0,z:0,a:0,owner:1}
  const {gate}=await import('../public/autod-rules.js');x.p.x=gate.x;x.p.z=gate.z
  assert.equal(x.say({store:id}).stored,id)
  const sent=[],friend={uid:'friend',id:2,name:'Jüri',room:'garaaz'},stranger={uid:'other',id:3,name:'Võõras',room:'garaaz'}
  const fs={},os={},ms={}
  x.w.peers=new Map([[ms,x.p],[fs,friend],[os,stranger]])
  x.w.send=(s,m)=>sent.push({to:s,m:m.autod})
  let now=x.t0+1e7,cf={},co={},cm={}
  const as=(p,s,c,o)=>{now+=1000;autod.autod({autod:o},{s,p,now,c,w:x.w});return sent.filter(e=>e.to===s).at(-1)?.m}
  // Not invited yet: no way in, by the tag or otherwise.
  x.p.room='garaaz'
  const own=as(x.p,ms,cm,{visit:true});assert.equal(own.visiting,null);assert.match(own.tag,/^g/);assert.equal(x.p.garage,own.tag)
  assert.match(as(friend,fs,cf,{visit:own.tag}).error,/kutsutud/);assert.notEqual(friend.garage,own.tag)
  // The owner invites the friend (by connection id); the friend hears it with the garage's tag, never the owner's identity.
  x.p.room='city'
  const r=as(x.p,ms,cm,{invite:2});assert.equal(r.inviteSent,'Jüri')
  const heard=sent.find(e=>e.to===fs&&e.m.invitedBy)?.m.invitedBy
  assert.deepEqual([heard.tag,heard.name],[own.tag,'Mari']);assert.ok(!Object.values(heard).includes('me'),'no uid')
  assert.match(as(x.p,ms,cm,{invite:99}).error,/pole/,'somebody who is not on')
  // In the garage room the friend sees the host's bays and cars as they stand, and is in the same garage.
  const v=as(friend,fs,cf,{visit:own.tag}).visiting
  assert.equal(v.bays,2);assert.deepEqual(v.cars.map(c=>[c.id,c.bay,c.type]),[[id,0,'Car']]);assert.equal(v.name,'Mari')
  assert.equal(friend.garage,x.p.garage)
  // The stranger, not invited, still does not get in; the friend may not drive the host's car out.
  assert.match(as(stranger,os,co,{visit:own.tag}).error,/kutsutud/);assert.notEqual(stranger.garage,own.tag)
  assert.match(as(friend,fs,cf,{drive:id}).error,/pole garaažis/);assert.equal(x.cars.get(id).bay,0)
  // Only from the garage room; the invite ends after half an hour.
  friend.room='city';assert.match(as(friend,fs,cf,{visit:own.tag}).error,/Mine garaaži/);friend.room='garaaz'
  now+=31*60000;assert.match(as(friend,fs,cf,{visit:own.tag}).error,/kutsutud/)
  // The owner drives out as before.
  x.p.room='garaaz';const d=as(x.p,ms,cm,{drive:id});assert.equal(d.driven,id)
  assert.deepEqual([x.room.values['ride:'+id].x,x.room.values['ride:'+id].z],[exitSpot.x,exitSpot.z])
})
test('the garage room shows only those in the same garage',async()=>{
  const g=await import('../public/plugins/garaaz/index.js'),{friends}=await import('../public/garage-state.js')
  friends.tag=null;assert.equal(g.hidden({garage:'gabc'}),true,'nobody before the server answers')
  friends.tag='gabc';assert.equal(g.hidden({garage:'gabc'}),false);assert.equal(g.hidden({garage:'gxyz'}),true);assert.equal(g.hidden({}),true)
  friends.tag=null
})
