// B1100 (M015): stride warping, the legs swing as far as the step is long.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reach,hip,usual,widest} from '../public/footfall-rules.js'
import {stride} from '../public/sound.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1100 a slow shuffle swings the legs less, a walk and a run more, up to a cap', () => {
  assert.ok(reach(0)<1&&reach(1)<reach(3)&&reach(3)<=reach(4.7))
  assert.equal(reach(8),widest/usual,'a sprint is capped');assert.ok(widest<.75)
  // Below the cap the spread of the feet matches the step: 2 x hip x sin(swing) = step length.
  for(const v of [1,1.6,2.5])assert.ok(Math.abs(2*hip*Math.sin(reach(v)*usual)-stride(v))<1e-9,String(v))
})

test('B1100 sync.js passes each figure its own smoothed speed; person-art.js scales the legs and arms by it', () => {
  const s=read('sync.js'),a=read('person-art.js')
  assert.ok(s.includes('q.carry,br,reach(o.pace||0))')&&s.includes('o.pace=(o.pace||0)+'))
  assert.ok(a.includes('o.userData.animate=(t,moving,ride,carry,breath,reach=1)=>'))
  assert.ok(a.includes('.52*reach*Math.sin(stride)+.1')&&a.includes('-.52*reach*Math.sin(stride)'))
  assert.ok(a.includes('const sink=walking?'),'the hips go down with a long stride')
})
