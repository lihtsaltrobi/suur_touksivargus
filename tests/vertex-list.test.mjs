import test from 'node:test'
import assert from 'node:assert/strict'
import {vertexList} from '../public/vertex-list.js'

test('B1745: a vertex list grows past its room and gives each attribute back on its own',()=>{
  const l=vertexList([3,1,2],2),row=new Float64Array(6)
  for(let i=0;i<9;i++){for(let k=0;k<6;k++)row[k]=i*10+k;l.put(row)}
  l.add(90,91,92,93,94,95)
  assert.equal(l.count,10)
  assert.deepEqual([...l.take(0)].slice(-6),[80,81,82,90,91,92])
  assert.deepEqual([...l.take(1)],[...Array(10)].map((_,i)=>i*10+3))
  assert.deepEqual([...l.take(2)].slice(0,4),[4,5,14,15])
  assert.ok(l.take(0) instanceof Float32Array&&l.take(0).length===30)
})
test('B1837 a list that is dropped keeps nothing and can start again',()=>{
  const l=vertexList([1,2],2);for(let i=0;i<9;i++)l.add(i,i,i)
  l.drop();assert.equal(l.count,0);assert.equal(l.take(1).length,0)
  l.add(1,2,3);assert.deepEqual([...l.take(1)],[2,3])
})
