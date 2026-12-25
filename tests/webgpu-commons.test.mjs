// B1674: the block of numbers that all the city's programs share under WebGPU (webgpu-commons.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {table,read,put,hash,ROOM} from '../public/webgpu-commons.js'
import * as T from '../public/vendor/three.module.min.js'

const src=readFileSync(new URL('../public/webgpu-commons.js',import.meta.url),'utf8')
test('a number keeps its place whoever asks first, and no two share one',()=>{
  const names=['fogColor','fogNear','sunDir','wet','season','cloudShade'],a=table(),b=table()
  const one=new Map(names.map(n=>[n,a(n)])),other=new Map([...names].reverse().map(n=>[n,b(n)]))
  for(const n of names)assert.equal(one.get(n),other.get(n),n)
  assert.ok([...one.values()].every(i=>i>=12&&i<ROOM),'the camera has the first twelve')
  const small=table(16,12),got=['a','b','c','d','e'].map(n=>small(n))
  assert.equal(new Set(got.slice(0,4)).size,4);assert.equal(got[4],-1,'full: the number stays with its program')
  assert.notEqual(hash('ab'),hash('ba'))
})
test('a program reads each kind of number from the block',()=>{
  assert.equal(read('B.value',7,'float'),'B.value[7].x');assert.equal(read('B.value',7,'color'),'B.value[7].xyz');assert.equal(read('B.value',7,'vec4'),'B.value[7]')
  assert.equal(read('B',4,'mat4'),'mat4x4<f32>(B[4],B[5],B[6],B[7])')
})
test('only what changed is written',()=>{
  const d=new Float32Array(32)
  assert.equal(put(d,1,'float',.1),true);assert.equal(put(d,1,'float',.1),false,'compared as the card keeps it')
  assert.equal(put(d,2,'color',new T.Color(.5,.25,1)),true);assert.deepEqual([...d.slice(8,12)],[.5,.25,1,0])
  assert.equal(put(d,3,'vec4',new T.Vector4(1,2,3,4)),true);assert.deepEqual([...d.slice(12,16)],[1,2,3,4])
  assert.equal(put(d,0,'vec2',new T.Vector2(3,4)),true);assert.equal(put(d,4,'mat4',new T.Matrix4()),true);assert.equal(put(d,4,'mat4',new T.Matrix4()),false)
  assert.equal(put(d,1,'float',undefined),false)
})
test('wired: a thing seen for the first time is always gone over, and a changed texture tells every program',()=>{
  assert.match(src,/calm\.has\(m\)&&m\.renderObjects\.has\(o\)/)
  assert.match(src,/if\(m\.epoch===epoch\)\{m\.renderId=renderId/)
  assert.match(readFileSync(new URL('../public/webgpu-patch.js',import.meta.url),'utf8'),/isShadowPassMaterial===true\|\|!!b\.material\._patch\?\.pictures/)
})
