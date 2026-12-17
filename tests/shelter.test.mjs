import test from 'node:test'
import assert from 'node:assert/strict'
import {covered,exposure} from '../public/shelter-rules.js'
import {inside,solid} from '../public/city.js'
import {level,storey} from '../public/office-rules.js'

test('office floor is covered by the storeys above, the street outside is not (B1055)',()=>{
  // The office box as city.js builds it: slab mass to the floor, the mass above from the ceiling.
  const box=[{...solid(0,0,14,36,level),base:4},{...solid(0,0,14,36,30),base:level+storey}]
  assert.ok(covered(box,0,level+1.6,0,inside))
  assert.ok(covered(box,2,1.6,5,inside),'under the slab at street level')
  assert.ok(!covered(box,20,1.6,0,inside),'beside the building')
  assert.ok(!covered(box,0,31,0,inside),'above the roof')
  assert.ok(covered([solid(50,0,10,10,20)],50,5,0,inside),'inside a plain building volume')
})
test('precipitation fades out under cover in half a second and comes back',()=>{
  let e=1
  for(let i=0;i<15;i++)e=exposure(e,true,1/60)
  assert.ok(e>0&&e<1)
  for(let i=0;i<20;i++)e=exposure(e,true,1/60)
  assert.equal(e,0)
  for(let i=0;i<32;i++)e=exposure(e,false,1/60)
  assert.equal(e,1)
})
