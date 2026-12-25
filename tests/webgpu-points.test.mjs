// B1674: T.Points under WebGPU, which has no gl_PointSize: squares of the size WebGL draws (webgpu-points.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {squares} from '../public/webgpu-points.js'
import {wholeText,wgslOf,definesOf} from '../public/webgpu-patch.js'

const cloud=(o={},n=5)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3))
  return new T.Points(g,new T.PointsMaterial({size:.04,vertexColors:true,transparent:true,...o}))
}
test('a cloud of points is one draw of squares, read from its own arrays and sent when they change',()=>{
  const square=squares(()=>500,()=>1),p=cloud(),m=square(p),{at,tint}=m.geometry.attributes
  assert.equal(square(p),m,'made once');assert.equal(m.geometry.instanceCount,5);assert.equal(at.array,p.geometry.attributes.position.array);assert.equal(at.isInstancedBufferAttribute,true)
  assert.equal(m.matrixWorld,p.matrixWorld)
  const v=at.version;p.geometry.attributes.position.needsUpdate=true;assert.equal(at.version,v+1);assert.equal(tint.version,0)
  p.geometry.setDrawRange(0,2);assert.equal(square(p).geometry.instanceCount,2)
  let gone=0;m.geometry.addEventListener('dispose',()=>gone++);p.geometry.dispose();assert.equal(gone,1);assert.notEqual(square(p),m)
})
test('its size is WebGL\'s, never under a pixel, and follows the material',()=>{
  const square=squares(()=>500,()=>2),near=cloud(),s=square(near).material.uniforms.spread.value
  assert.deepEqual([s.x,s.y],[.02,1/500]);near.material.size=.1;assert.equal(square(near).material.uniforms.spread.value.x,.05)
  const flat=square(cloud({sizeAttenuation:false,size:3})).material.uniforms.spread.value;assert.deepEqual([flat.x,flat.y],[0,6/500])
  near.material.opacity=.3;assert.equal(square(near).material.uniforms.opacity.value,.3)
})
test('all the clouds of a kind have one text, and it is WGSL with and without a picture, colours and fog',()=>{
  const square=squares(()=>500,()=>1),map=new T.Texture(),texts=new Set()
  for(const o of [{},{map},{vertexColors:false},{map,fog:false},{map}]){
    const m=square(cloud(o)),d=definesOf(m.material,m,{fog:{}}),w=wgslOf(wholeText(m.material),d,[],'linear')
    assert.equal(!!w.fragment.uniforms.picture,'map' in o);assert.equal('tint' in w.vertex.attributes,o.vertexColors!==false);assert.equal(/fogFactor/.test(w.fragment.parts[0]),o.fog!==false)
    // Values of each cloud's own under one program (webgpu-patch.js wholeOf).
    assert.notEqual(Object.getPrototypeOf(m.material.uniforms),Object.prototype)
    texts.add(w.fragment.code+w.fragment.parts)
  }
  assert.equal(texts.size,4)
})
