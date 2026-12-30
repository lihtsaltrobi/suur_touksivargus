import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.core.min.js'
import {blendOf,castSide,cullOf,depthOf,farFirst,fixedOf,lay,lightsOf,partOf,solidFirst,stateKey,topologyOf} from '../public/own/rules.js'

test('a solid material takes the place of what is there; a see-through one goes over it',()=>{
  assert.equal(blendOf(new T.MeshBasicMaterial()),null)
  assert.deepEqual(blendOf(new T.MeshBasicMaterial({transparent:true})).color,{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'})
  assert.deepEqual(blendOf(new T.MeshBasicMaterial({transparent:true,premultipliedAlpha:true})).color,{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'})
  assert.deepEqual(blendOf(new T.MeshBasicMaterial({blending:T.AdditiveBlending})).color,{srcFactor:'src-alpha',dstFactor:'one',operation:'add'})
  assert.deepEqual(blendOf(new T.MeshBasicMaterial({blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor})).color,{srcFactor:'dst',dstFactor:'zero',operation:'add'})
  assert.throws(()=>blendOf(new T.MeshBasicMaterial({blending:T.MultiplyBlending})),/no blending/)
})
test('what is culled, in the picture and in a shadow map',()=>{
  assert.deepEqual([T.FrontSide,T.BackSide,T.DoubleSide].map(cullOf),['back','front','none'])
  assert.deepEqual([T.FrontSide,T.BackSide,T.DoubleSide].map(side=>castSide(new T.MeshBasicMaterial({side}))),[T.BackSide,T.FrontSide,T.DoubleSide])
  assert.equal(castSide(new T.MeshBasicMaterial({shadowSide:T.DoubleSide})),T.DoubleSide)
})
test('depth: off means always, an offset only with a mesh',()=>{
  assert.equal(depthOf(new T.MeshBasicMaterial(),undefined),undefined)
  assert.equal(depthOf(new T.MeshBasicMaterial({depthTest:false}),'depth24plus').depthCompare,'always')
  const m=new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),to={formats:['rgba16float'],depth:'depth24plus',samples:4,key:'a'}
  assert.equal(fixedOf(m,m.side,false,new T.Mesh(),to).depthStencil.depthBias,-4)
  assert.equal(fixedOf(m,m.side,false,new T.LineSegments(),to).depthStencil.depthBias,undefined)
  assert.equal(fixedOf(m,m.side,true,new T.Mesh(),to).primitive.frontFace,'cw')
})
test('the key tells apart what needs another pipeline, and only that',()=>{
  const to={formats:['rgba16float'],depth:'depth24plus',samples:4,key:'a'},o=new T.Mesh(),a=new T.MeshBasicMaterial({color:1}),b=new T.MeshBasicMaterial({color:2})
  assert.equal(stateKey(a,a.side,false,o,to),stateKey(b,b.side,false,o,to))
  b.transparent=true;assert.notEqual(stateKey(a,a.side,false,o,to),stateKey(b,b.side,false,o,to))
  assert.notEqual(stateKey(a,a.side,false,o,to),stateKey(a,a.side,true,o,to))
  assert.notEqual(stateKey(a,a.side,false,o,to),stateKey(a,a.side,false,o,{...to,key:'b'}))
})
test('the part of a mesh that is drawn',()=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(30),3))
  const o=new T.Mesh(g);assert.deepEqual(partOf(o,g),{count:10,first:0,instances:1})
  g.setDrawRange(3,100);assert.deepEqual(partOf(o,g),{count:7,first:3,instances:1})
  assert.deepEqual(partOf(o,g,{start:0,count:6}),{count:3,first:3,instances:1})
  g.setDrawRange(0,0);assert.equal(partOf(o,g),null)
  g.setDrawRange(0,Infinity);const crowd=new T.InstancedMesh(g,new T.MeshBasicMaterial(),5);crowd.count=0;assert.equal(partOf(crowd,g),null)
  crowd.count=2;assert.equal(partOf(crowd,g).instances,2)
  const q=new T.InstancedBufferGeometry();q.setAttribute('position',g.attributes.position);q.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(12),3));assert.equal(partOf(new T.Mesh(q),q).instances,4)
})
test('near ones first when solid, far ones first when seen through, the own order before both',()=>{
  const l=[{id:1,z:3,renderOrder:0,groupOrder:0},{id:2,z:1,renderOrder:0,groupOrder:0},{id:3,z:2,renderOrder:-1,groupOrder:0}]
  assert.deepEqual([...l].sort(solidFirst).map(i=>i.id),[3,2,1]);assert.deepEqual([...l].sort(farFirst).map(i=>i.id),[3,1,2])
})
test('lights by kind; an unknown one is named',()=>{
  const sun=new T.DirectionalLight();sun.castShadow=true
  const l=lightsOf([new T.HemisphereLight(),sun,new T.DirectionalLight(),new T.PointLight()]);assert.equal(l.key,'1,2,1,1,0,0,0')
  assert.throws(()=>lightsOf([new T.RectAreaLight()]),/RectAreaLight/)
})
test('values go into a block as WGSL reads them',()=>{
  const v=new Float32Array(48).fill(9)
  lay(v,0,'vec3',new T.Vector3(1,2,3));assert.deepEqual([...v.slice(0,4)],[1,2,3,9])
  lay(v,4,'color',new T.Color(1,0,0));assert.deepEqual([...v.slice(4,8)],[1,0,0,9])
  lay(v,8,'mat3',new T.Matrix3());assert.deepEqual([...v.slice(8,20)],[1,0,0,0,0,1,0,0,0,0,1,0])
  lay(v,20,'vec2[2]',[new T.Vector2(1,2),new T.Vector2(3,4)]);assert.deepEqual([...v.slice(20,26)],[1,2,9,9,3,4])
  lay(v,28,'vec3[2]',new Float32Array([1,2,3,4,5,6]));assert.deepEqual([...v.slice(28,35)],[1,2,3,9,4,5,6])
  lay(v,0,'vec3',null);assert.deepEqual([...v.slice(0,3)],[0,0,0])
  assert.equal(topologyOf(new T.Line()),'line-strip')
})
