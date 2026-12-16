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