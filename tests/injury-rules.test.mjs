// B1108 (M026): a badly hurt figure limps.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hurt,slower,limp} from '../public/injury-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1108 from 40 health down, more and more; unknown health is no harm', () => {
  assert.equal(hurt(100),0);assert.equal(hurt(40),0);assert.equal(hurt(10),1);assert.equal(hurt(0),1)
  assert.ok(Math.abs(hurt(25)-.5)<1e-9);assert.equal(hurt(undefined),0);assert.equal(hurt(NaN),0)
  assert.equal(slower(0),1);assert.equal(slower(1),.75)
})

test('B1108 walking, the right leg swings short and the hips dip over it only while it carries the weight', () => {
  assert.deepEqual(limp(0,0,true),{swing:1,dip:0,roll:0,knee:0})
  const on=limp(1,0,true),off=limp(1,Math.PI,true)
  assert.ok(on.swing<.6&&on.dip>.04&&on.roll<0,'over the bad leg');assert.equal(off.dip,0);assert.equal(off.roll,0)
  const still=limp(1,0,false);assert.ok(still.knee>.15&&still.roll>0,'standing, the weight is off it')
})

test('B1108 sync.js limps every figure by its health; movement.js slows a hurt player on foot', () => {
  const s=read('sync.js'),m=read('movement.js')
  assert.ok(s.includes('const harm=hurt(q===p?w.stats?.health:q.health)')&&s.includes('j.legs[1].rotation.x=.1+(j.legs[1].rotation.x-.1)*l.swing'))
  assert.ok(m.includes('*(G.pace??1)*slower(hurt(w.stats?.health))'))
})
