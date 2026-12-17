import test from 'node:test'
import assert from 'node:assert/strict'
import {network,edgeBetween,walk,carPath,walkerPath,sampler} from '../public/traffic.js'

// A main street with a side street leaving its middle and a footpath beyond its end.
const mainStreet={line:[[0,0],[60,0],[120,0]],width:7}
const sideStreet={line:[[60,0],[60,50]],width:7}
const footpath={line:[[120,0],[150,20]],width:2}
const ways=[mainStreet,sideStreet,footpath]
const lane=1.52,speed=7,step=1/60
const carFits=edge=>edge.width>=5

function turnOf(a,b){
  const d=Math.abs(a-b)%(2*Math.PI)
  return Math.min(d,2*Math.PI-d)
}
function assertSmooth(path){
  let previous=path.at(0)
  for(let t=step;t<=path.seconds+step;t+=step){
    const current=path.at(t)
    const moved=Math.hypot(current.x-previous.x,current.z-previous.z)
    assert.ok(moved<speed*step*1.05,'jumped '+moved+' at '+t)
    assert.ok(turnOf(current.heading,previous.heading)<.35,'spun at '+t)
    previous=current
  }
}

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

test('a car drives its closed route smoothly, including both turns',()=>{
  const nodes=network(ways)
  const legs=walk(nodes,edgeBetween(nodes,[0,0],[60,0]),[0,0],1,carFits,500)
  const path=sampler(carPath(legs,lane),speed)
  assertSmooth(path)
  const start=path.at(0),end=path.at(path.seconds)
  assert.ok(Math.hypot(start.x-end.x,start.z-end.z)<1e-6)
})

// A model facing -z has +x on its right, so facing +x the right-hand side is +z.
test('a car keeps to the right-hand lane out and back',()=>{
  const legs=[{from:[0,0],to:[60,0],width:7,len:60}]
  const path=sampler(carPath(legs,lane),speed)
  const out=path.at(30/speed),home=path.at(path.seconds-30/speed)
  assert.ok(Math.abs(out.z-lane)<1e-6,'out lane z '+out.z)
  assert.ok(Math.abs(home.z+lane)<1e-6,'home lane z '+home.z)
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

// B1043: no U-turns in the middle of a street.
import {drive,ring,turnPoint} from '../public/traffic.js'
function uTurnsOf(path){
  // Spots where the heading has turned around within a few metres of driving.
  const out=[];let prev=path.at(0)
  for(let t=.5;t<=path.seconds;t+=.5){
    const cur=path.at(t)
    if(turnOf(cur.heading,prev.heading)>2.6)out.push([cur.x,cur.z])
    prev=cur
  }
  return out
}
test('a car on a block drives round it instead of turning back (B1043)',()=>{
  // A 100 m block with a long street going on from one corner.
  const block=[{line:[[0,0],[50,0],[100,0],[100,100],[0,100],[0,0]],width:7},{line:[[100,0],[400,0]],width:7}]
  const nodes=network(block),first=edgeBetween(nodes,[0,0],[50,0])
  for(let seed=0;seed<6;seed++){
    const legs=walk(nodes,first,[0,0],seed,carFits,320),loop=ring(nodes,legs,carFits)
    assert.ok(loop,'loop for seed '+seed)
    assert.equal(key(loop.at(-1).to),'0,0')
    const path=drive(nodes,first,[0,0],seed,carFits,320,speed)
    assert.deepEqual(uTurnsOf(path),[],'seed '+seed)
    assertSmooth(path)
  }
})
test('with no loop a car turns back at a junction or a dead end, not between pieces of a street (B1043)',()=>{
  // A street drawn in many short pieces with a side street halfway and a dead end.
  const line=Array.from({length:21},(_,i)=>[i*30,0])
  const nodes=network([{line,width:7},{line:[[300,0],[300,80]],width:7}])
  const legs=walk(nodes,edgeBetween(nodes,[0,0],[30,0]),[0,0],0,carFits,200)
  const end=turnPoint(nodes,legs,carFits).at(-1).to
  assert.ok((nodes.get(key(end))||[]).length!==2,'turned at '+end)
  const path=drive(nodes,edgeBetween(nodes,[0,0],[30,0]),[0,0],1,carFits,200,speed)
  for(const [x] of uTurnsOf(path))assert.ok(x<5||Math.abs(x-300)<8||x>595,'U-turn at '+x)
})
const key=([x,z])=>x+','+z
