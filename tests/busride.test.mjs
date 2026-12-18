import test from 'node:test'
import assert from 'node:assert/strict'
import {route} from '../public/transit.js'
import {stopNames,at,upcoming,ahead,left,leave,canHurry} from '../public/busride-rules.js'

// A straight 500 m line with stops at 100, 200, 300 and 400 m; one named platform beside each but the third.
const r=()=>route([1,'5','Männiku',[0,0,500,0],[100,200,300,400]])
const named=[[100,8,'Kose',1],[201,-6,'Lükati tee',1],[400,3,'Männiku',1],[300,90,'Far away',1]]
const bus=(o={})=>({r:r(),next:1,wait:0,boarded:1,dest:null,off:false,...o})

test('stops take the nearest named platform, else the street, else a number',()=>{
  assert.deepEqual(stopNames(r(),named,(x)=>x===300?'Tartu mnt':''),['Kose','Lükati tee','Tartu mnt','Männiku'])
  assert.deepEqual(stopNames(r(),named),['Kose','Lükati tee','Peatus 3','Männiku'])
})
test('stops left count down to the chosen one and the list holds only stops ahead',()=>{
  // Driving to stop 1, or standing at stop 1 (next already moved on).
  assert.equal(left(bus(),3),3)
  assert.equal(left(bus({next:2,wait:5}),3),2)
  assert.equal(left(bus({next:4,wait:5}),3),0)
  assert.equal(left(bus(),null),null)
  assert.deepEqual(ahead(bus({next:2,wait:5})),[2,3])
  assert.deepEqual([at(bus()),upcoming(bus()),at(bus({next:2,wait:3})),upcoming(bus({next:2,wait:3}))],[-1,1,1,1])
})
test('the passenger rides past stops until the chosen one, E, or the end of the line',()=>{
  // Boarded at stop 0 (next 1 while waiting there): the boarding stop never drops them.
  assert.equal(leave(bus({wait:4})),'')
  // Past stops 1 and 2 still aboard, out at the chosen stop 3.
  assert.equal(leave(bus({next:2,wait:4,dest:3})),'')
  assert.equal(leave(bus({next:3,wait:4,dest:3})),'')
  assert.equal(leave(bus({next:3,wait:0,dest:3})),'')
  assert.equal(leave(bus({next:4,wait:4,dest:3})),'dest')
  // Without a choice they stay until the last stop.
  assert.equal(leave(bus({next:3,wait:4})),'')
  assert.equal(leave(bus({next:4,wait:4})),'end')
  assert.equal(leave(bus({state:'end'})),'end')
  // E at a stop, also the boarding one, or queued while moving and then the next stop.
  assert.equal(leave(bus({wait:4,off:true})),'asked')
  assert.equal(leave(bus({next:2,off:true})),'')
  assert.equal(leave(bus({next:3,wait:6,off:true})),'asked')
})

test('B1490: a ride can be fast-forwarded (K, touch ⏩) while a stop is left ahead',()=>{
  assert.equal(canHurry(null),false)
  assert.equal(canHurry(bus()),true)
  assert.equal(canHurry(bus({next:3,dest:3})),true)
  // Standing at the last stop, or past it: nothing left to skip to.
  assert.equal(canHurry(bus({next:4,wait:4})),false)
})
