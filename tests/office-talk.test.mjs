// The pair in front of the office speaks the Chatterbox talk.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {talk,clip,pick,speaker} from '../public/office-talk-rules.js'
import {front} from '../public/office-rules.js'
import {spot} from '../public/venues.js'
const home=spot([front.u,front.v])

test('every line of the office talk has its clip', () => {
  for(let i=0;i<talk.length;i++)assert.ok(existsSync(new URL('../public/'+clip(i),import.meta.url)),clip(i))
})
test('the pair nearest the office front within reach is the one that talks', () => {
  const a={x:home.x+10,z:home.z},b={x:home.x+30,z:home.z},far={x:home.x+200,z:home.z}
  assert.equal(pick([b,a,far]),a)
  assert.equal(pick([far]),null)
})
test('lines go to a man and a woman when the pair has both', () => {
  assert.equal(speaker([{woman:true},{woman:false}],'m'),1)
  assert.equal(speaker([{woman:true},{woman:false}],'w'),0)
  assert.equal(speaker([{woman:false},{woman:false}],'w'),1)
})
