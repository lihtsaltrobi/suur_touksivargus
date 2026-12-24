import test from 'node:test'
import assert from 'node:assert/strict'
import {junctions,around} from '../public/junctions.js'
import {fillet,gaps} from '../public/corner-rules.js'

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
test('B1964: a corner between two roads is rounded, a fork and a bend are not, and a short road gets a small arc',()=>{
  const a={dx:1,dz:0,width:6,len:40},b={dx:0,dz:1,width:4,len:40},f=fillet([0,0],a,b),near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
  assert.deepEqual(f.tip.map(v=>+v.toFixed(6)),[2,3])
  // The arc starts on one road's edge, ends on the other's, and stays outside both.
  assert.ok(Math.abs(f.arc[0][1]-3)<1e-6&&Math.abs(f.arc.at(-1)[0]-2)<1e-6)
  assert.ok(f.arc.every(([x,z])=>x>=2-1e-6&&z>=3-1e-6));assert.ok(near(f.arc[2],f.tip)>1&&near(f.arc[2],f.tip)<2)
  // What is laid reaches under both roads: the first and last point and the root lie inside them.
  assert.equal(f.fan.length,f.arc.length-1);assert.ok(f.fan[0][1][1]<2.9&&f.fan.at(-1)[2][0]<1.9&&f.fan[0][0][0]<2&&f.fan[0][0][1]<3)
  const at=deg=>({dx:Math.cos(deg*Math.PI/180),dz:Math.sin(deg*Math.PI/180),width:4,len:40})
  assert.equal(fillet([0,0],a,at(20)),null);assert.equal(fillet([0,0],a,at(170)),null)
  assert.equal(fillet([0,0],a,{...b,len:3.2}),null)
  const small=fillet([0,0],a,{...b,len:5});assert.ok(near(small.arc[0],small.tip)<near(f.arc[0],f.tip)&&Math.abs(small.arc.at(-1)[1]-5)<1e-6)
})
test('B1964: a junction tells its arms, how far each runs straight, and the gaps between neighbours',()=>{
  const main={line:[[-50,0],[-3,0],[0,0],[50,0]],width:8},side={line:[[0,0],[0,2],[0,12],[9,16]],width:4}
  const [j]=junctions([main,side]);assert.equal(j.arms.length,3)
  const arm=j.arms.find(q=>q.way===side);assert.ok(Math.abs(arm.len-12)<.01,arm.len);assert.ok(arm.dz>.99)
  const pairs=gaps(j.arms);assert.equal(pairs.filter(([a,b])=>fillet([j.x,j.z],a,b)).length,2)
})
