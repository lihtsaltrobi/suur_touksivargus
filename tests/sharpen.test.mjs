// B1317: sharpening of the view (sharpen-rules.js, sharpen.js, the #sharpen filter, grading.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {base,most,stretch,amount,kernel,supported} from '../public/sharpen-rules.js'

test('a touch at full sharpness, more the more the picture is stretched, never past the most', () => {
  assert.equal(amount(1,1),base);assert.equal(amount(1.5,1.5),base);assert.equal(amount(1,1.2),base,'drawn finer than the screen')
  assert.equal(stretch(2,1.6),1.25);assert.equal(stretch(0,1),1)
  let was=0;for(let r=1.6;r>=.3;r-=.02){const a=amount(2,r);assert.ok(a>=was&&a<=most);was=a}
  assert.equal(amount(2,.5),most);assert.ok(amount(1,.62)>amount(1,.84)&&amount(1,.84)>amount(1,1))
  for(let r=.3;r<=2;r+=.01)assert.equal(Math.round(amount(1,r)*20),amount(1,r)*20,'steps of .05')
})

test('the kernel keeps the brightness; Chromium only', () => {
  for(const a of [0,.1,.35]){const k=kernel(a).split(' ').map(Number);assert.equal(k.length,9);assert.ok(Math.abs(k.reduce((s,x)=>s+x,0)-1)<1e-9);assert.equal(k[4],+(1+4*a).toFixed(3))}
  assert.ok(supported({brands:[{brand:'Chromium',version:'140'},{brand:'Google Chrome',version:'140'}]}))
  assert.ok(!supported(undefined)&&!supported({brands:[{brand:'Firefox'}]}))
})

test('the filter is in the page and comes first on the canvas only', () => {
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8')
  assert.match(html,/<filter id="sharpen" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" kernelMatrix="0 0 0 0 1 0 0 0 0" preserveAlpha="true"\/><\/filter>/)
  const grading=readFileSync(new URL('../public/grading.js',import.meta.url),'utf8')
  assert.match(grading,/\[sharpening\.filter,bright\(exposed\.shown\),filter\(v\.now\)\]/)
})
