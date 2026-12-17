import test from 'node:test'
import assert from 'node:assert/strict'
import {rounded,smoothWays} from '../public/smooth-rules.js'

const turnAt=(line,k)=>{
  const [a,p,b]=[line[k-1],line[k],line[k+1]]
  const d1=Math.atan2(p[1]-a[1],p[0]-a[0]),d2=Math.atan2(b[1]-p[1],b[0]-p[0])
  return Math.abs(Math.atan2(Math.sin(d2-d1),Math.cos(d2-d1)))*180/Math.PI
}
test('a 45° kink becomes a curve with no step over 10° (B1037)',()=>{
  const line=rounded([[0,0],[50,0],[100,50]],8)
  assert.ok(line.length>4)
  for(let k=1;k<line.length-1;k++)assert.ok(turnAt(line,k)<=10.5,'step '+turnAt(line,k))
  assert.deepEqual(line[0],[0,0]);assert.deepEqual(line.at(-1),[100,50])
})
test('the curve stays close to the original corner',()=>{
  const line=rounded([[0,0],[50,0],[100,50]],8)
  const near=Math.min(...line.map(([x,z])=>Math.hypot(x-50,z)))
  assert.ok(near<3,'within '+near)
})
test('straight lines, hairpins and tiny segments are kept as they are',()=>{
  assert.deepEqual(rounded([[0,0],[10,0],[20,.1]]),[[0,0],[10,0],[20,.1]])
  assert.deepEqual(rounded([[0,0],[10,0],[0,2]]),[[0,0],[10,0],[0,2]])
  assert.deepEqual(rounded([[0,0],[.3,0],[.3,5]]),[[0,0],[.3,0],[.3,5]])
})
test('a node shared with another way (a junction) does not move',()=>{
  const main={line:[[0,0],[50,0],[100,50]],width:8},side={line:[[50,0],[50,-60]],width:6}
  const [m]=smoothWays([main,side])
  assert.ok(m.line.some(([x,z])=>x===50&&z===0))
  assert.equal(m.line.length,3)
})
test('other fields of a way are kept',()=>{
  const [w]=smoothWays([{line:[[0,0],[50,0],[100,50]],width:8,oneway:true,name:'X'}])
  assert.equal(w.oneway,true);assert.equal(w.name,'X');assert.equal(w.width,8)
})
