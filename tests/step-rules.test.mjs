import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rule,stepUp,stepTime,stepAt} from '../public/step-rules.js'

test('B1102: a rise between a walked-on step and a wall is stepped onto by itself', () => {
  assert.equal(stepUp(.2), false, 'walked onto as before')
  assert.equal(stepUp(.32), false)
  assert.equal(stepUp(.4), true, 'a high kerb or a low step')
  assert.equal(stepUp(.52), true)
  assert.equal(stepUp(.7), false, 'a wall to jump or climb')
  assert.equal(stepUp(-.4), false)
})

test('B1102: the step is quick at a sprint and never a crawl at a stop', () => {
  const walk = stepTime(.8, 1.6), run = stepTime(.8, 6), still = stepTime(.8, 0)
  assert.ok(run < walk && walk <= still)
  assert.ok(run >= rule.shortest && still <= rule.longest)
})

test('B1102: along the step the body rises without dipping and lands on the top', () => {
  const from = {x: 0, y: 0, z: 0}, to = {x: 0, y: .45, z: -.8}
  let y = -1, z = 1
  for (let f = 0; f <= 1.0001; f += .05) {
    const q = stepAt(from, to, f)
    assert.ok(q.z <= z + 1e-9, 'never back')
    if (f <= .7) assert.ok(q.y >= y - 1e-9, 'never down on the way up')
    assert.ok(q.y <= to.y + rule.lift + 1e-9, 'never far over the top')
    y = q.y; z = q.z
  }
  assert.deepEqual(stepAt(from, to, 1), {x: 0, y: .45, z: -.8})
  assert.deepEqual(stepAt(from, to, 0), from)
})

test('B1102: movement.js steps up while walking, not with Space nor at a fence', () => {
  const src = readFileSync(new URL('../public/movement.js', import.meta.url), 'utf8')
  assert.match(src, /if\(G\.wall&&!jump&&ahead>0&&G\.grounded!==false&&!G\.wall\.line&&stepUp\(/)
  assert.match(src, /c\.step\?stepAt\(from,to,f\)/)
})

test('B1102: a long frame finishes the step instead of leaving the player at its foot', () => {
  const src = readFileSync(new URL('../public/movement.js', import.meta.url), 'utf8')
  assert.match(src, /if\(!c\.step&&wall\(\)-c\.at>c\.time\+\.5\|\|c\.pose&&!b\)return letGo\(\)/)
})
