import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {dispose} from '../public/art.js'
import {shotLine} from '../public/shot-line.js'

const freed=line=>{const n={g:0,m:0};line.geometry.addEventListener('dispose',()=>n.g++);line.material.addEventListener('dispose',()=>n.m++);return n}
test('a shot line is red, chest to chest, and gone after 110 ms',async()=>{
  const root=new T.Group(),line=shotLine(root,{x:0,y:0,z:0},{x:3,y:.5,z:4}),n=freed(line)
  assert.equal(line.parent,root)
  assert.equal(line.material.color.getHex(),0xff6a5c)
  assert.equal(line.material.opacity,1)
  assert.deepEqual([...line.geometry.attributes.position.array],[0,1.25,0,3,1.5,4])
  await new Promise(r=>setTimeout(r,60))
  assert.equal(line.parent,root)
  await new Promise(r=>setTimeout(r,80))
  assert.equal(line.parent,null)
  assert.deepEqual(n,{g:1,m:1})
})
test('leaving the room before 110 ms frees the shot line with the root',async()=>{
  const root=new T.Group(),line=shotLine(root,{x:0,y:0,z:0},{x:1,y:0,z:1}),n=freed(line)
  dispose(root)
  assert.deepEqual(n,{g:1,m:1})
  await new Promise(r=>setTimeout(r,140))
  assert.equal(line.parent,null)
})
