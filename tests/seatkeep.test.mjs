import test from 'node:test'
import assert from 'node:assert/strict'
import {grace,validKey,makeKey,driverOf,keep} from '../public/seatkeep-rules.js'
import {seatOf,offer,passengers} from '../public/seats.js'

const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-9)
const v3=(x=0,y=0,z=0)=>({x,y,z,set(a,b,c){this.x=a;this.y=b;this.z=c}})
const actor=(x=0,z=0,a=0)=>({position:v3(x,0,z),rotation:{x:0,y:a,z:0}})
const KEY='mari0car1key'

test('B1604: a ride key is short, random and checked on the wire',()=>{
  for(let i=0;i<20;i++)assert.ok(validKey(makeKey()))
  assert.equal(makeKey(()=>0),'aaaaaaaaaaaa')
  assert.equal(makeKey(()=>.9999999),'999999999999')
  for(const k of [undefined,12345678,'short','UPPERCASE123','x'.repeat(17),'has space12',{}])assert.equal(validKey(k),undefined)
  // The seat carries a valid key along with the driver's id, and drops a bad one.
  assert.deepEqual(seatOf({seat:{with:4,at:2,key:KEY,type:'Car'}}),{with:4,at:2,key:KEY})
  assert.deepEqual(seatOf({seat:{with:4,at:2,key:'<script>'}}),{with:4,at:2})
  // The ride offer names the driver's key, so boarding stores it.
  const me={x:0,y:0,z:0,room:'city'},car={id:2,ride:'Car',x:2,y:0,z:0,a:0,room:'city',speed:0,rideKey:KEY}
  assert.equal(offer([car],9,me).key,KEY)
})

test('B1604: the driver is found by key whatever id they came back with, never by a stale id',()=>{
  const seat={with:2,at:1,key:KEY}
  const back={id:5,rideKey:KEY},stranger={id:2,ride:'Car',rideKey:'someone0else'}
  assert.equal(driverOf(seat,[stranger,back],9),back)
  assert.equal(driverOf(seat,[stranger],9),null)
  assert.equal(driverOf(null,[back],9),null)
  // A seat without a key (an older driver) trusts the id only on the connection it boarded on.
  assert.equal(driverOf({with:2,at:1},[stranger],9,true),stranger)
  assert.equal(driverOf({with:2,at:1},[stranger],9,false),null)
  // Never oneself, even if the passenger's new id is the driver's old one.
  assert.equal(driverOf({with:9,at:1},[{id:9}],9),null)
})

test('B1604: offline the passenger waits; online the driver has the grace to come back',()=>{
  assert.deepEqual(keep({found:true,online:true,lost:500,now:1000}),{lost:0,act:'ride'})
  // The clock does not run while the socket is down, however long the restart takes.
  assert.deepEqual(keep({found:false,online:false,lost:0,now:1e6}),{lost:0,act:'wait'})
  assert.deepEqual(keep({found:false,online:false,lost:1000,now:1e6}),{lost:0,act:'wait'})
  assert.deepEqual(keep({found:false,online:true,lost:0,now:1000}),{lost:1000,act:'wait'})
  assert.deepEqual(keep({found:false,online:true,lost:1000,now:1000+grace-1}),{lost:1000,act:'wait'})
  assert.deepEqual(keep({found:false,online:true,lost:1000,now:1000+grace}),{lost:1000,act:'gone'})
  assert.equal(grace,15000)
})

// A passenger (id 9, later 1) in Mari's car (id 2, later 5) through a server restart.
function ride(){
  const p={x:0,y:0,z:0,a:0,room:'city'},toasts=[],sent=[]
  const net={id:9,online:true,t:0,now(){return this.t},update:()=>sent.push(JSON.parse(JSON.stringify(p)))}
  const s={p,toasts,sent,net,list:[{id:2,name:'Mari',ride:'Car',room:'city',x:2,y:0,z:0,a:0,speed:0,rideKey:KEY}],actors:new Map([[2,actor(2,0)]])}
  s.seats=passengers({p,net,actors:s.actors,others:()=>s.list,toast:m=>toasts.push(m),
    name:id=>s.list.find(q=>q.id===id)?.name||'P'+id,blocked:()=>false,reset(){p.reset=(p.reset||0)+1}})
  s.seats.board(s.seats.offer())
  s.seats.update()
  return s
}
function restart(s){
  s.net.online=false;s.list=[];s.actors.clear()
  for(let i=0;i<50;i++){s.net.t+=1000;s.seats.update()} // the server is down for 50 s
  s.net.id=1;s.net.online=true
}

test('B1604: a passenger stays in the seat through a restart and finds the driver under the new id',()=>{
  const s=ride(),{p,seats,net}=s
  assert.deepEqual(s.sent.at(-1).seat,{with:2,at:1,type:'Car',key:KEY})
  const seated=[p.x,p.y,p.z,p.a]
  assert.ok(near(seated,[2.42,0,-.05,0]))
  restart(s)
  // Back online before the driver: still seated where the car was, nobody's seat on the wire.
  for(let i=0;i<10;i++){net.t+=1000;seats.update()}
  assert.ok(p.seat);assert.ok(near([p.x,p.y,p.z,p.a],seated))
  assert.equal(seatOf(p),null)
  assert.equal(seats.label(),'Oota juhti: Mari')
  // Someone else now has the driver's old id and drives a car of the same type: not Mari.
  s.list=[{id:2,name:'Juku',ride:'Car',room:'city',x:80,y:0,z:0,a:0,rideKey:'juku0car0key'}]
  s.actors.set(2,actor(80,0));net.t+=1000;seats.update()
  assert.equal(p.seat.with,0);assert.ok(near([p.x,p.z],[2.42,-.05]))
  // Mari is back as id 5: the same seat in her car, wherever she drove meanwhile.
  s.list.push({id:5,name:'Mari',ride:'Car',room:'city',x:30,y:0,z:4,a:0,speed:3,rideKey:KEY})
  s.actors.set(5,actor(30,4));net.t+=1000;seats.update()
  assert.deepEqual(p.seat,{with:5,at:1,type:'Car',key:KEY})
  assert.ok(near([p.x,p.z],[30.42,3.95]))
  assert.equal(seats.label(),'Naudi sõitu · juhib Mari')
  assert.deepEqual(s.toasts,[])
  assert.equal(p.fall,undefined)
})

test('B1604: a driver who does not come back leaves the passenger standing beside the car, not thrown',()=>{
  const s=ride(),{p,seats,net}=s
  restart(s)
  s.list=[{id:3,name:'Juku',room:'city',x:50,y:0,z:0,a:0}]
  for(let i=0;i<14;i++){net.t+=1000;seats.update()}
  assert.ok(p.seat)
  net.t+=2000;seats.update()
  assert.equal(p.seat,undefined)
  assert.deepEqual(s.toasts,['Mari läks ära'])
  // Beside the front passenger door of where the car last stood, on its level, with no fall or launch.
  assert.ok(near([p.x,p.y,p.z],[2+1.5,0,-.05]))
  assert.equal(p.fall,undefined)
  assert.ok(p.reset>=2)
  assert.equal(s.sent.at(-1).seat,undefined)
})

test('B1604: two passengers coming back in either order keep their own seats',()=>{
  for(const order of [['other','me'],['me','other']]){
    const s=ride(),{p,seats,net}=s
    // Before the restart a second passenger (id 4) sat in seat 2; this one is in seat 1.
    p.seat.at=1
    restart(s)
    net.id=7
    const mari={id:3,name:'Mari',ride:'Car',room:'city',x:2,y:0,z:0,a:0,rideKey:KEY},other={id:6,seat:{with:3,at:2,key:KEY}}
    s.actors.set(3,actor(2,0))
    for(const who of order){
      s.list=who==='other'?[mari,other]:[mari];net.t+=1000;seats.update()
    }
    s.list=[mari,other];net.t+=1000;seats.update()
    assert.deepEqual(p.seat,{with:3,at:1,type:'Car',key:KEY},order.join())
  }
  // A lower id claiming the same seat still wins it, as before: this passenger moves on, never doubles up.
  const s=ride(),{p,seats,net}=s
  restart(s);net.id=7
  s.list=[{id:3,name:'Mari',ride:'Car',room:'city',x:2,y:0,z:0,a:0,rideKey:KEY},{id:6,seat:{with:3,at:1,key:KEY}}]
  s.actors.set(3,actor(2,0));net.t+=1000;seats.update()
  assert.equal(p.seat.at,2)
})

test('B1604: the driver keeps the car and is not told that the crew got out and in again',()=>{
  const p={x:0,y:0,z:0,a:0,ride:'Car',room:'city'},toasts=[]
  const net={id:2,online:true,t:0,now(){return this.t},update(){}}
  let list=[{id:9,seat:{with:2,at:1,key:p.rideKey}}]
  const seats=passengers({p,net,actors:new Map(),others:()=>list,toast:m=>toasts.push(m),name:id=>'P'+id,blocked:()=>false,reset(){}})
  seats.update()
  assert.deepEqual(toasts,['P9 tuli kaasa'])
  assert.ok(validKey(p.rideKey))
  const key=p.rideKey
  net.online=false;list=[];net.t+=5000;seats.update()
  net.id=5;net.online=true;net.t+=5000;seats.update()
  list=[{id:1,seat:{with:5,at:1,key}}];net.t+=3000;seats.update()
  assert.deepEqual(toasts,['P9 tuli kaasa'])
  assert.equal(p.ride,'Car');assert.equal(p.rideKey,key)
  // Later arrivals are told again.
  net.t+=20000;list=[{id:1,seat:{with:5,at:1,key}},{id:8,seat:{with:5,at:2,key}}];seats.update()
  assert.deepEqual(toasts,['P9 tuli kaasa','P8 tuli kaasa'])
})

