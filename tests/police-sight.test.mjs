// B1195 (M128): the police chase what they see and search round where they saw the player last.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {range,drain,radius,state,hunt} from '../public/police-sight-rules.js'
import {TOLD,pursuit,crimes} from '../public/chase.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1195 in sight, searched for within the ring round the last sighting, or lost outside it', () => {
  assert.equal(radius(0),25);assert.equal(radius(10),35);assert.equal(radius(45),75)
  assert.equal(state(true,{x:0,z:0},500,0,40),'seen');assert.equal(state(false,null,500,0,40),'seen','before any sighting the report counts')
  assert.equal(state(false,{x:0,z:0},30,40,40),'search');assert.equal(state(false,{x:0,z:0},80,0,40),'lost')
  // B1811: a star (10 s) outlasts the way of a patrol car until the police have first seen the player.
  assert.equal(state(false,{x:0,z:0},80,0,40,false),'coming');assert.equal(state(true,{x:0,z:0},80,0,40,false),'seen')
  assert.ok(10/drain.coming>=30)
  assert.ok(drain.seen<drain.search&&drain.search<drain.lost);assert.equal(drain.search,1);assert.ok(range>=40)
})

test('B1195 the first officer goes to the very spot, the others spread round it within half the ring and go slowly round', () => {
  const last={x:100,z:-50}
  assert.deepEqual(hunt(last,0,7,30),last)
  const spots=[1,2,3,4,5].map(i=>hunt(last,i,0,30))
  for(const s of spots){const d=Math.hypot(s.x-last.x,s.z-last.z);assert.ok(d>=.2*radius(30)-1e-9&&d<=.5*radius(30)+1e-9,String(d))}
  assert.equal(new Set(spots.map(s=>Math.round(s.x)+','+Math.round(s.z))).size,5)
  const a=hunt(last,3,10,30),b=hunt(last,3,11,30);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<2,'slowly')
})

test('B1195 the line under the stars says whether the police see the player', () => {
  // B2272: one word at a time: what for, a few seconds, then what they do.
  assert.equal(pursuit(17.2,crimes.shooting,'seen',0),'Tulistamine');assert.equal(pursuit(17.2,crimes.shooting,'seen',TOLD),'näeb sind')
  assert.deepEqual(['search','lost','coming',null].map(s=>pursuit(17.2,crimes.shooting,s)),['otsib','kaotas su','on teel',''])
  assert.equal(pursuit(0,crimes.shooting,'lost'),'')
})

test('B1195 police-play.js runs the wanted seconds down by the sight and sends the officers to its target', () => {
  const r=read('police-play.js')
  for(const s of ['w.wanted=Math.max(0,w.wanted-dt*look(watchers))','const q=o.position,to=target(n++),a=headingTo(q,to)','to===p?distance(q):Math.hypot(q.x-to.x,q.z-to.z)',"import {look,target} from './police-sight.js'"])assert.ok(r.includes(s),s)
  assert.ok(read('big-map.js').includes('for(const a of mapAreas){c.beginPath();c.arc(X(a.x),Y(a.z),a.r*zoom'))
  assert.ok(read('hud.js').includes("label('reason',pursuit(w.wanted,w.crime,w.sight,"))
  assert.ok(read('police-sight.js').includes('st.seen=witnessed({x:p.x,y:p.y+1.2,z:p.z},watchers(),G.walls,range)'))
})
