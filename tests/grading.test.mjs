// B1305: a moderate colour grade (grading-rules.js, grading.js, the #grade layer).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grade,filter,ease,warm,cool} from '../public/grading-rules.js'

test('by day the palette\'s colour and a touch more contrast, no tint; at night less colour and a cool tint; warm at dusk', () => {
  const day=grade({day:1}),night=grade({day:0}),dusk=grade({day:.5})
  // B1712: no extra saturation by day (docs/art-direction.md: never above the palette).
  assert.deepEqual(day,{saturate:1,contrast:1.04,tint:null});assert.equal(filter(day),'contrast(1.04)')
  assert.ok(dusk.saturate>=day.saturate,'dusk keeps its colour: '+dusk.saturate)
  assert.ok(night.saturate<.95&&night.saturate>.85);assert.deepEqual(night.tint.rgb,cool);assert.ok(night.tint.alpha<=.18)
  assert.ok(dusk.tint.rgb[0]>dusk.tint.rgb[2],'warmer than blue: '+dusk.tint.rgb);assert.ok(dusk.saturate>night.saturate)
  for(let d=0;d<=1;d+=.05){const g=grade({day:d});assert.ok(!g.tint||g.tint.alpha<=.18);assert.ok(g.saturate>=.85&&g.saturate<=1.1&&g.contrast>=1&&g.contrast<=1.05)}
})

test('weak on health the colour drains; in a room no grade at all', () => {
  assert.equal(grade({day:1,health:100}).saturate,grade({day:1,health:35}).saturate)
  assert.ok(grade({day:1,health:10}).saturate<.9);assert.ok(grade({day:1,health:0}).saturate>=.6)
  assert.deepEqual(grade({day:0,inside:true}),{saturate:1,contrast:1,tint:null});assert.equal(filter(grade({inside:true})),'')
})

test('changes ease over about half a second', () => {
  let g=ease(null,grade({day:1}),1/60);assert.deepEqual(g,grade({day:1}))
  const room=grade({inside:true});for(let i=0;i<15;i++)g=ease(g,room,1/60)
  assert.ok(g.contrast>1.01&&g.contrast<1.035,'a quarter second: '+g.contrast);assert.match(filter(g),/^contrast\(1\.0\d\)$/)
  for(let i=0;i<120;i++)g=ease(g,room,1/60);assert.deepEqual(g,room)
  let n=ease(null,grade({day:1}),1/60);for(let i=0;i<20;i++)n=ease(n,grade({day:0}),1/60)
  assert.ok(n.tint&&n.tint.alpha>0&&n.tint.alpha<grade({day:0}).tint.alpha)
  assert.ok(warm[0]>warm[2]&&cool[2]>cool[0])
})

test('the tint layer lies over the view and under the vignette and the HUD, and lets clicks through', () => {
  const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8'),rule=css.match(/#grade\{([^}]*)\}/)[1]
  assert.match(rule,/pointer-events:none/);assert.match(rule,/z-index:0/);assert.match(rule,/mix-blend-mode:soft-light/)
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8'),at=id=>html.indexOf(`id="${id}"`)
  assert.ok(at('game')<at('grade')&&at('grade')<at('vignette'))
  const js=readFileSync(new URL('../public/exposure.js',import.meta.url),'utf8');assert.doesNotMatch(js,/style\.filter/,'grading.js alone sets the filter')
})
