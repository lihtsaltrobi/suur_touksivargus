import test from 'node:test'
import assert from 'node:assert/strict'
import {network,edgeBetween,walk,walkerPath,sampler} from '../public/traffic.js'

// A main street with a side street leaving its middle and a footpath beyond its end.
const mainStreet={line:[[0,0],[60,0],[120,0]],width:7}
const sideStreet={line:[[60,0],[60,50]],width:7}
const footpath={line:[[120,0],[150,20]],width:2}
const ways=[mainStreet,sideStreet,footpath]
const carFits=edge=>edge.width>=5

test('streets that share a vertex are joined in the network',()=>{
  const nodes=network(ways)
  assert.equal(nodes.get('60,0').length,3)
  assert.equal(nodes.get('0,0').length,1)
  assert.equal(edgeBetween(nodes,[60,0],[60,50]).width,7)
  assert.equal(edgeBetween(nodes,[0,0],[60,50]),undefined)
})

test('a route turns at a junction instead of coming straight back',()=>{
  const nodes=network(ways)
  const first=edgeBetween(nodes,[0,0],[60,0])
  for(let seed=0;seed<4;seed++){
    const legs=walk(nodes,first,[0,0],seed,carFits,500)
    assert.ok(legs.length>=2,'route of seed '+seed+' stopped at the first junction')
    assert.notDeepEqual(legs[1].to,[0,0])
    for(let i=1;i<legs.length;i++)assert.deepEqual(legs[i].from,legs[i-1].to)
  }
})

test('a car route never uses a footpath and stops at a dead end',()=>{
  const nodes=network(ways)
  const legs=walk(nodes,edgeBetween(nodes,[60,0],[120,0]),[60,0],0,carFits,500)
  assert.deepEqual(legs.map(l=>l.to),[[120,0]])
})

test('a route stops once it is long enough',()=>{
  const nodes=network(ways)
  const legs=walk(nodes,edgeBetween(nodes,[0,0],[60,0]),[0,0],1,carFits,70)
  assert.equal(legs.length,2)
})

test('a walker stays on the same pavement in both directions',()=>{
  const legs=[{from:[0,0],to:[60,0],width:7,len:60}]
  const path=sampler(walkerPath(legs),1.5)
  const out=path.at(30/1.5),home=path.at(path.seconds-30/1.5)
  assert.ok(Math.abs(out.z-home.z)<1e-6)
  assert.ok(Math.abs(Math.abs(out.z)-(3.5+.65))<1e-6)
})
test('a walker goes round a house by the other pavement and turns back at a wall across the street',()=>{
  const leg=(from,to)=>({from,to,width:7,len:Math.hypot(to[0]-from[0],to[1]-from[1])}),legs=[leg([0,0],[40,0]),leg([40,0],[80,0])]
  const box=(x0,x1,z0,z1)=>(x,z)=>x>x0&&x<x1&&z>z0&&z<z1,check=(path,hit)=>{const s=sampler(path,1.5);for(let t=0;t<s.seconds;t+=.2){const q=s.at(t);assert.ok(!hit(q.x,q.z),q.x.toFixed(1)+','+q.z.toFixed(1))}return s}
  const own=walkerPath(legs)[0][1],house=box(50,60,Math.min(own*3,0),Math.max(own*3,0)) // over the pavement the walker uses
  check(walkerPath(legs,0,house),house);assert.ok(walkerPath(legs,0,house).some(([x,z])=>x>=79&&z*own<0))
  const across=box(55,60,-50,50),short=walkerPath(legs,0,across);check(short,across);assert.ok(Math.max(...short.map(q=>q[0]))<55)
  const start=box(-5,10,-50,50),late=walkerPath(legs,0,start);check(late,start);assert.ok(Math.min(...late.map(q=>q[0]))>10&&Math.max(...late.map(q=>q[0]))>79)
  assert.equal(walkerPath(legs,0,()=>true),null)
})
test('B1982: a stretch of pavement that is free is not asked about again and again, and the other side of the street not at all',()=>{
  const legs=[],way={width:9};let p=[0,0]
  for(const q of [[40,0],[40,40],[80,40]]){const len=Math.hypot(q[0]-p[0],q[1]-p[1]);legs.push({from:p,to:q,len,dx:(q[0]-p[0])/len,dz:(q[1]-p[1])/len,width:9,way,along:true});p=q}
  const seen=new Map(),path=walkerPath(legs,0,(x,z)=>{const k=x.toFixed(3)+','+z.toFixed(3);seen.set(k,(seen.get(k)||0)+1);return false})
  const half=path.slice(0,(path.length+1)/2);let far=0,length=0
  for(let k=1;k<half.length;k++)length+=Math.hypot(half[k][0]-half[k-1][0],half[k][1]-half[k-1][1])
  for(const key of seen.keys()){const [x,z]=key.split(',').map(Number);if(!half.some((q,k)=>k&&Math.hypot(...near(half[k-1],q,x,z))<.02))far++}
  const asked=[...seen.values()].reduce((a,b)=>a+b,0)
  assert.ok(length>90);assert.ok(asked<length*2*2,'417 for 120 m, it was 2261: '+asked);assert.ok(far<=asked*.2,'off its own way: '+far)
})
function near(a,b,x,z){const dx=b[0]-a[0],dz=b[1]-a[1],f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return [x-a[0]-dx*f,z-a[1]-dz*f]}
