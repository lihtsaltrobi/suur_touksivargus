import test from 'node:test'
import assert from 'node:assert/strict'
import {T,box,group} from '../public/prims-art.js'
import {G,share} from '../public/game.js'
import {solid} from '../public/shapes.js'
import {post,railing} from '../public/props-rules.js'
import {throughs,MOST} from '../public/walk-through.js'

const g=new T.Group(),tile={x:0,z:0,g}
share({town:{tiles:new Map([['0,0',tile]]),height:()=>10}})
const at=(x,z)=>throughs({x:0,z:0}).filter(q=>Math.hypot(q.x-x,q.z-z)<1.5)
test('B2260: a fence nobody stops at is found, and no longer once it is solid',()=>{
  G.solids=[];G.props=[]
  box(g,0x885533,5,10.6,5,4,1.2,.1).name='Aed'
  const [q]=at(5,5);assert.ok(q&&q.cells>MOST&&q.wide>3.5);assert.match(q.what,/^Aed/)
  G.solids=[solid(5,5,4,.1,11.2,0)];assert.equal(at(5,5).length,0)
})
test('B2260: a floor, a sign overhead, a low kerb and a post with its prop are none',()=>{
  G.solids=[];G.props=[post(-5,5,.1,13)]
  box(g,0x885533,-5,11,-5,3,.02,3);box(g,0x885533,5,12.5,-5,3,.6,.1);box(g,0x885533,0,10.1,8,3,.2,.3);box(g,0x885533,-5,11.5,5,.1,3,.1)
  for(const [x,z] of [[-5,-5],[5,-5],[0,8],[-5,5]])assert.equal(at(x,z).length,0,x+','+z)
})
test('B2273: a bridge\'s railing is found as any other thing, and no longer once the tile has it among its railings',()=>{
  G.solids=[];G.props=[]
  box(g,0x8b8982,-8,10.6,-12,4,1.2,.28).name='Sillad'
  assert.match(at(-8,-12)[0].what,/^Sillad/)
  tile.railings=[railing(-10,-12,-6,-12,.28,11.2,9.9)];assert.equal(at(-8,-12).length,0);delete tile.railings
})
