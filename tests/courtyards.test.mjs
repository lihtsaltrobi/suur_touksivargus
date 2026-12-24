// B1732: which rings of the source are courtyards (server/land.mjs): the real ones stay as they are.
import test from 'node:test'
import assert from 'node:assert/strict'
import {courtyards,untangled,sliver} from '../server/land.mjs'

const box=(x,z,w,d)=>[[x,z],[x,z+d],[x+w,z+d],[x+w,z],[x,z]]
test('real courtyards stay just as they are, in their order',()=>{
  const yards=[box(0,0,2,2),box(10,0,12,9),box(10,20,1.2,6),box(30,0,5,5)]
  assert.equal(courtyards(yards),yards)
  assert.equal(untangled(yards[1]),yards[1])
  // Two that share a corner or a side are two.
  const beside=[box(0,0,6,6),box(6,0,6,6),box(6,6,4,4)]
  assert.equal(courtyards(beside),beside)
})
test('rings of no width go',()=>{
  assert.ok(sliver([[0,0],[.5,.5],[0,0]]))
  assert.ok(sliver(box(0,0,40,.1)))
  assert.deepEqual(courtyards([[[0,0],[9,9],[0,0]],box(0,0,40,.1),box(5,5,4,4)]),[box(5,5,4,4)])
  assert.deepEqual(courtyards([[[0,0],[9,9],[0,0]]]),[])
})
test('of courtyards inside each other the largest stays',()=>{
  const large=box(0,0,10,8),nest=[1,2,3,4].map(k=>box(0,0,10-k,8-k))
  assert.deepEqual(courtyards([...nest,large,box(20,0,3,3)]),[large,box(20,0,3,3)])
})
test('a ring that runs back to one corner again and again keeps its outline',()=>{
  const fan=[[0,0],[10,0],[10,10]];for(let k=1;k<9;k++)fan.push([0,10-k],[10,10])
  fan.push([0,1],[0,0])
  const clean=untangled(fan)
  assert.deepEqual(clean,[[0,0],[10,0],[10,10],[0,1],[0,0]])
  // What follows a loop cut off belongs to the rest of the ring, not to the loop (a house in Räpina).
  assert.deepEqual(untangled([[0,0],[13.29,-3.1],[13.07,-3.43],[26.85,-2.35],[21.88,-9.53],[13.07,-3.43],[0,0]]),[[13.07,-3.43],[26.85,-2.35],[21.88,-9.53],[13.07,-3.43]])
  // A spike over the next edge but one is cut off where they cross.
  assert.deepEqual(untangled([[0,0],[10,0],[10,10],[0,6],[0,10],[2,4],[0,0]]),[[1.18,6.47],[2,4],[0,0],[10,0],[10,10],[1.18,6.47]])
  // The larger loop goes on also when the small one comes first.
  assert.deepEqual(untangled([[0,0],[1,0],[0,0],[0,9],[9,9],[9,0],[0,0]]),[[0,0],[0,9],[9,9],[9,0],[0,0]])
})
