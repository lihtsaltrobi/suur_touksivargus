import test from 'node:test'
import assert from 'node:assert/strict'
import {headshot} from '../public/feed.js'

test('a shot through the head counts as a headshot',()=>{
  assert.equal(headshot(1.5),true)
  assert.equal(headshot(1.8),true)
})

test('a shot through the body or over the head is not a headshot',()=>{
  assert.equal(headshot(1.2),false)
  assert.equal(headshot(2.2),false)
})
