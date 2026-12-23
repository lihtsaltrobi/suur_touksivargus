import {test} from 'node:test'
import assert from 'node:assert/strict'
import {RINGS,RING,PERIOD,slope,steepest,slotFor,ageOf,beat,strengthOf,shader,ringUniforms,WAKES} from '../public/ring-rules.js'
import {seaMaterial,pondMaterial} from '../public/sea.js'

test('B1264: a ring runs outwards and its height falls as it goes',()=>{
  const crest=age=>{let at=0,m=0;for(let d=0;d<14;d+=.01){const v=Math.abs(slope(d,age));if(v>m){m=v;at=d}}return at}
  let far=-1,high=9
  for(const age of [.6,1.5,3,5,7]){const at=crest(age),h=steepest(age);assert.ok(at>far&&Math.abs(at-RING.speed*age)<.6,'at '+at);assert.ok(h<high&&h>0);far=at;high=h}
  assert.equal(slope(3,RING.life+.1),0);assert.ok(steepest(RING.life)<.02,'gone before it is dropped')
  assert.ok(steepest(1,.3)<steepest(1,1)*.31)
  assert.ok(Math.abs(slope(.001,2))<.01,'the middle is calm again')
})
test('B1264: the oldest of eight rings gives way, across the wrap of the clock too',()=>{
  const r=new Float32Array(RINGS*4),put=(x,now)=>{const i=slotFor(r,now)*4;r[i]=x;r[i+2]=now;r[i+3]=1;return i/4}
  const start=PERIOD-2
  assert.deepEqual(Array.from({length:RINGS},(_,k)=>put(k,(start+k*.5)%PERIOD)),[0,1,2,3,4,5,6,7])
  assert.equal(put(8,(start+4.2)%PERIOD),0,'the oldest');assert.equal(put(9,(start+4.3)%PERIOD),1)
  assert.ok(Math.abs(ageOf(1,PERIOD-1)-2)<1e-9)
  assert.equal(slotFor(r,(start+4+RING.life+1)%PERIOD),0,'a dead one is free')
})
test('B1264: a swimmer strokes, one who treads water makes few and low rings',()=>{
  assert.ok(beat(1)<beat(0)&&strengthOf(3)>strengthOf(0)&&strengthOf(50)===1)
})
test('B1264: rings are uniforms of the water alone and end at the shore with it',()=>{
  for(const m of [seaMaterial,pondMaterial]){
    assert.equal(m.uniforms.waterRings,ringUniforms.waterRings);assert.equal(ringUniforms.waterRings.value.length,RINGS*4);assert.equal(ringUniforms.waterWakes.value.length,WAKES*4)
    const f=m.fragmentShader;assert.ok(f.indexOf('discard')<f.lastIndexOf('ringSlope(world.xz'),'cut on the shore line before any ring')
    // Slopes added to the waves': they overlap whatever the wind does.
    assert.match(f,/rung=ringSlope[\s\S]*slope\+=rung/)
  }
  assert.ok(!/texture/.test(shader))
})
test('the water\'s and the street\'s shaders name nothing with a word GLSL keeps for itself',async()=>{
  const {shader:look}=await import('../public/water-look-rules.js'),{mirrorGlsl}=await import('../public/street-mirror-rules.js'),mirror=mirrorGlsl({deck:true,sharp:true,foot:true}),{gustGlsl}=await import('../public/wind-rules.js')
  const kept=/\b(?:float|vec[234]|int)\s[^;(]*\b(long|short|half|fixed|input|output|filter|common|active|sample|smooth|flat|patch|partition|double|unsigned|using|cast|sizeof|template|this|external|interface|noinline|inline|public|static|union|enum|class|typedef|goto|resource|extern)\b\s*[=,;]/
  for(const s of [shader,look,mirror,gustGlsl])for(const line of s.split('\n'))assert.doesNotMatch(line.replace(/\/\/.*/,''),kept)
})
