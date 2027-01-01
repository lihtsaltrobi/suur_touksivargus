// B2350: what a strong card that idles gets more of: pixels and finer shadow maps.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fullest,budget} from '../public/quality-rules.js'
import {finer,near,texel,cascadesFor,plan} from '../public/shadow-rules.js'
test('the television\'s page is drawn at 2560×1440, and never above the budget',()=>{
  assert.equal(fullest(1280,720),2);assert.ok(Math.abs(fullest(1920,1080)-4/3)<1e-9)
  for(const [w,h] of [[1280,720],[1920,1080],[3840,2160]])assert.ok(w*h*fullest(w,h)**2<=budget+1)
  assert.ok(fullest(1280,720,budget/2)<1.5) // after the card was lost
  assert.equal(fullest(1280,720,budget,1.5)*1280,1920) // B2420: a television of 1920 gets 1920, or the app shows a part of it only
})
test('finer maps cover the same ground with half the texel and a crisper edge',()=>{
  const all=cascadesFor(0).map(finer);assert.equal(texel(all[0]),texel(near)/2);assert.equal(all[0].reach,near.reach)
  for(const [i,c] of cascadesFor(0).entries())assert.ok(texel(all[i])*all[i].radius<texel(c)*c.radius)
  assert.equal(plan(all,0)[0],all[0]);assert.equal(plan(all,2)[2].size,all[2].size) // a lower tier keeps the maps that were made
})
