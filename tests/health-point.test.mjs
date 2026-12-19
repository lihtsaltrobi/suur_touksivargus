import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {distance} from '../public/city.js'
import {healthPoint} from '../public/service-places.js'
import {spots,kinds} from '../public/spots.js'
import {name,isOpen,visitors,spots as places,aid,heal,rest,layout} from '../public/health-point-rules.js'

const at=h=>h*60

test('B1070: open from noon till two at night, every day',()=>{
  for(const h of [12,15,20,23.5,0,1.9])assert.ok(isOpen(at(h)),h+':00 open')
  for(const h of [2,5,9,11.9])assert.ok(!isOpen(at(h)),h+':00 shut')
})

test('B1070: nobody while shut, a few by day, more in the evening and late',()=>{
  for(let day=1;day<=7;day++){
    let dayN=0,eveN=0
    for(let m=0;m<1440;m+=30){
      const n=visitors(m,day)
      assert.ok(Number.isInteger(n)&&n>=0&&n<=places.length)
      if(!isOpen(m))assert.equal(n,0)
      if(m>=at(12)&&m<at(16))dayN+=n
      if(m>=at(20)&&m<at(24))eveN+=n
    }
    assert.ok(eveN>dayN,'day '+day+': evening '+eveN+' > day '+dayN)
    assert.equal(visitors(at(21),day),visitors(at(21)+10,day),'one draw per half hour')
  }
})

test('B1070: first aid heals a little, once in a while, never past 100',()=>{
  const a=aid(50,10)
  assert.equal(a.health,50+heal);assert.equal(a.gained,heal);assert.equal(a.ready,10+rest)
  const b=aid(a.health,20,a.ready)
  assert.equal(b.health,a.health);assert.equal(b.gained,0)
  assert.equal(aid(95,500,a.ready).health,100)
  assert.equal(aid(100,500).gained,0)
})

test('B1070: its own badge on the map, at the door, in Kopli by the tram terminus',async()=>{
  assert.ok(kinds.health&&kinds.health[0]&&kinds.health[1]!==kinds.hospital[1])
  const pin=spots([]).find(s=>s.kind==='health')
  assert.equal(pin.name,name);assert.deepEqual([pin.x,pin.z],[healthPoint.x,healthPoint.z]);assert.ok(pin.always)
  // The Kopli tram stop (server/transit.json.gz) is a short walk away, the tracks are not under it.
  assert.ok(Math.hypot(healthPoint.cx+3811,healthPoint.cz+2489)<45)
  const r=Math.hypot(9.2,layout.box.d)/2
  for(let i=-14;i<=-12;i++)for(let j=-9;j<=-7;j++){
    const t=await data('tile',i,j)
    for(const line of t.trams)assert.ok(distance(line,healthPoint.cx,healthPoint.cz)>r+5)
    for(const d of t.details)if(d[0]==='tree')assert.ok(Math.hypot(d[1]-healthPoint.cx,d[2]-healthPoint.cz)>r+1)
  }
})
