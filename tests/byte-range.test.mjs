import test from 'node:test'
import assert from 'node:assert/strict'
import {byteRange} from '../server/byte-range.mjs'

test('B1935: byte ranges of a sound file',()=>{
  assert.equal(byteRange(undefined,100),undefined);assert.equal(byteRange('bytes=0-1,5-6',100),undefined)
  assert.deepEqual(byteRange('bytes=0-',100),[0,99]);assert.deepEqual(byteRange('bytes=0-1',100),[0,1])
  assert.deepEqual(byteRange('bytes=90-500',100),[90,99]);assert.deepEqual(byteRange('bytes=-10',100),[90,99])
  assert.equal(byteRange('bytes=100-',100),null);assert.equal(byteRange('bytes=9-3',100),null)
})
