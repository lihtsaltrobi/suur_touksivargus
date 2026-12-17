import test from 'node:test'
import assert from 'node:assert/strict'
import {spot,hatAt,board,onStage,playing,turn,loudness,filled,sumOf,notice,goal,gift,collected,key} from '../public/busker-rules.js'
import {frames,local} from '../public/balta.js'
import {validState} from '../server/state.mjs'

test('B1080: he stands before the pavilion front, under the concourse roof, facing the platforms',()=>{
  for(const q of [spot,hatAt,board]){
    const [u,v]=local(frames.jaam,q.x,q.z)
    assert.ok(u<71.9&&u>66&&v<-17&&v>-45||q===board&&u<71.9&&v<-1,JSON.stringify([u,v]))
  }
  // Forward is -z of his own frame: it must point away from the wall, towards smaller u.
  const ahead={x:spot.x-Math.sin(spot.a),z:spot.z-Math.cos(spot.a)}
  assert.ok(local(frames.jaam,ahead.x,ahead.z)[0]<local(frames.jaam,spot.x,spot.z)[0]-.99)
  assert.ok(Math.hypot(spot.x-hatAt.x,spot.z-hatAt.z)<1.6)
})
test('B1080: two waltzes and a rest, the same for everybody, and the sound fades with distance',()=>{
  assert.equal(onStage(0),0);assert.equal(onStage(turn+3),3);assert.equal(onStage(playing+1),-1)
  assert.equal(loudness(0),1);assert.ok(loudness(10)>loudness(25));assert.equal(loudness(60),0)
})
test('B1080: the hat fills by €2, starts over at the goal, and the server takes only sane sums',()=>{
  let jar;for(let i=0;i<goal/gift+2;i++)jar=filled(jar)
  assert.equal(sumOf(jar),goal+2*gift);assert.deepEqual(collected(sumOf(jar),goal),{now:2*gift,times:1});assert.match(notice(jar),/€4 \/ €150/)
  assert.ok(validState('city',{[key]:jar}))
  for(const sum of [0,-2,1.5,'9',1e9,undefined])assert.ok(!validState('city',{[key]:{...jar,sum}}),String(sum))
  assert.ok(!validState('city',{'jar:muu':jar}));assert.match(notice(undefined),/€0 \/ €150/)
})
