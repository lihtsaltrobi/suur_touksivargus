// B1095 (M010): a figure on foot leans into its turns.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lean,ease,wrap,most} from '../public/body-lean-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1095 into the turn: left turns lean left, right ones right; more running than walking; capped', () => {
  assert.ok(lean(1,6.5)>0&&lean(-1,6.5)<0)
  const walk=lean(1,3.5),run=lean(1,6.5)
  assert.ok(walk>.03&&walk<run,'walk '+walk.toFixed(3)+' run '+run.toFixed(3))
  assert.equal(lean(9,6.5),most);assert.ok(most<=.16,'under 9 degrees')
  assert.equal(lean(1,.2),0,'standing');assert.equal(lean(1,40),0,'a jump across the map is no turn')
})

test('B1095 the lean eases in and out, and a heading across the wrap is a small turn', () => {
  let s=0;for(let i=0;i<6;i++)s=ease(s,.15,1/60);assert.ok(s>.03&&s<.15)
  for(let i=0;i<120;i++)s=ease(s,0,1/60);assert.ok(s<.001)
  assert.ok(Math.abs(wrap(3.1-(-3.1))-(6.2-2*Math.PI))<1e-9)
})

test('B1095 after the figures are placed, not in a vehicle, a seat, the water, a climb or a fall', () => {
  const mod=read('body-lean.js')
  assert.ok(mod.includes('onFrame(472,')&&read('sync.js').includes('onFrame(470,dt=>syncActors(dt))'))
  for(const k of ['q.ride','q.seat','q.swimming','q.climb','q.fall'])assert.ok(mod.includes(k),k)
  assert.ok(mod.includes('Math.abs(want)-Math.sign(want)*(o.sway?.roll||0)'),'only what the torso sway leaves, not twice')
  assert.match(read('features.js'),/import '\.\/body-lean\.js' \/\/ B1095\r?\n/)
})
