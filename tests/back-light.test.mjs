// B1220, B1251: the lit edge and the glow of thin things against the light (back-light-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/vendor/three.module.min.js'
import {BACK,LEAF,backAt,rimAt,thinAt,backLit,backLight,thinAll,patchPars,patchLights,pars,light} from '../public/back-light-rules.js'
import {shine} from '../public/car-shine.js'
import {THIN,LIT} from '../public/car-shine-rules.js'
import {pars as shadowPars} from '../public/shadow-rules.js'

test('the rim lies on the edge towards a light that stands behind, none with the sun at one\'s back',()=>{
  assert.ok(rimAt(.05,.1,-1)>.8,'the edge');assert.ok(rimAt(.9,-.9,-1)<.01,'the middle')
  assert.equal(rimAt(.05,.1,1),0,'the sun behind the viewer');assert.ok(rimAt(.05,.1,-.2)<rimAt(.05,.1,-.8))
  assert.ok(rimAt(.3,.1,-1,BACK.paint)<rimAt(.3,.1,-1),'a car\'s roof keeps it to the very edge')
})
test('a leaf glows when lit from behind, its thin edge more than its middle',()=>{
  assert.ok(thinAt(-.8,-1)>.5);assert.equal(thinAt(.8,1),0,'the sunny side is lit already')
  assert.ok(thinAt(-.8,1)<thinAt(-.8,-1)*.2);assert.ok(thinAt(-.5,-1,.1)>thinAt(-.5,-1,.95)*1.3)
  assert.ok(LEAF[0]>LEAF[2]&&Math.max(...LEAF)<1.3,'warm and not neon')
})
test('the low sun gives the most, noon less, the moon little, the low tiers and the rooms none',()=>{
  const low=backAt({up:.3}),noon=backAt({up:.83}),moon=backAt({up:.5,moon:true})
  assert.ok(low.rim>noon.rim*2&&low.thin>noon.thin);assert.ok(moon.thin<low.thin/2)
  const grey=backAt({up:.3,cloud:.56});assert.ok(grey.rim<low.rim*.05&&grey.thin<low.thin*.05,'nearly gone under a rainy sky')
  assert.ok(backAt({up:.3,cloud:.1}).rim>low.rim*.85);assert.deepEqual(backAt({up:.3,cloud:1}),{rim:0,thin:0})
  for(const o of [{tier:3},{tier:4},{room:true}])assert.deepEqual(backAt({up:.3,...o}),{rim:0,thin:0})
})
test('it takes the sun\'s own light and shadow, and only materials that ask compile it',()=>{
  assert.match(light,/directionalLights\[ 0 \]\.color \* backSun\(/);assert.match(pars,/directionalShadowMap\[ 0 \]/);assert.match(pars,/cloudShade/)
  assert.match(light,/#if defined\( BACK_LIT \)/);assert.match(pars,/#if defined\( BACK_LIT \)/)
  assert.match(shadowPars,/float csmEdge\( vec4 c \)/) // whose map this reads
  assert.equal(patchPars(patchPars('x')),patchPars('x'));assert.equal(patchLights(patchLights('x')),patchLights('x'))
  const plain=new T.MeshStandardMaterial(),before=plain.customProgramCacheKey(),run=m=>{const s={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(s);return s}
  assert.doesNotMatch(run(plain).fragmentShader,/BACK_LIT/)
  thinAll(plain,1);const s=run(plain);assert.match(s.fragmentShader,/^#define BACK_LIT/);assert.match(s.fragmentShader,/backThin = 1\.0/);assert.equal(s.uniforms.backLight,backLight)
  assert.notEqual(plain.customProgramCacheKey(),before)
  const car=run(shine(new T.MeshStandardMaterial()));assert.match(car.fragmentShader,/backRim = 1\./);assert.match(car.fragmentShader,/abs\(vShine-7\.\)/)
  assert.equal(THIN,7);assert.equal(LIT,6);assert.match(car.fragmentShader,/carLit=1\.-step\(\.5,abs\(vShine-6\.\)\)/,'an ear is no lit window')
  assert.throws(()=>backLit({fragmentShader:'',uniforms:{}},{}),/back-light/)
})
test('crowns, awnings, the flag, loose leaves and ears are thin; wood, snow and metal are not',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('grove.js'),/thin:'vLeaf\*\(1\.-smoothstep/);assert.match(read('grove.js'),/vLeaf=treeCrown/)
  assert.match(read('facades.js'),/roomRows\(STRIPS\),6\)/);assert.match(read('flag.js'),/thinAll\(/);assert.match(read('leaves.js'),/thinAll\(/);assert.match(read('animal-model.js'),/userData\.shine=THIN/)
})
