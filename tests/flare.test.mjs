// B1314: a moderate lens flare (flare-rules.js, the #flare layer).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pieces,at,inView,strength,seenIn,ease,most} from '../public/flare-rules.js'

const patch=(rgb,n=36)=>new Uint8Array([...Array(n)].flatMap(()=>[...rgb,255]))

test('the pieces lie on the line from the sun through the middle of the view', () => {
  assert.deepEqual(at({x:.4,y:.6},0),{x:.4,y:.6});assert.deepEqual(at({x:.4,y:.6},1),{x:0,y:0})
  const far=at({x:.4,y:.6},2);assert.ok(Math.abs(far.x+.4)<1e-9&&Math.abs(far.y+.6)<1e-9)
  assert.equal(pieces[0].t,0);assert.ok(pieces.every(q=>q.alpha<=.7&&q.size<.5))
})

test('only by day, with the sun in view and seen; stronger near the middle; never more than moderate', () => {
  assert.equal(strength(null,1,1),0);assert.equal(strength({x:0,y:0,z:2},1,1),0,'behind the camera')
  assert.equal(strength({x:1.4,y:0,z:.9},1,1),0,'well off the view')
  assert.equal(strength({x:0,y:0,z:.9},1,.3),0,'dusk');assert.equal(strength({x:0,y:0,z:.9},0,1),0,'hidden')
  assert.equal(strength({x:0,y:0,z:.9},1,1),most);assert.ok(most<=.7)
  assert.ok(strength({x:.9,y:.9,z:.9},1,1)<strength({x:.2,y:.1,z:.9},1,1))
  assert.ok(strength({x:0,y:0,z:.9},.5,1)<strength({x:0,y:0,z:.9},1,1))
  assert.ok(inView({x:1.1,y:0,z:.5})&&!inView({x:0,y:0,z:-1.5}))
})

test('the disc of the sun (B1206) counts as seen; a shaded wall, a tree, a cloud before it, the sky or the dark does not', () => {
  assert.equal(seenIn(patch([255,255,250])),1,'by day');assert.equal(seenIn(patch([255,190,95])),1,'low and orange')
  assert.equal(seenIn(patch([225,205,175])),0,'a beige wall');assert.equal(seenIn(patch([219,224,241])),0,'the shaded side of a cloud')
  assert.equal(seenIn(patch([120,180,250])),0,'the sky');assert.equal(seenIn(patch([60,120,50])),0,'a tree');assert.equal(seenIn(patch([10,20,60])),0,'dark')
  const half=new Uint8Array([...patch([255,250,230],18),...patch([60,120,50],18)]);assert.equal(seenIn(half),.5)
  assert.equal(seenIn(new Uint8Array(0)),0)
})

test('it eases in and out, and the layer is under the HUD and lets clicks through', () => {
  let s=0;for(let i=0;i<6;i++)s=ease(s,1,1/60);assert.ok(s>.2&&s<.6,'a tenth of a second: '+s)
  for(let i=0;i<60;i++)s=ease(s,1,1/60);assert.ok(s>.98);assert.equal(ease(NaN,.4,.1),.4)
  const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8'),rule=css.match(/#flare\{([^}]*)\}/)[1]
  assert.match(rule,/pointer-events:none/);assert.match(rule,/z-index:0/);assert.match(rule,/mix-blend-mode:screen/);assert.match(rule,/display:none/)
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');assert.ok(html.indexOf('id="flare"')>html.indexOf('<canvas id="game">'))
})
