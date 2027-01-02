// B2431: "Xboxil tundub on palju graafika effekte puudu mis telefonis olemas": the page's own filters never reached a picture that does not go through
// the page. Our renderer does the same arithmetic in its last pass.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {slowed,saturate,contrast,soft,corner,patch,turned} from '../public/finish-rules.js'
import {look} from '../public/slowmo-rules.js'
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),near=(a,b)=>Math.abs(a-b)<1e-6
test('the numbers of the slow moment are read from its look',()=>{
  assert.deepEqual(slowed(look(1)),[1,1]);const [s,k]=slowed(look(.25));assert.ok(s<.7&&k>1.05)
})
test('a grade of nothing changes nothing, and the corners alone are dark',()=>{
  assert.ok(saturate([.2,.5,.8],1).every((c,i)=>near(c,[.2,.5,.8][i])));assert.ok(contrast([.2,.5,.8],1).every((c,i)=>near(c,[.2,.5,.8][i])))
  for(const b of [0,.1,.4,.9,1])assert.ok(near(soft(b,.5),b))
  assert.equal(corner(.5,.5,.3),0);assert.ok(corner(0,0,.3)>.15&&corner(0,0,.3)<=.3)
})
test('the page lays nothing over the picture where the last pass does it',()=>{
  assert.match(read('grading.js'),/if\(finishing\(\)\)/);assert.match(read('vignette.js'),/if\(finishing\(\)\)/)
  assert.match(read('finish.js'),/if\(!isWebGPU\(renderer\)\)return\r?\n  begin\(\)/)
})
test('the flare\'s round patches fade as the page\'s gradient does, and a lorry\'s mirror is turned in the pass',()=>{
  const r=Math.SQRT1_2;assert.ok(near(patch(0),1)&&near(patch(.35*r),.35)&&near(patch(.7*r),0)&&patch(1)===0)
  assert.match(read('flare.js'),/,1\) 0%[^`]*\.35\) 35%[^`]*,0\) 70%/);assert.equal(turned.on,false)
  assert.match(read('haul-view.js'),/if\(finishing\(\)\)\{turned\.on=on/)
})
test('the style sheet and the pass have the same corners',()=>{
  assert.match(read('style.css'),/#vignette\{[^}]*ellipse 80% 78% at 50% 50%,transparent 55%/);assert.match(read('finish.js'),/vec2\(\.8,\.78\)/)
})
