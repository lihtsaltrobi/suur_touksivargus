// B1307 + B1308: exposure by how bright the view is, and eyes that take a moment to adapt (exposure-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {luma,settle,adapt,exposure,filter,patches,usual} from '../public/exposure-rules.js'

test('the luma of pixels is as bright as they look', () => {
  assert.ok(settle(.59)===1&&settle(.47)===1&&settle(.35)===1&&settle(.22)>1.2,'as metered in the game')
  assert.ok(Math.abs(luma(new Uint8Array([255,255,255,255]))-1)<1e-9)
  assert.equal(luma(new Uint8Array([0,0,0,255,0,0,0,255])),0)
  assert.ok(luma(new Uint8Array([0,255,0,255]))>luma(new Uint8Array([255,0,0,255])))
  assert.ok(Number.isNaN(luma(new Uint8Array(0))))
})

test('an ordinary view keeps its exposure; the dark is brighter, the glaring a little darker, within bounds', () => {
  for(const l of [usual.from,(usual.from+usual.to)/2,usual.to])assert.equal(settle(l),1,String(l))
  assert.ok(settle(.1)>1.2&&settle(.02)===1.35)
  assert.ok(settle(.8)<1&&settle(1)>=.85)
  assert.equal(settle(NaN),1);assert.equal(settle(0),1)
  assert.equal(filter(exposure(.59)),'');assert.equal(filter(1.2),'brightness(1.200)')
})

test('out of the dark into the bright the view glares, then settles within a second or two', () => {
  let eye=.06;const shown=[]
  for(let i=0;i<180;i++){eye=adapt(eye,.59,1/60);shown.push(exposure(eye))}
  assert.ok(exposure(.06)>1.3,'at once')
  assert.equal(shown[14],shown[0],'still glaring after a quarter second')
  assert.ok(shown[59]<shown[0]-.1,'fading after a second '+shown[59])
  assert.equal(shown[179],1,'after three seconds')
  for(let i=1;i<shown.length;i++)assert.ok(shown[i]<=shown[i-1])
})

test('from the bright into the dark the view stays dark at first and brightens slowly', () => {
  let eye=.59;const shown=[]
  for(let i=0;i<600;i++){eye=adapt(eye,.06,1/60);shown.push(exposure(eye))}
  assert.equal(shown[0],1,'at once')
  assert.ok(shown[59]<1.25,'after a second '+shown[59])
  assert.ok(Math.abs(shown[599]-settle(.06))<.03,'after ten seconds '+shown[599])
  assert.equal(adapt(NaN,.5,.1),.5);assert.equal(adapt(.5,NaN,.1),.5);assert.equal(adapt(.4,1,0),.4)
})

test('the meter reads nine small patches over the middle of the view, all inside it', () => {
  const at=patches(1280,720)
  assert.equal(at.length,9)
  for(const [x,y,w,h] of at)assert.ok(x>=0&&y>=0&&x+w<=1280&&y+h<=720)
  assert.ok(Math.min(...at.map(a=>a[0]))>1280*.15&&Math.max(...at.map(a=>a[0]+a[2]))<1280*.85)
  assert.equal(patches(10,10).length,0)
})

test('the frame is read right after the city is drawn', () => {
  const main=readFileSync(new URL('../public/main.js',import.meta.url),'utf8')
  // B1309: the city goes through bloom.js draw(), which ends on the screen (the composite with the bloom on).
  assert.match(main,/show\(draw,level\(\)>=2\);runDrawn\(\)/)
})
