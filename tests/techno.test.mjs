// B1660: hard techno and the dancers at Tulika 9/11 (public/techno-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {lonLat,venue,bpm,beat,step,reach,loudness,crowd,dancers,due} from '../public/techno-rules.js'
import {project} from '../public/projection.js'

test('B1660: the door is Tulika 11 in Kristiine, on the map where the address is',()=>{
  // Kristiine's Lilleküla around Tulika: 24.71–24.73 E, 59.42–59.44 N.
  assert.ok(lonLat[0]>24.71&&lonLat[0]<24.73&&lonLat[1]>59.42&&lonLat[1]<59.44)
  assert.deepEqual([venue.x,venue.z],project(lonLat))
  // A kilometre or so west-south-west of the office at the origin.
  assert.ok(venue.x<-700&&venue.x>-1100&&venue.z>700&&venue.z<1100)
})

test('B1660: the loop is loud by the door and gone out of earshot, never louder further away',()=>{
  assert.equal(loudness(0),1)
  assert.equal(loudness(reach.hear),0)
  assert.equal(loudness(reach.quiet),0)
  let last=1
  for(let m=0;m<=reach.hear;m+=3){const l=loudness(m);assert.ok(l<=last&&l>=0&&l<=1,'at '+m);last=l}
})

test('B1660: the dancers stand on a ring before the door, each with a move and a look of their own',()=>{
  const people=dancers()
  assert.equal(people.length,crowd)
  for(const d of people){
    const r=Math.hypot(d.x-venue.x,d.z-venue.z)
    assert.ok(r>2&&r<3.2,'off the ring: '+r)
    assert.ok(d.move>=1&&d.move<=3)
  }
  assert.equal(new Set(people.map(d=>d.seed)).size,crowd)
  assert.equal(new Set(people.map(d=>d.x+','+d.z)).size,crowd)
  assert.deepEqual(dancers(),people) // the same for every client
})

test('B1660: one bar has four kicks, sixteen hats, two claps and eight bass notes, on the sixteenth grid',()=>{
  assert.ok(Math.abs(beat-60/bpm)<1e-12&&Math.abs(step*4-beat)<1e-12)
  const bar=16*step,events=due(0,bar)
  const count=v=>events.filter(e=>e.v===v).length
  assert.deepEqual([count('kick'),count('hat'),count('clap'),count('bass'),count('rumble')],[4,16,2,8,1])
  for(const e of events)assert.ok(Math.abs(e.when/step-Math.round(e.when/step))<1e-9,'off the grid: '+e.when)
  assert.equal(events.filter(e=>e.v==='hat'&&e.open).length,4)
})

test('B1660: adjacent windows of the clock hand out every event exactly once',()=>{
  const all=due(10,14),pieces=[]
  for(let t=10;t<14;t+=.25)pieces.push(...due(t,Math.min(14,t+.25)))
  assert.deepEqual(pieces,all)
  assert.deepEqual(due(5,5),[])
})
