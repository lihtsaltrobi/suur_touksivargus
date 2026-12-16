import test from 'node:test'
import assert from 'node:assert/strict'
import {fare,graph,nearest,plan,offset,follower,pace,depot,cruise} from '../public/taxi.js'

// A square block with a long way round, a footpath shortcut and a cul-de-sac.
const ways=[
  {line:[[0,0],[100,0],[100,100]],width:7},
  {line:[[0,0],[0,100],[100,100]],width:7},
  {line:[[0,0],[100,100]],width:2},
  {line:[[100,0],[250,0]],width:4},
  {line:[[400,400],[500,400]],width:7}
]

test('fares start at €3 and add €1 per full 100 m',()=>{
  assert.deepEqual([fare(0),fare(99),fare(100),fare(1250),fare(-5)],[3,3,4,15,3])
})

test('the street graph joins shared vertices and skips footpaths',()=>{
  const g=graph(ways)
  assert.equal(g.nodes.get('0,0').links.length,2)
  assert.equal(g.nodes.get('100,0').links.length,3)
  // The same way sent by two tiles adds no second edge, and near-equal vertices snap together.
  const twice=graph([...ways,{line:[[0,0],[100.04,0]],width:7}])
  assert.equal(twice.segments.length,g.segments.length)
})

test('nearest finds the closest street point',()=>{
  const n=nearest(graph(ways),50,-8)
  assert.equal(n.x,50);assert.equal(n.z,0);assert.equal(n.d,8)
})

test('a route follows the streets, not the footpath, and ends near the pin',()=>{
  const r=plan(ways,{x:5,z:-3},{x:104,z:96})
  assert.ok(Math.abs(r.length-(95+96))<1e-9,String(r.length))
  assert.deepEqual(r.points,[[5,0],[100,0],[100,96]])
  // Across the block the shorter side wins: 95+100+4 m, not 5+100+96 m.
  assert.equal(plan(ways,{x:5,z:-3},{x:96,z:110}).length,199)
  const back=plan(ways,{x:-3,z:95},{x:240,z:2})
  assert.deepEqual(back.points,[[0,95],[0,0],[100,0],[240,0]])
  const same=plan(ways,{x:10,z:1},{x:60,z:-1})
  assert.equal(same.length,50)
})

test('disconnected streets or no streets give no route',()=>{
  assert.equal(plan(ways,{x:5,z:0},{x:450,z:401}),null)
  assert.equal(plan([],{x:0,z:0},{x:9,z:9}),null)
})

test('the lane runs on the right and keeps its distance at corners',()=>{
  // Heading +x, the right-hand side is +z, as in traffic.js.
  const lane=offset([[0,0],[100,0],[100,100]],1.5)
  assert.deepEqual(lane[0],[0,1.5])
  assert.ok(Math.abs(lane[1][0]-98.5)<1e-9&&Math.abs(lane[1][1]-1.5)<1e-9,String(lane[1]))
  assert.deepEqual(lane[2],[98.5,100])
  // A turnaround at a dead end does not shoot off sideways.
  const u=offset([[0,0],[50,0],[0,0]],1.5)
  assert.ok(Math.hypot(u[1][0]-50,u[1][1])<=3.01)
})

test('the follower moves smoothly and stops at the end',()=>{
  const path=follower([[0,0],[50,0],[50,50]])
  assert.equal(path.length,100)
  let last=path.at(0)
  for(let d=.25;d<=100;d+=.25){
    const q=path.at(d)
    assert.ok(Math.hypot(q.x-last.x,q.z-last.z)<=.2501)
    assert.ok(Math.abs(Math.hypot(q.dx,q.dz)-1)<1e-9)
    last=q
  }
  assert.deepEqual([path.at(500).x,path.at(500).z],[50,50])
})

test('the taxi pulls away, cruises and brakes to a stop',()=>{
  assert.ok(pace(0,500)<5)
  assert.equal(pace(200,200),cruise)
  assert.ok(pace(200,.1)<2)
})

test('an ordered taxi sets off from a corner some way off',()=>{
  const g=graph(ways),n=depot(g,0,-5)
  assert.ok(n&&Math.hypot(n.x,n.z+5)>50)
  assert.equal(depot(graph([{line:[[0,0],[10,0]],width:7}]),0,0),null)
})
