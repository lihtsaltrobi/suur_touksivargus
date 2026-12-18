// B1322: sounds behind houses (hush-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {blocks,walls,damp,inside} from '../public/hush-rules.js'

// A 10 m square house at 0..10 x 0..10, as city.js keeps it.
const house=(x,z,w=10,d=10)=>({line:[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]],minX:x,maxX:x+w,minZ:z,maxZ:z+d})

test('a house between the listener and the sound blocks it; beside it or with an end inside it does not', () => {
  const h=house(0,0)
  assert.ok(blocks(h,-5,5,15,5))
  assert.ok(!blocks(h,-5,-5,15,-5),'passes beside')
  assert.ok(!blocks(h,-5,5,-1,5),'stops short')
  assert.ok(!blocks(h,5,5,25,5),'the sound is in the house (a door, a tower)')
  assert.ok(blocks(h,-3,-3,13,13),'across the corner')
  assert.ok(inside(h.line,5,5)&&!inside(h.line,-1,5))
  // An outline without its first point repeated at the end closes too.
  assert.ok(blocks({...h,line:h.line.slice(0,4)},5,-5,5,15))
})

test('two houses take more than one, and three or more as much as three', () => {
  const row=[house(0,0),house(20,0),house(40,0),house(60,0)]
  assert.equal(walls(row,-5,5,15,5),1)
  assert.equal(walls(row,-5,5,35,5),2)
  assert.equal(walls(row,-5,5,85,5),3)
  assert.equal(walls(row,-5,-5,85,-5),0)
  const [a,b,c,d]=[0,1,2,3].map(damp)
  assert.ok(a.level===1&&a.hz>=20000)
  assert.ok(b.level<a.level&&c.level<b.level&&d.level<c.level&&b.hz<2000&&c.hz<b.hz&&d.hz<c.hz)
  assert.deepEqual(damp(7),d)
})
