// B1195 (M128): the police chase what they see and search round where they saw the player last.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {range,drain,radius,state,hunt,rate,area,inView,field,closing,CALLOFF,MOST} from '../public/police-sight-rules.js'
import {TOLD,pursuit,crimes} from '../public/chase.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')

test('B1195 in sight, searched for within the ring round the last sighting, or lost outside it', () => {
  assert.equal(radius(0),25);assert.equal(radius(10),35);assert.equal(radius(45),75)
  assert.equal(state(true,{x:0,z:0},500,0,40),'seen');assert.equal(state(false,null,500,0,40),'seen','before any sighting the report counts')
  assert.equal(state(false,{x:0,z:0},30,40,40),'search');assert.equal(state(false,{x:0,z:0},80,0,40),'lost')
  // B1811: a star (10 s) outlasts the way of a patrol car until the police have first seen the player.
  assert.equal(state(false,{x:0,z:0},80,0,40,false),'coming');assert.equal(state(true,{x:0,z:0},80,0,40,false),'seen')
  assert.ok(10/drain.coming>=30)
  assert.ok(drain.hidden<drain.lost);assert.ok(range>=40)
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
  for(const s of ['const rate_=look(eyes)','w.wanted=Math.max(0,w.wanted-dt*rate_)','const q=o.position,to=target(n++),a=headingTo(q,to)','to===p?distance(q):Math.hypot(q.x-to.x,q.z-to.z)',"import {look,target,sight,theRing,sighted} from './police-sight.js'"])assert.ok(r.includes(s),s)
  assert.ok(read('big-map.js').includes('c.arc(X(a.x),Y(a.z),a.r*zoom'))
  assert.ok(read('hud.js').includes("label('reason',pursuit(w.wanted,w.crime,w.sight,"))
  assert.ok(read('police-sight.js').includes('if(!knows(e,d,run))continue'))
})

test('B2123 the ring starts at the last sighting, goes on the way the player went, grows, and a car makes it grow faster', () => {
  const still={x:0,z:0,vx:0,vz:0},foot={x:0,z:0,vx:0,vz:4},car={x:0,z:0,vx:20,vz:0}
  assert.deepEqual(area(still,0,20),{x:0,z:0,r:45})
  assert.equal(area(still,60,20).x,0);assert.ok(area(still,60,20).r>area(still,10,20).r)
  assert.ok(area(foot,10,20).z>10&&area(foot,10,20).z<4*10,'behind one who runs on')
  assert.ok(area(car,10,20).r>area(foot,10,20).r);assert.ok(area(car,1e4,60).r<=MOST.ride&&area(foot,1e4,60).r<=MOST.foot)
  // Who drives on at that pace is out of it within half a minute; who walks on is, too, in the end.
  const out=(l,v)=>{for(let t=0;t<300;t+=.5)if(state(false,l,l.vx/Math.hypot(l.vx,l.vz)*v*t,l.vz/Math.hypot(l.vx,l.vz)*v*t,20,true,t)==='lost')return t}
  assert.ok(out(car,20)<30,'by car '+out(car,20));assert.ok(out(foot,4)<60,'on foot '+out(foot,4))
})

test('B2123 time alone clears nobody within the ring; hiding, leaving it and looking different do', () => {
  const last={x:0,z:0,vx:0,vz:0}
  assert.equal(state(false,last,5,0,20,true,30),'search');assert.equal(rate('search',1),0);assert.equal(rate('seen',8),0);assert.equal(rate('game',8),0)
  assert.equal(state(false,last,5,0,20,true,30,true),'hidden');assert.ok(rate('hidden',1)>1)
  assert.equal(state(false,last,5,0,20,true,CALLOFF+1),'hidden','a search that finds nothing is given up')
  assert.ok(rate('search',2)>=1&&rate('search',8)>=4&&rate('lost',1)>rate('hidden',1))
  assert.equal(closing(0),0);assert.ok(closing(90)>.9);const h=hunt(last,2,0,20,area(last,60,20),closing(90),{x:30,z:9});assert.ok(Math.hypot(h.x-30,h.z-9)<8,'they find who stands still')
})

test('B2123 the police see where they look, and close by all round; the helicopter all round and far', () => {
  const e={x:0,z:0,a:0,k:'officer'}
  assert.ok(inView(e,0,-50));assert.ok(!inView(e,0,50));assert.ok(inView(e,0,8));assert.ok(!inView(e,0,-60));assert.ok(!inView(e,0,-20,14),'one hidden is found from near by only')
  assert.ok(inView({...e,k:'heli'},0,140));assert.ok(!inView({...e,k:'heli'},0,1,0))
  assert.ok(field(e).every(([x,z])=>z<=0||x===0));assert.ok(field(e).length>5)
})
