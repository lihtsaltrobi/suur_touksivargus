import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {shadowWgsl,wholeDepth} from '../public/webgpu-shadows.js'
import {tiers,nodeGlsl,pars} from '../public/shadow-rules.js'

test('B1674: the shadow text becomes WGSL for every set of cascades, with a texture and a reader for each map',()=>{
  for(const specs of tiers){
    const q=shadowWgsl(specs),n=specs.length
    assert.equal(q.parts.length,1)
    assert.deepEqual(Object.keys(q.uniforms),['csmMatrix','csmSet','csmWay',...specs.map((_,i)=>'csmMap'+i)])
    for(let i=0;i<4;i++)assert.equal(q.code.includes(`fn c_csmShade${i}(`),i<n)
    assert.match(q.code,/fn c_csmShadow\(/)
    assert.doesNotMatch(q.code,/directional/i,'nothing of three.js\'s WebGL names is left')
  }
})
test('B1674: both renderers read one shadow function',()=>{
  const own=nodeGlsl(tiers[0]);
  for(const line of ['csmMiss = 1.0 - smoothstep(','return mix( lit, min( csmNear, mix( 1.0, lit, csmMiss ) ), csmHold );','if ( facing <= 0.0 ) return 1.0;']){assert.ok(pars.includes(line));assert.ok(own.includes(line))}
})
test('B1674: the shadow matrix gives the depth WebGPU writes, 0 at the near end and 1 at the far one',()=>{
  const sun=new T.DirectionalLight(),cam=sun.shadow.camera
  sun.position.set(30,60,10);sun.updateMatrixWorld();sun.target.updateMatrixWorld()
  cam.near=1;cam.far=160;cam.coordinateSystem=T.WebGPUCoordinateSystem;cam.updateProjectionMatrix()
  sun.shadow.updateMatrices(sun);wholeDepth(sun.shadow.matrix.elements)
  const way=sun.position.clone().normalize(),at=d=>sun.position.clone().addScaledVector(way,-d).applyMatrix4(sun.shadow.matrix)
  assert.ok(Math.abs(at(1).z)<1e-6);assert.ok(Math.abs(at(160).z-1)<1e-6)
  assert.ok(Math.abs(at(80).x-.5)<1e-6&&Math.abs(at(80).y-.5)<1e-6)
})
