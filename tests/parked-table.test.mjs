// B1982: the row of numbers of a tile's standing cars, and the keys of what others have taken.
import test from 'node:test'
import assert from 'node:assert/strict'
import {parkedRow,keepBusy} from '../public/parked-table.js'
import {shift} from '../public/parked-cars.js'
import {sharedKeys} from '../public/shared-list.js'

const car=(x,z)=>({x,z,slab:{},off:false})
test('the row holds the cars of the street and then those of the decks, and stays while nobody comes or goes',()=>{
  const a=[car(1,2),car(3,4)],deck={x:5,z:6,off:false},t={standing:[...a],decked:[deck],props:a.map(q=>q.slab)},row=parkedRow(t)
  assert.deepEqual([[...row.x],[...row.z],row.ground,row.awake,[...row.busy]],[[1,3,5],[2,4,6],2,3,[1,1,1]])
  assert.ok(row.cars[2]===deck)
  assert.ok(parkedRow(t)===row)
  assert.deepEqual(parkedRow({}).cars,[]);assert.equal(parkedRow({decked:[deck]}).ground,0)
})
test('one car that comes as another leaves makes the row anew, though the list is as long as it was',()=>{
  const [a,b,c]=[car(1,1),car(2,2),{...car(3,3),off:true}],t={standing:[a,b],props:[a.slab,b.slab]},row=parkedRow(t)
  shift(t,a);shift(t,c)
  assert.equal(t.standing.length,2)
  const now=parkedRow(t);assert.ok(now!==row);assert.deepEqual([...now.x],[2,3]);assert.equal(now.awake,2)
  // Built again with lists of its own.
  t.standing=[...t.standing];assert.ok(parkedRow(t)!==now)
})
test('how many cars are to be looked at whatever their distance is counted once each',()=>{
  const row=parkedRow({standing:[car(1,1),car(2,2)]})
  keepBusy(row,0,false);keepBusy(row,0,false);assert.equal(row.awake,1)
  keepBusy(row,0,true);keepBusy(row,0,true);keepBusy(row,1,false);assert.deepEqual([row.awake,[...row.busy]],[1,[1,0]])
})
test('the keys of the taken ones are the same array until one is taken or given back',()=>{
  const of=sharedKeys('ride:p'),one=of({'ride:p1':{v:1},'ride:q':{},'door:1':{}})
  assert.deepEqual(one,['ride:p1'])
  assert.ok(of({'ride:p1':{v:2},'ride:z':{}})===one)
  const two=of({'ride:p1':{},'ride:p2':{}});assert.deepEqual(two,['ride:p1','ride:p2'])
  assert.deepEqual(of({'ride:p1':null,'ride:p2':{}}),['ride:p2']);assert.deepEqual(of({}),[])
})
