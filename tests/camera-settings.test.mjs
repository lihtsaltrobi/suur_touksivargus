// B1132 (M050), B1133 (M051): the view settings: look speed, swapped up and down, camera shake.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {range,percent,scaled} from '../public/camera-settings-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1132 B1133 a saved value is kept within its range, anything else is the usual', () => {
  assert.equal(percent('lookSpeed',null),100);assert.equal(percent('lookSpeed','abc'),100);assert.equal(percent('lookSpeed',''),100)
  assert.equal(percent('lookSpeed','150'),150);assert.equal(percent('lookSpeed',5),range.lookSpeed[0]);assert.equal(percent('lookSpeed',999),range.lookSpeed[1])
  assert.equal(percent('shake','0'),0,'shake can be turned off');assert.equal(percent('shake',null),100);assert.equal(percent('shake',140),100)
})

test('B1132 the look step scales with the speed and swaps up and down when asked', () => {
  assert.deepEqual(scaled(10,4,100,false),[10,4])
  assert.deepEqual(scaled(10,4,200,false),[20,8])
  assert.deepEqual(scaled(10,4,50,true),[5,-2])
})

test('B1132 B1133 every look goes through the settings and every shake is scaled by them', () => {
  const input=read('input.js'),view=read('view.js'),ride=read('ride-camera.js')
  const look=input.slice(input.indexOf('export function look('))
  assert.ok(look.split('\n')[1].includes('[dx,dy]=scaled(dx,dy,lookSpeed(),invertY())'),'first thing in look()')
  assert.ok(view.includes('const jolt=G.shake*shakeAmount()')&&!/\(Math\.random\(\)-\.5\)\*G\.shake/.test(view))
  assert.ok(ride.includes('*shakeAmount(),s.t)'))
})
