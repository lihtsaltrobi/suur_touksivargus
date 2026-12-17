import test from 'node:test'
import assert from 'node:assert/strict'
import {busAt,slot,drive,crawl,squares,parties,fundAt,nearest,along,canvasser,step,talked,notice,lose,pace,rest,fresh,revive,tally,counter,keep,goal,prize,slogans,calls} from '../public/canvass-rules.js'
import {pensions} from '../public/parody-names.js'

test('the bus visits each square with a made-up party, rolls in, parks and rolls out',()=>{
  const a=busAt(0),b=busAt(slot)
  assert.notEqual(a.square,b.square);assert.notEqual(a.party,b.party)
  assert.ok(parties.includes(a.party)&&squares.includes(a.square))
  assert.equal(busAt(0).offset,-crawl);assert.ok(busAt(0).moving)
  assert.equal(busAt(slot/2).offset,0);assert.ok(!busAt(slot/2).moving)
  assert.ok(busAt(slot-1).offset>crawl*.9)
  assert.ok(Math.abs(busAt(drive/2).offset)<crawl)
  for(const q of parties)assert.equal(slogans[q.id].length,3,q.id+' slogans')
  assert.ok(Object.values(pensions).includes(fundAt(0,0).name)&&fundAt(0,0).id!==fundAt(1,0).id)
})
test('road helpers find the arc length and pose on a polyline',()=>{
  const line=[[0,0],[0,10],[10,10]]
  const n=nearest(line,5,12)
  assert.equal(n.length,20);assert.equal(n.s,15);assert.equal(n.d,2)
  const o=along(line,15);assert.deepEqual([o.x,o.z],[5,10]);assert.equal(o.a,Math.PI/2)
  assert.equal(along(line,5).a,0);assert.deepEqual([along(line,99).x,along(line,99).z],[10,10])
})
test('a canvasser notices within 8 m, walks over and catches a walking player at 1.5 m',()=>{
  const c=canvasser(0,0,'party'),pl={x:notice+1,z:0,speed:4.7,free:true}
  assert.equal(step(c,pl,.1,0),null,'too far')
  pl.x=notice-1
  assert.equal(step(c,pl,.1,0),'notice');assert.equal(c.mode,'chase')
  step(c,pl,1,0);assert.ok(Math.abs(c.x-pace)<1e-9,'walks at its pace')
  pl.x=c.x+1.4
  assert.equal(step(c,pl,.1,0),'caught');assert.equal(c.mode,'back')
  assert.equal(step(c,{...pl,x:1,z:1},.1,1000),null,'walks home, no new notice while resting')
  for(let i=0;i<50;i++)step(c,{x:50,z:50,speed:0,free:true},.2,2000)
  assert.equal(c.mode,'idle');assert.deepEqual([c.x,c.z],[0,0])
  assert.equal(step(c,{x:2,z:0,speed:0,free:true},.1,rest-1),null,'still resting')
  assert.equal(step(c,{x:2,z:0,speed:0,free:true},.1,rest),'notice')
})
test('sprinting past is a dodge, being busy or calm is neither',()=>{
  const c=canvasser(0,0,'pension')
  step(c,{x:5,z:0,speed:8,free:true},.1,0)
  assert.equal(step(c,{x:1,z:0,speed:8,free:true},.1,0),null,'not caught while sprinting')
  assert.equal(step(c,{x:lose+1,z:0,speed:8,free:true},.1,0),'dodged')
  const d=canvasser(0,0,'party')
  assert.equal(step(d,{x:3,z:0,speed:0,free:false},.1,0),null,'no notice in a car, a panel or calm mode')
  step(d,{x:3,z:0,speed:0,free:true},.1,0)
  assert.equal(step(d,{x:3,z:0,speed:0,free:false},.1,0),null);assert.equal(d.mode,'back')
  const e=canvasser(0,0,'party');step(e,{x:3,z:0,speed:0,free:true},.1,0);talked(e,0)
  assert.equal(e.mode,'back');assert.ok(e.until>rest)
  assert.equal(calls.party.length,4);assert.equal(calls.pension.length,4)
})
test('Libe nagu angerjas pays once a day; a catch restarts the count',()=>{
  const s=fresh()
  for(let i=0;i<goal-1;i++)assert.equal(tally(s,'dodged','2026-12-17'),0)
  assert.match(counter(s,'2026-12-17'),new RegExp((goal-1)+'/'+goal))
  assert.equal(tally(s,'caught','2026-12-17'),0);assert.equal(s.n,0)
  let paid=0
  for(let i=0;i<goal*2;i++)paid+=tally(s,'dodged','2026-12-17')
  assert.equal(paid,prize,'once');assert.equal(counter(s,'2026-12-17'),'')
  assert.equal(tally(s,'dodged','2026-12-17'),0)
  for(let i=0;i<goal;i++)paid+=tally(s,'dodged','2026-12-18')
  assert.equal(paid,prize*2,'again the next day')
})
test('saved state is cleaned',()=>{
  const s=revive({day:'2026-12-17xx',n:99,paid:'yes',bag:[1,'Voldik',...Array(30).fill('x'.repeat(80))]})
  assert.equal(s.day,'2026-12-17');assert.equal(s.n,goal);assert.equal(s.paid,false)
  assert.equal(s.bag.length,20);assert.ok(s.bag.every(q=>q.length<=60))
  assert.deepEqual(revive(null),fresh())
  keep(s,'Rinnamärk');assert.equal(s.bag.at(-1),'Rinnamärk');assert.equal(s.bag.length,20)
})
