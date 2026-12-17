import test from 'node:test'
import assert from 'node:assert/strict'
import {useful,afoot,cityPickups,cityItem,officerLoot,soak,apply,items,respawn,dropLife} from '../public/pickup-rules.js'
import {pickupLedger} from '../server/state.mjs'
import {weapons} from '../public/weapons.js'

test('city pickups are seeded per tile, the same everywhere, inside their tile',()=>{
  assert.deepEqual(cityPickups(2,-3),cityPickups(2,-3))
  assert.notDeepEqual(cityPickups(2,-3),cityPickups(3,-3))
  let n=0
  for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)for(const q of cityPickups(i,j)){
    n++
    assert.ok(Math.abs(q.x-i*300)<150&&Math.abs(q.z-j*300)<150&&items[q.kind])
    assert.deepEqual(cityItem(q.id),q)
  }
  assert.ok(n>200&&n<480)
  assert.equal(cityItem('c1,1,9'),undefined)
  assert.equal(cityItem('x'),undefined)
})
test('the first claim wins, a second player hears it is taken, and it respawns',()=>{
  const ledger=pickupLedger(),q=cityPickups(0,0)[0]
  const a={room:'city',x:q.x+1,z:q.z},b={room:'city',x:q.x,z:q.z+1}
  assert.equal(ledger.take(q.id,{room:'city',x:q.x+200,z:q.z},0).error,'far')
  const got=ledger.take(q.id,a,10)
  assert.equal(got.item.id,q.id);assert.equal(got.until,10+respawn)
  assert.equal(ledger.take(q.id,b,20).error,'taken')
  assert.deepEqual(Object.keys(ledger.snapshot(20).taken),[q.id])
  assert.ok(ledger.take(q.id,b,10+respawn).item)
  assert.equal(ledger.take('c0,0,99',a,0).error,'gone')
})
test('officer drops are validated, claimed once and expire',()=>{
  const ledger=pickupLedger(),me={room:'city',x:0,z:0}
  assert.equal(ledger.drop({kind:'rocket',x:1,y:0,z:1},me,0),undefined)
  assert.equal(ledger.drop({kind:'vest',x:500,y:0,z:1},me,0),undefined)
  const d=ledger.drop({kind:'vest',x:2,y:0,z:1},me,0)
  assert.equal(ledger.snapshot(0).drops.length,1)
  assert.ok(ledger.take(d.id,me,5).item)
  assert.equal(ledger.take(d.id,me,6).error,'taken')
  const e=ledger.drop({kind:'ammo',x:2,y:0,z:1},me,0)
  assert.equal(ledger.snapshot(dropLife).drops.length,0)
  assert.equal(ledger.take(e.id,me,dropLife).error,'gone')
})
test('loot, armour and applying items',()=>{
  assert.equal(officerLoot(false,.9,0),null)
  assert.equal(officerLoot(true,0,0),'gun1')
  const stats={money:0,health:50,ammo:0,armour:0,owned:[0],rounds:[0,0,0,0]}
  apply(stats,{kind:'vest'});apply(stats,{kind:'vest'});apply(stats,{kind:'vest'})
  assert.equal(stats.armour,100)
  assert.equal(soak(stats,50),20);assert.equal(stats.armour,70)
  apply(stats,{kind:'gun1'},0,weapons)
  assert.deepEqual(stats.owned,[0,1]);assert.equal(stats.rounds[1],weapons[1].pack)
  apply(stats,{kind:'gun1'},0,weapons);assert.equal(stats.rounds[1],2*weapons[1].pack)
  apply(stats,{kind:'ammo'},0,weapons);assert.equal(stats.ammo,15)
  apply(stats,{kind:'cash',cash:12});assert.equal(stats.money,12)
  apply(stats,{kind:'medkit'});assert.equal(stats.health,100)
})
test('walking over an item takes it only on foot and only when it helps',()=>{
  assert.ok(afoot({},false))
  for(const p of [{ride:'Car'},{ride:'Bolt'},{seat:{}},{bus:'b1'},{carry:1},{swimming:true}])assert.ok(!afoot(p,false),Object.keys(p)[0])
  assert.ok(!afoot({},true))
  const hurt={health:40,armour:0},well={health:100,armour:100}
  for(const kind of ['cash','ammo','gun1'])assert.ok(useful(well,{kind}))
  for(const kind of ['snack','medkit','vest'])assert.ok(useful(hurt,{kind})&&!useful(well,{kind}),kind)
})
