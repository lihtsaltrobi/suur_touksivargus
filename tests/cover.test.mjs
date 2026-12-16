import test from 'node:test'
import assert from 'node:assert/strict'
import {cover,coverTime,covered,validCover,attacks} from '../public/cover-rules.js'

const now=1e12
test('protection grows with repeated knockouts and then falls back',()=>{
  assert.equal(coverTime([],now),cover.time)
  assert.equal(coverTime([now],now),cover.time)
  assert.equal(coverTime([now-30e3,now],now),cover.time+cover.more)
  assert.equal(coverTime([now-80e3,now-60e3,now-40e3,now-20e3,now],now),cover.longest)
  assert.equal(coverTime([now-cover.memory-1,now],now),cover.time)
  assert.equal(coverTime([now],now,true),cover.repeat)
})
test('a player is covered until the time in the snapshot',()=>{
  assert.deepEqual([covered({safe:now+1},now),covered({safe:now},now),covered({},now),covered(undefined,now)],[true,false,false,false])
})
test('the server cuts off impossible protection and takes it away after an attack',()=>{
  assert.equal(validCover(now+5000.4,now),now+5000)
  assert.equal(validCover(now+cover.repeat,now),now+cover.repeat)
  for(const bad of [now-1,now+60e3,'x',NaN,undefined])assert.equal(validCover(bad,now),undefined,String(bad))
  assert.equal(validCover(now+5000,now,now-100),undefined)
  assert.equal(validCover(now+5000,now,now-10e3),now+5000)
})
test('shots, throws, bombs, blows, rammings and confetti count as attacks, moving does not',()=>{
  for(const m of [{event:{trace:[1]}},{event:{grenade:[1]}},{event:{bomb:[1]}},{strike:{}},{contact:{}},{pop:true}])assert.ok(attacks(m),JSON.stringify(m))
  for(const m of [{pos:{}},{event:{feed:{}}},{event:{boom:[1]}},{change:{}}])assert.equal(attacks(m),false,JSON.stringify(m))
})
