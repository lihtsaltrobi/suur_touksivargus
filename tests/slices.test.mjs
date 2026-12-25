import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {piece,usual,fits,behind,along} from '../public/slices-rules.js'
import {G,onFrame,runSome} from '../public/game.js'

test('B1982: a step begins only where it fits, a frame that has done nothing begins anything',()=>{
  assert.equal(fits(0,40),true)
  assert.equal(fits(5,piece.budget-5),true)
  assert.equal(fits(5,piece.budget),false)
})
test('B1982: a step is taken for what it usually costs, not for one hitch',()=>{
  let u;for(let i=0;i<50;i++)u=usual(u,4)
  assert.ok(Math.abs(u-4)<.1)
  assert.ok(usual(u,300)<9)
  for(let i=0;i<60;i++)u=usual(u,2)
  assert.ok(u<2.2)
})
test('B1982: the moment shown moves on evenly, a little past the last known place at most',()=>{
  assert.equal(along(50,0,100),.5)
  assert.equal(along(-5,0,100),0)
  assert.equal(along(120,0,100),1.2)
  assert.equal(along(900,0,100),1+piece.ahead/100)
  assert.equal(along(5,7,7),1)
  assert.equal(along(NaN,NaN,3),1)
  let lag;for(let i=0;i<60;i++)lag=behind(lag,33)
  assert.equal(lag,33)
  assert.ok(behind(33,100)<45,'one late picture moves it a little')
  assert.equal(behind(33,500),33,'a hitch does not')
  assert.ok(50-behind(50,30)>behind(30,50)-30,'it catches up quicker than it falls back')
})
test('B1982: thinking stops between two hooks and goes on with the next, a key pressed meanwhile stays',()=>{
  const seen=[]
  for(const k of [1,2,3])onFrame(9000+k,()=>seen.push(k))
  G.keys.press('KeyA','')
  let calls=0
  while(!runSome(.016,()=>true)){calls++;if(seen.length===2&&!G.keys.taps.has('KeyD'))G.keys.press('KeyD','')}
  assert.deepEqual(seen,[1,2,3])
  assert.ok(calls>=2)
  assert.deepEqual([...G.keys.taps],['KeyD'])
  assert.equal(runSome(.016,()=>false),true)
  assert.deepEqual([...G.keys.taps],[])
  assert.deepEqual(seen,[1,2,3,1,2,3])
})
test('B1982: a long step is not begun where it would run past the frame, and has the next one to itself',()=>{
  const seen=[];let heavy=true
  onFrame(9010,()=>{seen.push('long');if(heavy)for(const t=performance.now();performance.now()-t<6;);})
  assert.equal(runSome(.016,()=>false),true)
  const asked=[];let late=true
  assert.equal(runSome(.016,need=>{asked.push(need);return late&&need>3}),false)
  assert.deepEqual(seen,['long']);assert.ok(asked.at(-1)>3)
  late=heavy=false;assert.equal(runSome(.016,()=>false),true);assert.deepEqual(seen,['long','long'])
})
test('B1982: the rest of a picture is drawn over the first piece, not over a cleared one',()=>{
  const bloom=readFileSync(new URL('../public/bloom.js',import.meta.url),'utf8')
  assert.match(bloom,/if\(going\)renderer\.autoClear=renderer\.autoClearColor=renderer\.autoClearDepth=renderer\.autoClearStencil=false/)
})
test('B1982: filling uncovered ground asks for no slope, or it is worked out for every pixel (4.7 ms for 1.4)',()=>{
  const between=readFileSync(new URL('../public/between.js',import.meta.url),'utf8')
  const fill=between.slice(between.indexOf('vec3 uncovered('),between.indexOf('void main(){\n  if(still')>0?between.indexOf('void main(){\n  if(still'):between.indexOf('  if(still>.5)'))
  assert.ok(fill.length>500)
  assert.doesNotMatch(fill,/texture2D/)
})
