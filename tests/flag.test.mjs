import test from 'node:test'
import assert from 'node:assert/strict'
import {notes,length,state,sunrise,sunset,due,loudness,audible,tower,castleHeight} from '../public/flag-rules.js'
import {dayMs,daylightAt} from '../public/clock.js'

const second=1440/(dayMs/1000) // city minutes
test('the tune is twelve bars of 3/4 with a pickup at 84 beats a minute, and its last note is held',()=>{
  assert.ok(Math.abs(length-73*60/84/2)<1e-9)
  assert.equal(notes.at(-1).note%12,10);assert.equal(notes[3].note,65)
  notes.forEach((n,i)=>i&&assert.ok(Math.abs(n.at-notes[i-1].at-notes[i-1].length)<1e-9))
})
test('the flag rises with the tune at sunrise, stays up and comes down at sunset',()=>{
  assert.equal(daylightAt(sunrise),.5);assert.equal(daylightAt(sunset),.5)
  assert.deepEqual(state(sunrise-.01),{phase:'night',up:0,age:null})
  assert.deepEqual(state(sunrise),{phase:'raising',up:0,age:0})
  const end=state(sunrise+(length-.01)*second)
  assert.equal(end.phase,'raising');assert.ok(end.up>.999&&end.age>notes.at(-1).at)
  for(const m of [330,720,1259.9])assert.deepEqual(state(m),{phase:'day',up:1,age:null})
  const half=state(sunset+length/2*second);assert.equal(half.phase,'lowering');assert.ok(Math.abs(half.up-.5)<1e-9)
  assert.equal(state(0).phase,'night')
})
test('the flag never jumps during the whole day',()=>{
  for(let m=0,last=state(0).up;m<1440;m+=second/30){const now=state(m).up;assert.ok(Math.abs(now-last)<.01,'minute '+m);last=now}
})
test('every note is handed over once, and a latecomer starts in the middle',()=>{
  let next=0;const played=[]
  for(let age=0;age<length;age+=1/60){const r=due(next,age);next=r.next;for(const n of r.list){played.push(n);assert.ok(n.at-age<=.3&&n.at-age>-.06)}}
  assert.deepEqual(played,notes)
  const late=due(0,10);assert.ok(late.list.every(n=>n.at>9.9)&&late.next>10)
})
test('the tune is loud by the tower and fades out with distance',()=>{
  assert.equal(loudness(30),1);assert.equal(loudness(audible),0);assert.equal(loudness(900),0)
  assert.ok(loudness(100)>loudness(200))
})
test('the castle keeps clear of the flag, other tall buildings stay as they are',()=>{
  const block=(x,z)=>[[x-9,z-9],[x+9,z-9],[x+9,z+9],[x-9,z+9]]
  assert.equal(castleHeight(block(180,300),47),17);assert.equal(castleHeight(block(180,300),12),12)
  assert.equal(castleHeight(block(0,-300),47),47);assert.ok(tower.h>40)
})
