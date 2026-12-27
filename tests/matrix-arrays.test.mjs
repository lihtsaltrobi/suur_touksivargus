// B1982: matrix-arrays.js. The elements of a matrix stay a list of bare doubles whatever kind of list was read before them.
import test from 'node:test'
import assert from 'node:assert/strict'
import v8 from 'node:v8'
import '../public/matrix-arrays.js'
import {Matrix3,Matrix4,Vector3} from '../public/vendor/three.module.min.js'
v8.setFlagsFromString('--allow-natives-syntax')
const bare=new Function('e','return %HasDoubleElements(e)')

test('lists from a worker do not make the matrices slow',()=>{
  const sent=structuredClone(Array.from({length:32},(_,i)=>i+.5)),v=new Vector3(),m=new Matrix4().makeRotationY(.3).setPosition(1.5,2.5,3.5),n=new Matrix3().setFromMatrix4(m)
  assert(!bare(sent),'a list that was sent is of the general kind')
  let sum=0
  for(let k=0;k<60000;k++){
    v.fromArray(sent,k%20);const q=new Matrix4().fromArray(sent,k%16);sum+=q.elements[3]
    v.setFromMatrixColumn(m,k%4);v.setFromMatrix3Column(n,k%3);const c=m.clone(),d=n.clone();sum+=c.elements[12]+d.elements[0]
    if(k%5000===0)for(const e of [m,n,c,d,q])assert(bare(e.elements),'after '+k)
  }
  assert(Number.isFinite(sum))
})
test('the same numbers as before',()=>{
  const m=new Matrix4().set(...Array.from({length:16},(_,i)=>i+.25)),n=new Matrix3().setFromMatrix4(m),v=new Vector3()
  assert.deepEqual(m.clone().elements,m.elements);assert.notEqual(m.clone().elements,m.elements);assert.deepEqual(n.clone().elements,n.elements)
  for(let i=0;i<4;i++)assert.deepEqual(v.setFromMatrixColumn(m,i).toArray(),m.elements.slice(i*4,i*4+3))
  for(let i=0;i<3;i++)assert.deepEqual(v.setFromMatrix3Column(n,i).toArray(),n.elements.slice(i*3,i*3+3))
})
