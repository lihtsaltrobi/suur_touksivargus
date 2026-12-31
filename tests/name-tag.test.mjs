import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tagScale} from '../public/name-tag.js'
test("a story person's name is as large on the screen at 4 m as at 11 m, and gone right by the camera and far off",()=>{
  assert.ok(Math.abs(tagScale(4)/4-tagScale(11)/11)<1e-9)
  assert.equal(tagScale(16),1);assert.equal(tagScale(1),0);assert.equal(tagScale(40),0)
})
