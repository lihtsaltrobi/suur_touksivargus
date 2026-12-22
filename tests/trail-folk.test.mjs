// B1812: skiers and joggers on the fitness trails (public/trail-folk-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {pace,pointAt,length,facing,kit,boasts} from '../public/trail-folk-rules.js'

test('a trail walker goes back and forth along the piece',()=>{
  assert.deepEqual(pace(100,0,5,4),{d:20,dir:1})
  assert.deepEqual(pace(100,0,5,30),{d:50,dir:-1}) // 150 m: 50 m back from the far end
  assert.deepEqual(pace(100,90,5,4),{d:90,dir:-1})
  assert.deepEqual(pace(0,0,5,4),{d:0,dir:1})
})

test('a point along a line, its heading, and the turn that faces a figure that way',()=>{
  const line=[[0,0],[10,0],[10,20]]
  assert.equal(length(line),30)
  assert.deepEqual(pointAt(line,5),{x:5,z:0,dx:1,dz:0})
  const b=pointAt(line,20);assert.equal(b.x,10);assert.equal(b.z,10);assert.equal(b.dz,1)
  // A figure's face is at −z: heading +z (south) turns it half round, heading −z not at all.
  assert.ok(Math.abs(Math.abs(facing(0,1))-Math.PI)<1e-9);assert.equal(Math.abs(facing(0,-1)),0)
})

test('the wrong-season lad wears the other season, and says so',()=>{
  assert.deepEqual(kit.wrong(true).fit.slice(0,5).filter((_,i)=>i%2===0),[3,2,4]) // vest, shorts, sandals in the snow
  assert.deepEqual(kit.wrong(false).fit.slice(0,5).filter((_,i)=>i%2===0),[9,1,2]) // long coat, trousers, boots in summer
  assert.equal(kit.ski(0).gear,1);assert.equal(kit.jog(1).fit[2],2)
  assert.ok(boasts.winter.length&&boasts.summer.length)
})
