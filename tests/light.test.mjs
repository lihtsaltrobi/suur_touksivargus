// B1573: the daylight's balance (light-rules.js): tone mapping, a stronger key and weaker fill by day, a golden
// afternoon sun, a hazy-blue day fog and softer shadows.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {tone,exposureAt,roll,rolloff,key,fill,golden,sunColor,noonSun,lowSun,dayFog,shadow} from '../public/light-rules.js'
import {sunPower} from '../public/clock.js'
import {mappings,fallback} from '../public/tone-rules.js'

const rgb=c=>[(c>>16)&255,(c>>8)&255,c&255]

test('the view is tone mapped with a mapping three.js has, brighter only by day and never in the rooms',()=>{
  assert.equal(typeof T[tone.mapping],'number')
  assert.equal(exposureAt(1),tone.exposure);assert.ok(tone.exposure>1&&tone.exposure<1.3)
  assert.equal(exposureAt(0),1);assert.equal(exposureAt(1,true),1)
  for(let d=0;d<1;d+=.05)assert.ok(exposureAt(d+.05)>=exposureAt(d))
  const main=readFileSync(new URL('../public/main.js',import.meta.url),'utf8')
  // B1303, B1304: the roll-off is the default of the tone mapping choice (tone-rules.js, tone.js).
  assert.match(main,/renderer\.toneMapping=toneMapping\(\)/)
  assert.equal(mappings[fallback],tone.mapping)
  // The roll-off takes three.js's place-holder for a custom mapping.
  assert.ok(T.ShaderChunk.tonemapping_pars_fragment.includes('vec3 CustomToneMapping( vec3 color ) { return color; }'))
  assert.match(main,/tonemapping_pars_fragment\.replace\('vec3 CustomToneMapping\( vec3 color \) \{ return color; \}',rolloff\)/)
  assert.match(rolloff,/^vec3 CustomToneMapping\( vec3 color \) \{[\s\S]*toneMappingExposure[\s\S]*\}$/)
})
test('the roll-off keeps every colour below the bright end as it is and brings the brightest towards white',()=>{
  // No toe: the night, the shade and the cartoon colours are untouched.
  for(const c of [[0,0,0],[.02,.01,.005],[.3,.2,.05],[.75,.4,.1]])assert.deepEqual(roll(c),c)
  let last=0
  for(let v=.7;v<12;v+=.05){const [r,g,b]=roll([v,v*.6,v*.2]);assert.ok(r>=last-1e-12&&r<=1&&g<=r&&b<=g);last=r}
  // A burnt-out white in full sun is white again, a little under 1, and a strong colour turns paler, not another hue.
  assert.ok(roll([2,2,2])[0]>.9&&roll([2,2,2])[0]<1)
  const [r,g,b]=roll([3,1,.3]);assert.ok(r>g&&g>b&&r<1)
})
test('by day the sun is a stronger key and the sky a weaker fill; the night\'s own share is moonlight()\'s (B1716)',()=>{
  assert.equal(key(0),1);assert.equal(fill(0),1)
  assert.ok(key(1)>1.2&&fill(1)<.7)
  // The sun is still the stronger light by day, and more so than before.
  const before=sunPower(1)/1.64,after=sunPower(1)*key(1)/(1.64*fill(1))
  assert.ok(after>before*1.8)
})
test('the sun is white about noon and golden in the late afternoon, with no jump over the day',()=>{
  assert.equal(golden(12*60),0);assert.equal(golden(14*60),0)
  assert.ok(golden(17*60)>.3&&golden(17*60)<.7)
  assert.equal(golden(19.5*60),1)
  assert.equal(golden(17*60,0),0) // the moon is not golden
  assert.equal(sunColor(13*60),noonSun);assert.equal(sunColor(20*60),lowSun)
  const [r,g,b]=rgb(sunColor(17*60));assert.ok(r===255&&g>b&&b<rgb(noonSun)[2])
  for(let m=0;m<1440;m++)assert.ok(Math.abs(golden(m+1)-golden(m))<.01,'minute '+m)
})
test('the day fog is the hazy blue of the horizon and the shadows are softer at the same map',()=>{
  const [r,g,b]=rgb(dayFog);assert.ok(b>g&&g>r&&r>180)
  assert.equal(shadow.size,1536);assert.equal(shadow.reach,34);assert.ok(shadow.radius>1.65)
  const view=readFileSync(new URL('../public/view.js',import.meta.url),'utf8')
  assert.match(view,/toneMapped:false/) // the sky dome keeps its own colours
})
