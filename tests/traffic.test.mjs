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
