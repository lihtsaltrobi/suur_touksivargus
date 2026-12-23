import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bedAt,through,shift,under,height,encodeDepth,POND,BED,DEPTH,WIND,shader} from '../public/water-look-rules.js'
import {seaMaterial,pondMaterial} from '../public/sea.js'
import {windUniforms} from '../public/wind-rules.js'
import {street} from '../public/street-mirror.js'

test('B1265: the bed shows at a beach, goes under with the depth, and lies deep at a quay',()=>{
  assert.ok(bedAt(0)<.05);for(let d=0;d<20;d+=.5)assert.ok(bedAt(d+.5)>bedAt(d))
  assert.equal(bedAt(1,0),BED.quay);assert.ok(bedAt(3,.5)>bedAt(3,1))
  const g=d=>through(bedAt(d),.7)[1]
  assert.ok(g(1)>.8&&g(10)<.6&&g(20)<.25,[g(1),g(10),g(20)].join())
  assert.ok(POND.murk>1.5)
  // The yellowish green is the last to go; the red and the blue first.
  const [r,y,b]=through(1.5);assert.ok(y>r&&y>b)
})
test('B1265: from higher up the bed is clearer, and what stands in the water shifts at its line',()=>{
  assert.ok(through(1,.95)[1]>through(1,.2)[1])
  assert.equal(shift(0,.3),0,'nothing shifts at the waterline itself')
  assert.ok(shift(1,.3)>shift(.5,.3)&&shift(1,.3)>shift(1,.8)&&shift(1,.8)>0,'more the deeper and the flatter one looks')
  assert.ok(Math.abs(under(1).down-1)<1e-9,'straight down nothing bends')
})
test('B1265: calm air leaves a calm water, a storm raises it, and one shader does the sea and the ponds',()=>{
  assert.equal(height(0),WIND.still);assert.ok(height(.6)>.95&&height(2)>height(.6)&&height(2)<2)
  assert.equal(encodeDepth(-1),0);assert.equal(encodeDepth(DEPTH.full*2),255)
  for(const m of [seaMaterial,pondMaterial]){
    assert.equal(m.uniforms.windWay,windUniforms.windWay);assert.equal(m.uniforms.boxAt,street.boxAt);assert.equal(m.uniforms.cityNow,street.cityNow)
    // No texture unit too many (16 are promised): waves, shore, two panoramas, and what the fog adds.
    assert.ok((m.fragmentShader.match(/uniform sampler2D [^;]+;/g)||[]).join().split(/,|;/).filter(s=>/\w/.test(s)).length<=6)
  }
  assert.ok(!shader.includes('`')&&/discard/.test(seaMaterial.fragmentShader))
  // The mirror picture is made of the waves' slope: the post over the water is drawn as ever.
  assert.match(readFileSync(new URL('../public/sea.js',import.meta.url),'utf8'),/streetMirror\(world,normalize\(vec3\(reflected\.x/)
})
