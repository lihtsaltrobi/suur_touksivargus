// B1536: an open ride's crash hurts the rider by the blow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {riderHurt,threshold} from '../public/crash-rules.js'

test('no hurt below the crash threshold, more with the blow, a knockout at motorway speed',()=>{
  assert.equal(riderHurt(threshold),0)
  assert.ok(riderHurt(10)>0&&riderHurt(10)<30)
  assert.ok(riderHurt(20)>riderHurt(10))
  assert.equal(riderHurt(50),100) // 180 km/h
})
