// B1255: low mist (mist-rules.js, mist.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../public/kit/shaded.js'
import {strength,seasons,layer,lowest,ring,hidden,worldY,ease,most,mornings,openOf,openness,bedOf} from '../public/mist-rules.js'

test('thickest at dawn in autumn, some at night, none by day, in rain or indoors', () => {
  const at=(minutes,o={})=>strength({minutes,season:'autumn',...o})
  assert.ok(at(330)>.99);assert.ok(at(480)<.1,'gone by 08:00');assert.equal(at(780),0);assert.ok(at(1380)>.5&&at(1380)<.6)
  assert.equal(at(330,{rain:1}),0);assert.equal(at(330,{indoors:true}),0);assert.ok(at(330,{cloud:1})<at(330))
  assert.ok(at(330,{snow:true})<at(330))
  for(const s of Object.keys(seasons))assert.ok(strength({minutes:330,season:s})<=at(330))
  assert.ok(strength({minutes:330,season:'summer'})<strength({minutes:330,season:'spring'}))
})

test('the layer hides a lot down in the hollow, little from a hill, nothing when off', () => {
  const l=layer(1,0)
  assert.equal(l.w,most);assert.equal(layer(0,0).w,0)
  const shore=hidden(l,1.7,0,100),street=hidden(l,9,9,100),hill=hidden(l,45,45,100),down=hidden(l,45,2,300)
  assert.ok(shore>.5,'standing on the shore '+shore);assert.ok(street<shore*.7,'a street 9 m up '+street);assert.ok(hill<.03,'level view on Toompea '+hill)
  assert.ok(down>.2,'from Toompea down to the lower town '+down);assert.ok(hidden(l,5,5,1000)<=most)
  assert.ok(Math.abs(hidden(l,3,3.0004,80)-hidden(l,3,3,80))<1e-4,'level rays match the sloped sum')
})

test('the base is the lowest loaded ground; the ring reaches 280 m', () => {
  assert.equal(lowest([12,NaN,4.5,30]),30,'the fourth lowest');assert.equal(lowest([12,4.5]),12);assert.equal(lowest([NaN,NaN]),null)
  assert.equal(lowest([-8,5,5.5,6,6.2,7,30]),6,'one dip does not sink it')
  assert.equal(ring.length,25);assert.ok(ring.every(([x,z])=>Math.hypot(x,z)<=280.001))
  assert.equal(ease(null,5,1,8),5);assert.equal(ease(5,null,1,8),5);assert.ok(ease(0,10,1,8)>1&&ease(0,10,1,8)<2)
})

test('the vertex shader finds the world height from the view position, as three.js places things', () => {
  const cam=new T.PerspectiveCamera(60,1.6,.1,1000)
  for(const [pos,look] of [[[3,12,-7],[40,2,30]],[[-20,45,10],[-60,0,-200]],[[0,1.7,0],[0,1.6,-1]]]){
    cam.position.set(...pos);cam.lookAt(...look);cam.updateMatrixWorld()
    for(const q of [[5,0,5],[-30,7.5,90],[100,-2,-40]]){
      const mv=new T.Vector3(...q).applyMatrix4(cam.matrixWorldInverse)
      assert.ok(Math.abs(worldY(cam.matrixWorldInverse.elements,cam.position.y,[mv.x,mv.y,mv.z])-q[1])<1e-6)
    }
  }
})

test('the shader carries the same sum and every fog material shares the one uniform', () => {
  const src=readFileSync(new URL('../public/mist.js',import.meta.url),'utf8')
  assert.match(src,/vFogY = cameraPosition\.y \+ dot\( viewMatrix\[ 1 \]\.xyz, mvPosition\.xyz \);/)
  assert.match(src,/heightFog\.w \* \( 1\.0 - exp\( - heightFog\.x \* vFogDepth \* mistMean \) \)/)
  assert.match(src,/scene\.fog\.color\)\.convertLinearToSRGB\(\)\.lerp\(silver/,'mixed after the tone mapping, as fogColor is')
  for(const k of ['fog_pars_vertex','fog_vertex','fog_pars_fragment','fog_fragment'])assert.ok(T.ShaderChunk[k].includes('vFogDepth'),k)
  assert.ok(T.ShaderChunk.fog_fragment.includes('\tgl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );'),'the line mist.js hooks onto')
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/mist\.js' \/\/ B1255/)
})

test('B2432: in the morning it lies low and thick over fields and water, thinly in the town, and not alike every day', () => {
  const at=o=>strength({minutes:350,season:'autumn',...o}),s=at({open:1}),field=layer(s,0,1),town=layer(at({}),0,0)
  assert.ok(hidden(field,1.7,1,40)>hidden(town,1.7,1,40)*1.5,'at eye height');assert.ok(hidden(field,12,12,40)<hidden(town,12,12,40),'over the trees it is clearer')
  const days=Array.from({length:40},(_,d)=>mornings(d));assert.ok(Math.min(...days)<.75&&Math.max(...days)>1.1);assert.equal(mornings(7),mornings(7))
  assert.equal(openOf(5),1);assert.equal(openOf(1),0);assert.equal(openOf(0,true),1);assert.equal(openOf(0),0);assert.ok(openOf(0,false,true)>.7&&openOf(1,false,true)<.5);assert.equal(openness([1,NaN,0]),.5);assert.equal(openness([]),0)
  const beds=[0,0,0,1,4,5,5,6,7,20];assert.equal(bedOf(beds,0),lowest(beds));assert.equal(bedOf(beds,1),5,'on the fields, not in the hollow beside them');assert.equal(bedOf([NaN],1),null)
  assert.equal(at({open:1,rain:1}),0);assert.equal(strength({minutes:780,season:'autumn',open:1}),0)
})
