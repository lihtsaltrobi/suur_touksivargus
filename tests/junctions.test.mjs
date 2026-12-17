import test from 'node:test'
import assert from 'node:assert/strict'
import {junctions,around} from '../public/junctions.js'

test('a T junction is found where a side street ends on a main road, with a radius past the main road edge',()=>{
  const main={line:[[-50,0],[0,0],[50,0]],width:8},side={line:[[0,0],[0,40]],width:5.5}
  const [j,...rest]=junctions([main,side])
  assert.equal(rest.length,0)
  assert.deepEqual([j.x,j.z],[0,0])
  assert.ok(j.r>4&&j.r<6,j.r)
  assert.deepEqual([...j.ways],[main,side])
  // A street that carries on as the next way inside the patch shares it.
  const a={line:[[-50,0],[-2,0]],width:8},b={line:[[-2,0],[0,0],[50,0]],width:8}
  assert.deepEqual([...junctions([a,b,side])[0].ways],[b,side,a])
})
test('a side street ending mid-segment and a crossing of two roads both count',()=>{
  const main={line:[[-50,0],[50,0]],width:7},side={line:[[10,0],[10,30]],width:5.5}
  assert.deepEqual(junctions([main,side]).map(j=>[j.x,j.z]),[[10,0]])
  const a={line:[[-30,0],[0,0],[30,0]],width:7},b={line:[[0,-30],[0,0],[0,30]],width:7}
  assert.deepEqual(junctions([a,b]).map(j=>[j.x,j.z]),[[0,0]])
})
test('a street carrying on as the next way, a footpath crossing and a far point are no junctions',()=>{
  const a={line:[[-30,0],[0,0]],width:7},b={line:[[0,0],[30,0]],width:7},path={line:[[0,-10],[0,10]],width:2}
  assert.deepEqual(junctions([a,b,path]),[])
  const c={line:[[0,0],[0,30]],width:7}
  assert.equal(junctions([a,b,c]).length,1)
  assert.equal(junctions([a,b,c],(x,z)=>x>100).length,0)
})
test('an acute fork reaches further along than a square crossing, within a cap',()=>{
  const square=junctions([{line:[[-30,0],[0,0],[30,0]],width:7},{line:[[0,0],[0,30]],width:7}])[0].r
  const fork=junctions([{line:[[-30,0],[0,0],[30,0]],width:7},{line:[[0,0],[30,8]],width:7}])[0].r
  assert.ok(fork>square&&fork<=9,square+" "+fork)
})
test('around keeps the two nearest junction patches in reach, on the given way only',()=>{
  const a={},b={},list=[{x:0,z:0,r:4,ways:new Set([a])},{x:12,z:0,r:4,ways:new Set([a,b])},{x:40,z:0,r:4,ways:new Set([a])}]
  assert.deepEqual(around(list,a,5,0,5),[[0,0,4],[12,0,4]])
  assert.deepEqual(around(list,b,5,0,5),[[12,0,4]])
  assert.deepEqual(around(list,null,25,0,5),[])
})
