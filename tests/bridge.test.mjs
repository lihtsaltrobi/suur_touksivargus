import test from 'node:test'
import assert from 'node:assert/strict'
import {terrain,deck} from '../public/streets.js'

// A tile far from the office with a cutting through its middle: the ground
// model drops eight metres in the central columns.
function cutTile(ways){
  const t={x:600,z:0,ways,grid:Array.from({length:289},(_,i)=>i%17>=7&&i%17<=9?14.8-8:14.8)}
  t.height=(x,z)=>deck(t,x,z)??terrain(t,x,z)
  return t
}
const road={line:[[500,0],[700,0]],width:7}

test('a bridge keeps its deck level over a cutting the ground model dips into',()=>{
  const t=cutTile([{...road,bridge:true}])
  assert.ok(terrain(t,600,0)<-7,'the cutting is missing from the ground model')
  assert.ok(Math.abs(t.height(600,0))<1e-9,'deck height '+t.height(600,0))
  assert.ok(Math.abs(t.height(600,3))<1e-9,'the deck should span the road width')
})

test('off the bridge and on an ordinary road the ground model decides',()=>{
  const bridged=cutTile([{...road,bridge:true}])
  assert.ok(bridged.height(600,20)<-7)
  const plain=cutTile([road])
  assert.ok(plain.height(600,0)<-7)
})
