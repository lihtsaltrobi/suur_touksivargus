// B1732: the budget for what is new in a frame (first-draw-rules.js), and the sign atlas's changed parts.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cost,fits,budget,parts,tooLong,BUDGET,COST} from '../public/first-draw-rules.js'

const take=(costs,budget)=>{let sum=0,n=0;while(n<costs.length&&fits(sum,costs[n],n,budget))sum+=costs[n++];return n}

test('a frame takes as many new things as its budget has room for, one at least',()=>{
  assert.equal(take([]),0)
  assert.equal(take([BUDGET*4,.1]),1) // a big one goes alone
  assert.equal(take([.5,.5,.5,.5],1.5),3)
  assert.equal(take([.1,BUDGET*4,.1]),1) // in the queue's order: nothing overtakes
})
test('a finished tile goes in a few frames, not in one and not in many',()=>{
  // Measured: 57 things, 254 buffers, 5.5 MB in the frame that showed a tile.
  const costs=Array.from({length:57},()=>cost({buffers:254/57,bytes:5.5*1048576/57}))
  let frames=0;for(let i=0;i<costs.length;frames++)i+=take(costs.slice(i))
  assert.ok(frames>=4&&frames<=12,'frames '+frames)
})
test('a thing costs more with its buffers and bytes',()=>{
  assert.equal(cost({}),COST.thing)
  assert.ok(cost({buffers:4})>cost({buffers:1}));assert.ok(cost({bytes:4e6})>cost({bytes:1e6}))
})
test('few changed parts of a texture go one by one, many as the box round them',()=>{
  const few=[[0,0,10,10],[500,500,10,10]]
  assert.equal(parts(few),few)
  const many=Array.from({length:20},(_,i)=>[i*30,8+i%2*16,20,16])
  assert.deepEqual(parts(many),[[0,8,590,32]])
})

test('a finished tile waits two seconds and sixty pictures for its things, ten seconds without pictures',()=>{
  assert.equal(tooLong(1900,500),false)
  assert.equal(tooLong(7000,20),false,'one frame stood still')
  assert.equal(tooLong(2100,61),true)
  assert.equal(tooLong(10001,0),true)
})

test('a slow frame takes more, up to a limit',()=>{
  assert.equal(budget(16),BUDGET);assert.equal(budget(30),BUDGET)
  assert.equal(budget(100),5);assert.equal(budget(5000),6)
})
