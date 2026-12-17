import test from 'node:test'
import assert from 'node:assert/strict'
import {level,storey,upstairs,ceiling,look,stops,haircut,salon} from '../public/office-rules.js'

test('Toompuiestee 35 takes its height from the block and keeps the 3rd floor among its storeys',()=>{
  const real=look([-3.24,-.74,'Toompuiestee','35','office',''],29)
  assert.equal(real.top,29)
  assert.ok(real.floors.includes(level))
  assert.ok(real.floors.at(-1)+3.1<=real.top)
  assert.equal(look(undefined,undefined).top,16)
  assert.equal(look(null,80).top,32)
  assert.notEqual(look([0,0,'X','1','office','brick'],20).stone,real.stone)
})
test('ceilings: street level under the slab at 4 m, the office floor under its own',()=>{
  assert.deepEqual(ceiling(0),{body:2,eye:3.8})
  assert.ok(upstairs(level)&&!upstairs(0)&&!upstairs(level+storey+1))
  assert.ok(ceiling(level).body<level+storey&&ceiling(level).eye<level+storey)
  assert.equal(ceiling(20),null)
})
test('the stairwell lists the salon, the office, the flat and the street',()=>{
  const list=stops()
  assert.deepEqual(list.map(s=>s[0]),['Juuksur Lokilind (0. korrus)','Industry62 (3. korrus)','Korter 62 (0. korrus)','Tänavale · Toompuiestee'])
  assert.equal(list[1][1].y,level)
  assert.ok(list[3][1].u>7) // outside the front wall
})
test('a new hairstyle costs the fee once, the same one is free, too little money keeps it',()=>{
  const stats={money:20}
  assert.deepEqual(haircut(stats,true),{ok:true,paid:salon.fee})
  assert.equal(stats.money,20-salon.fee)
  assert.deepEqual(haircut(stats,false),{ok:true,paid:0})
  stats.money=salon.fee-1
  assert.equal(haircut(stats,true).ok,false)
  assert.equal(stats.money,salon.fee-1)
})
