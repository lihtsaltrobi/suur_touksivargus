// B1320: where a sound is heard from (spatial-rules.js) and which sounds carry a place (sound.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {placed,where} from '../public/spatial-rules.js'
import {shot,clang,shatter,bark,boom,pop,horn,listen,status} from '../public/sound.js'

const near=(a,b)=>Math.abs(a-b)<1e-9

test('ahead, right and up are taken from the way the camera looks', () => {
  // Looking along -z: +x is to the right.
  const ears={x:0,y:2,z:0,fx:0,fy:0,fz:-1}
  let w=where({x:0,z:-10},ears);assert.ok(near(w.ahead,10)&&near(w.right,0)&&near(w.up,0),'no height: level with the ears')
  w=where({x:5,z:0},ears);assert.ok(near(w.right,5)&&near(w.ahead,0))
  w=where({x:0,y:2,z:8},ears);assert.ok(near(w.ahead,-8),'behind')
  w=where({x:0,y:12,z:-1},ears);assert.ok(near(w.up,10))
  // Looking along +x: -z is to the left, +z to the right; a camera tilted down still has the same right.
  const east={x:0,y:0,z:0,fx:.8,fy:-.6,fz:0}
  assert.ok(near(where({x:0,z:3},east).right,3)&&near(where({x:4,z:0},east).ahead,4))
  assert.ok(near(where({x:3,y:2,z:4},ears).metres,5))
})

test('a place needs x and z', () => {
  assert.ok(placed({x:1,z:2})&&placed({x:1,y:3,z:2}))
  for(const p of [null,undefined,{},{x:1},{x:NaN,z:2},{z:2}])assert.ok(!placed(p))
})

test('the sound functions take a place and stay silent without a browser', () => {
  listen(0,1.6,0,0,0,-1)
  const at={x:3,z:-4},before=status()
  shot(5,1,at);clang(2,at);shatter(2,at);bark(false,3,at);boom(30,at);pop(5,at);horn(5,at)
  const after=status()
  assert.equal(after.shots,before.shots+1);assert.equal(after.barks,before.barks+1)
  assert.equal(after.placed,before.placed,'no context: no panner made')
})
