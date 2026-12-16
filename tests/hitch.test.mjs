import test from 'node:test'
import assert from 'node:assert/strict'
import {tartu,canPick,arrived,tip,goalFor,roadside,freeSeat,hitchOf,left,places} from '../public/hitch-rules.js'
import {choose} from '../public/seats.js'

test('only Tartu maantee counts, in either spelling',()=>{
  assert.equal(tartu('Tartu mnt'),true)
  assert.equal(tartu('Tartu maantee'),true)
  assert.equal(tartu('Vana-Tartu mnt'),false)
  assert.equal(tartu(undefined),false)
})

test('pick up when stopped beside them, arrive slowly near the place',()=>{
  assert.equal(canPick(0,5),true)
  assert.equal(canPick(3,2),false)
  assert.equal(canPick(0,7),false)
  assert.equal(arrived(1,20),true)
  assert.equal(arrived(1,30),false)
  assert.equal(arrived(8,2),false)
})

test('the tip is small and grows with the distance',()=>{
  assert.equal(tip(0),3)
  assert.equal(tip(1000),7)
  assert.equal(tip(3000),15)
})

test('the destination is a real place 0.5–3 km away',()=>{
  const [a]=places
  for(let i=0;i<10;i++){
    const g=goalFor(a.x,a.z,()=>i/10),d=Math.hypot(g.x-a.x,g.z-a.z)
    assert.ok(d>=500&&d<=3000,g.name+' '+d)
  }
  assert.equal(goalFor(1e6,1e6),null)
})

test('the roadside spot is on the right-hand verge of Tartu maantee, facing the road',()=>{
  // Northbound (towards −z): the right-hand verge is east, at +x.
  const ways=[{name:'Tartu mnt',width:10,line:[[0,0],[0,-200]]},{name:'Liivalaia',width:10,line:[[50,0],[50,-200]]}]
  const s=roadside(ways,0,-100,()=>0)
  assert.ok(Math.abs(s.x-6.4)<1e-9)
  assert.ok(Math.hypot(s.x,s.z+100)>=40)
  // Facing −x, back towards the road: forward is (−sin a, −cos a).
  assert.ok(Math.abs(-Math.sin(s.a)+1)<1e-9)
  assert.equal(roadside(ways,5000,0),null)
  assert.equal(roadside([{name:'Tartu mnt',width:2,line:[[0,0],[0,-200]]}],0,-100),null)
})

test('the hitchhiker takes a free seat and holds it against players',()=>{
  const me=5,players=[{id:2,seat:{with:me,at:1}}]
  assert.equal(freeSeat(players,me,'Car'),2)
  assert.equal(freeSeat([...players,{id:3,seat:{with:me,at:2}},{id:4,seat:{with:me,at:3}}],me,'Car'),0)
  assert.equal(freeSeat([],me,'Sport'),1)
  assert.equal(freeSeat([{id:2,seat:{with:me,at:1}}],me,'Moto'),0)
  // A player boarding later skips the hitchhiker's seat, even with a lower id.
  assert.equal(choose([{id:me,ride:'Car',hitch:{at:1,look:0}}],1,me,'Car'),2)
  assert.equal(choose([{id:me,ride:'Car',hitch:{at:1,look:0}}],1,me,'Car',1),2)
})

test('the broadcast hitch field is checked',()=>{
  assert.deepEqual(hitchOf({ride:'Car',hitch:{at:3,look:2}}),{at:3,look:2})
  assert.equal(hitchOf({ride:'Sport',hitch:{at:2,look:0}}),undefined)
  assert.equal(hitchOf({ride:'',hitch:{at:1,look:0}}),undefined)
  assert.equal(hitchOf({ride:'Car',hitch:{at:1,look:9}}),undefined)
  assert.equal(hitchOf({ride:'Car',hitch:'x'}),undefined)
})

test('leaving or wrecking the vehicle ends the ride',()=>{
  assert.equal(left({ride:'Car',wear:1},'Car'),'')
  assert.equal(left({ride:'',wear:0},'Car'),'out')
  assert.equal(left({ride:'Van',wear:0},'Car'),'out')
  assert.equal(left({ride:'Car',wear:3},'Car'),'wreck')
})
