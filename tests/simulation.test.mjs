// B1599: the prompters on the Industry62 floor.
import test from 'node:test'
import assert from 'node:assert/strict'
import {people,talk,lineAt,every,replies} from '../public/simulation-rules.js'

test('the talk goes round by the shared clock and every speaker is one of the four',()=>{
  assert.equal(people.length,4)
  for(const [who] of talk)assert.ok(who>=0&&who<people.length)
  assert.deepEqual(lineAt(0),talk[0])
  assert.deepEqual(lineAt(every*talk.length+every),talk[1])
  assert.ok(talk.some(([,l])=>/mängus/.test(l))&&replies.length>=3)
})
