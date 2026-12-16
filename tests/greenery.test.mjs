import test from 'node:test'
import assert from 'node:assert/strict'
import {clearVerge,solid} from '../public/city.js'

test('roadside greenery clears junctions, pavements, buildings and scooters',()=>{
  const t={x:0,z:0,rides:[{x:100,z:8}],ways:[
    {width:8,line:[[0,0],[150,0]]},{width:2,line:[[60,0],[60,80]]}
  ],solids:[solid(80,10,6,6,10),{
    minX:110,maxX:125,minZ:9,maxZ:30,line:[[110,9],[125,9],[125,30],[110,30],[110,9]]
  }]}
  for(const [x,z] of [[40,0],[45,6.8],[60,8],[81,8],[115,8],[100,8],[10,8],[149,8]])
    assert.equal(clearVerge(t,x,z),false)
  assert.equal(clearVerge(t,48,8),true)
})
import {T} from '../public/art.js'
import {vergeDetails,thin} from '../public/verges.js'
import {fill,row,within} from '../tools/greenery.mjs'

test('parks fill with trees on a stable grid, leaving holes open',()=>{
  const park=[[[0,0],[100,0],[100,100],[0,100]],[[40,40],[60,40],[60,60],[40,60]]]
  const trees=fill(park,13)
  assert.ok(trees.length>40&&trees.length<70)
  assert.ok(trees.every(([x,z])=>within(park,x,z)&&!(x>40&&x<60&&z>40&&z<60)))
  assert.deepEqual(fill(park,13),trees)
  assert.deepEqual(row([[0,0],[18,0]]),[[0,0],[9,0],[18,0]])
})

test('a full tile thins evenly instead of dropping its last area',()=>{
  const list=Array.from({length:1000},(_,i)=>i)
  assert.equal(thin(list,10).length,10)
  assert.deepEqual(thin(list,4),[0,250,500,750])
  assert.equal(thin(list,2000),list)
})

test('trees and verge furniture stay out of ponds, off paths and one per 3 m cell',()=>{
  const ring=[100,0,140,0,140,40,100,40]
  const details=[['tree',120,20],['tree',150,20],['tree',150.5,20.5],['tree',160,9.8],['tree',170,30]]
  const t={x:150,z:0,g:new T.Group(),ways:[{width:2,line:[[150,10],[200,10]]}],rails:[],solids:[],rides:[],sea:[],ponds:[[ring]],details,height:()=>0}
  vergeDetails(t,[[110,20,0],[180,20,0]],()=>false,(line,x,z)=>Math.abs(z-line[0][1]),clearVerge)
  assert.equal(t.greens.trees,2)
  assert.equal(t.furniture,1)
})
