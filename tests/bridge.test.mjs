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

// B1419: a way only takes its own deck. A street crossing under the bridge stays on the ground,
// while the bridge way itself, and whoever stands on the deck, are lifted.
test('a way crossing under a bridge keeps ground height, the bridge way gets the deck',()=>{
  const bridge={...road,bridge:true},under={line:[[600,-100],[600,100]],width:7}
  const t=cutTile([bridge,under])
  assert.ok(Math.abs(deck(t,600,0,bridge))<1e-9,'bridge deck '+deck(t,600,0,bridge))
  assert.equal(deck(t,600,0,under),null)
  assert.equal(deck(t,600,0,null),null)
  assert.ok(Math.abs(t.height(600,0))<1e-9,'standing on the deck')
})
