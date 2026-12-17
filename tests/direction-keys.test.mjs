import test from 'node:test'
import assert from 'node:assert/strict'
import {DirectionKeys} from '../public/direction-keys.js'
import {G,runFrame} from '../public/game.js'

test('two events between frames steer just once without keeping a key held',()=>{
  const keys=G.keys
  keys.press('ArrowLeft','Car')
  keys.delete('ArrowLeft')
  assert.equal(keys.has('ArrowLeft'),false)
  assert.equal(keys.axis('ArrowLeft','ArrowRight','Car'),1)
  runFrame(.016)
  assert.equal(keys.axis('ArrowLeft','ArrowRight','Car'),0)
})

test('held direction takes priority and stops as soon as released',()=>{
  const keys=new DirectionKeys()
  keys.press('KeyS','')
  keys.press('KeyW','')
  const go=()=>keys.axis('KeyW','KeyS','')
  assert.equal(go(),0)
  keys.delete('KeyW')
  assert.equal(go(),-1)
  keys.endFrame()
  assert.equal(go(),-1)
  keys.delete('KeyS')
  assert.equal(go(),0)
})

test('clear cancels taps and they do not carry over to another vehicle or action',()=>{
  const keys=new DirectionKeys()
  keys.press('Space','')
  keys.delete('Space')
  assert.equal(keys.axis('Space','ShiftLeft',''),0)
  keys.press('KeyA','')
  keys.delete('KeyA')
  assert.equal(keys.axis('KeyD','KeyA','Car'),0)
  keys.clear()
  assert.equal(keys.axis('KeyD','KeyA',''),0)
  keys.add('KeyA')
  keys.delete('KeyA')
  assert.equal(keys.axis('KeyD','KeyA',''),0)
})
