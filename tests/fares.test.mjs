import test from 'node:test'
import assert from 'node:assert/strict'
import {canBoard,arrived,par,payout,hailer,destination,kerb} from '../public/fares.js'

test('a fare boards only when the taxi has nearly stopped right beside them',()=>{
  assert.equal(canBoard(0,3),true)
  assert.equal(canBoard(-1,3.9),true)
  assert.equal(canBoard(3,2),false)
  assert.equal(canBoard(0,4.5),false)
  assert.equal(canBoard(undefined,1),true)
  assert.equal(arrived(1,10),true)
  assert.equal(arrived(1,15),false)
  assert.equal(arrived(6,2),false)
})

test('the payout is the meter plus a speed bonus minus crashes',()=>{
  // 1 km: €13 on the meter, par 20 + 111 s.
  assert.equal(par(1000),131)
  assert.deepEqual(payout(1000,200),{base:13,bonus:0,penalty:0,total:13})
  assert.equal(payout(1000,131).bonus,0)
  assert.equal(payout(1000,65.5).bonus,3)
  assert.equal(payout(1000,0).bonus,7)
  assert.deepEqual(payout(1000,200,2),{base:13,bonus:0,penalty:6,total:7})
  // Never below €1, and a faster trip never pays less.
  assert.equal(payout(300,500,9).total,1)
  for(let s=0;s<200;s+=10)assert.ok(payout(800,s).total>=payout(800,s+10).total)
})

const walker=(x,z,o={})=>({actor:{visible:true,position:{x,z}},...o})
test('the nearest free walker 12–90 m away hails',()=>{
  const a=walker(5,0),b=walker(40,0),c=walker(20,0,{talking:true}),d=walker(30,0),e=walker(0,95)
  d.actor.visible=false
  assert.equal(hailer([a,b,c,d,e],0,0),b)
  assert.equal(hailer([a,e],0,0),null)
})

test('destinations are street corners 300–1500 m away',()=>{
  const nodes=[{x:100,z:0},{x:400,z:0},{x:0,z:900},{x:2000,z:0}]
  assert.equal(destination(nodes,0,0,()=>0),nodes[1])
  assert.equal(destination(nodes,0,0,()=>.99),nodes[2])
  // With nothing in range the farthest corner over 150 m is used, or none.
  assert.deepEqual(destination([{x:100,z:0},{x:200,z:0}],0,0),{x:200,z:0})
  assert.equal(destination([{x:100,z:0}],0,0),null)
})

test('B2446 who hails a taxi stands at the kerb: off the road, no farther than a few steps',()=>{
  const road=(x,z)=>Math.abs(x)<4,line=[[0,-50],[0,50]]
  const q=kerb([line,[[200,0],[210,0]]],road,8,3);assert.ok(!road(q.x,q.z)&&q.x<5&&q.x>4.2&&q.z===3,JSON.stringify(q))
  assert.deepEqual(kerb([line],road,30,3),{x:30,z:3},'too far from a street: stays')
  assert.deepEqual(kerb([],road,5,0),{x:5,z:0})
  const near=kerb([line],road,4.3,0);assert.ok(near.x<=4.3&&near.x>=4)
})
