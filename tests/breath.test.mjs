// B1291: breathing (breath-rules.js) and the standing pose it gives a figure (person-art.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {rate,calm,spent,tire,breathe,pose,hard} from '../public/breath-rules.js'

const breaths=(b,seconds,speed=0,onFoot=true)=>{let n=0,was=b.phase;for(let i=0;i<seconds*60;i++){breathe(b,speed,1/60,onFoot);if(b.phase<was)n++;was=b.phase}return n}

test('calm a figure breathes about fifteen times a minute', () => {
  assert.equal(rate(0),calm);assert.equal(rate(1),spent);assert.equal(rate(9),spent)
  const n=breaths({phase:0,effort:0},60);assert.ok(Math.abs(n-15)<=1,String(n))
})

test('running hard on foot puts it out of breath, which settles over several seconds', () => {
  const b={phase:0,effort:0}
  breaths(b,10,8);assert.ok(b.effort>.75,'after 10 s sprinting '+b.effort)
  const fast=breaths({...b},10)
  breaths(b,25);assert.ok(b.effort<.1,'25 s later '+b.effort)
  assert.ok(fast>breaths({phase:0,effort:0},10)+2,'faster breathing just after the run: '+fast)
  const walk={phase:0,effort:0};breaths(walk,20,4.7);assert.equal(walk.effort,0,'walking does not tire')
  const ride={phase:0,effort:0};breaths(ride,20,20,false);assert.equal(ride.effort,0,'riding does not tire')
  const warp={phase:0,effort:0};breathe(warp,900,1/60,true);assert.equal(warp.effort,0,'a warp is no run')
  assert.equal(tire(NaN,hard,1,true)>0,true)
})

test('the standing pose: the chest rises and the shoulders lift with each breath, out of breath deeper and bent forward', () => {
  const at=(phase,effort)=>pose({phase,effort})
  assert.equal(at(0,0).rise,0);assert.ok(at(2.57,0).rise>.0039)
  assert.ok(at(2.57,1).rise>at(2.57,0).rise*3)
  assert.ok(at(2.57,1).shoulders>at(2.57,0).shoulders*3)
  assert.equal(at(1,0).lean,0);assert.ok(at(1,1).lean>.05&&at(1,1).lean<.2)
  // Breathing in is quicker than breathing out: the chest is full before half the cycle.
  const full=[...Array(64)].map((_,i)=>at(i/64*2*Math.PI,0).rise),top=full.indexOf(Math.max(...full))
  assert.ok(top<32&&top>16,'fullest at step '+top)
  assert.deepEqual(pose(),{rise:0,shoulders:0,lean:0})
})
