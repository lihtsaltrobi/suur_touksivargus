import test from 'node:test'
import assert from 'node:assert/strict'
import {colors,sort,gap,travel,deal,fresh,expire,front,press,reward,settle,along} from '../public/plugins/varvitehas/rules.js'
import {ride,path,length,travelled,cart,at} from '../public/plugins/kaevandus/rules.js'
import {chimneys,plant,monument,mine,works,busStops,alight,sights} from '../public/idavirumaa-rules.js'
import {stops} from '../public/rail.js'

test('a sorting round is dealt the same from its seed and speeds up',()=>{
  assert.deepEqual(deal(7),deal(7))
  assert.notDeepEqual(deal(7).map(i=>i.c),deal(8).map(i=>i.c))
  const items=deal(7)
  assert.ok(items.length>40&&items.every(i=>i.c>=0&&i.c<colors.length&&i.end>i.at&&i.at<sort.seconds))
  assert.ok(gap(40)<gap(0)&&travel(40)<travel(0))
  // Later items never overtake earlier ones on the belt.
  for(let k=1;k<items.length;k++)assert.ok(items[k].end>items[k-1].end)
  assert.equal(along(items[0],items[0].at),0);assert.equal(along(items[0],items[0].end),1)
})

test('right bins score more in a row, wrong ones cost, unsorted ones are missed',()=>{
  const r=fresh(42),[a,b,c]=r.items
  assert.equal(front(r,0),null)
  assert.equal(press(r,0,0),null)
  assert.equal(press(r,a.c,a.at+.1).ok,true);assert.equal(r.score,10)
  assert.equal(press(r,b.c,b.at+.1).ok,true);assert.equal(r.score,21);assert.equal(r.streak,2)
  const wrong=(c.c+1)%colors.length
  assert.equal(press(r,wrong,c.at+.1).ok,false);assert.equal(r.score,16);assert.equal(r.streak,0)
  // The fourth item rides past the end unsorted.
  const d=r.items[3];expire(r,d.end+.01)
  assert.equal(d.done,'miss');assert.equal(r.missed,1)
  assert.deepEqual([r.right,r.wrong],[2,1])
  // The score never drops below zero.
  const z=fresh(3),it=z.items[0];press(z,(it.c+1)%4,it.at);assert.equal(z.score,0)
})

test('a round pays once, only when over, at most the cap',()=>{
  const r=fresh(9)
  for(const it of r.items)if(it.end<sort.seconds)press(r,it.c,it.at+.05)
  assert.equal(settle(r,sort.seconds-1),0)
  assert.equal(r.paid,false)
  const pay=settle(r,sort.seconds)
  assert.ok(r.over&&pay>0&&pay===reward(r.score))
  assert.equal(settle(r,sort.seconds+5),0)
  assert.equal(press(r,0,sort.seconds+1),null)
  assert.equal(reward(0),0);assert.equal(reward(-50),0);assert.equal(reward(39),1);assert.equal(reward(1e6),sort.cap)
  // An idle round still ends and pays nothing twice.
  const idle=fresh(5);assert.equal(settle(idle,sort.seconds),0);assert.equal(idle.paid,true);assert.equal(idle.missed>0,true)
})

test('the mine train waits, rolls about 40 s and stops at the far end',()=>{
  assert.equal(travelled(0),0);assert.equal(travelled(ride.lead),0)
  assert.equal(travelled(ride.lead+ride.seconds),length)
  assert.ok(length>200&&length<260)
  let last=0
  for(let t=0;t<=ride.lead+ride.seconds+1;t+=.25){const s=travelled(t);assert.ok(s>=last-1e-9&&s-last<=2.5,t+' '+s);last=s}
  assert.equal(cart(ride.lead+ride.seconds-.1).done,false);assert.equal(cart(ride.lead+ride.seconds).done,true)
  const end=cart(99);assert.equal(end.s,length);assert.ok(Math.hypot(end.x-path.at(-1).x,end.z-path.at(-1).z)<1e-6)
  assert.deepEqual(at(-5),at(0))
  // Bends are gentle: neighbouring points stay 2 m apart.
  for(let i=1;i<path.length;i++)assert.ok(Math.abs(Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z)-2)<.01)
})

test('the sites sit at their mapped places and the works bus reaches each',()=>{
  assert.equal(chimneys.length,4)
  for(const c of chimneys)assert.ok(Math.hypot(c.x-plant.x,c.z-plant.z)<1000)
  assert.ok(Math.hypot(plant.x-monument.x,plant.z-monument.z)<4000,'both in Kohtla-Järve')
  const j=stops.find(s=>s.name==='Jõhvi'),first=busStops[0]
  assert.ok(Math.hypot(first.x-j.x,first.z-j.z)<30,'the bus leaves beside the Jõhvi platform')
  // The mine is south of Jõhvi, Sillamäe east of Kohtla-Järve.
  assert.ok(mine.z>j.z+10000&&works.x>j.x+15000)
  for(const [s,site] of [[busStops[1],plant],[busStops[2],monument],[busStops[3],mine],[busStops[4],works]]){
    const d=Math.hypot(s.x-site.x,s.z-site.z)
    assert.ok(d>5&&d<20,s.id+' '+d)
    const q=alight(s);assert.ok(Math.hypot(q.x-site.x,q.z-site.z)<d,'steps off towards '+s.id)
  }
  // Chimneys stand clear of the stop and the marker.
  for(const c of chimneys)assert.ok(Math.hypot(c.x-busStops[1].x,c.z-busStops[1].z)>c.r+5)
  const mascot=sights.find(s=>s.name.includes('Tuumapommi makett'))
  assert.ok(mascot.name.includes('Sillamäe'))
  assert.ok(mascot.z>works.z&&Math.hypot(mascot.x-works.x,mascot.z-works.z)<10)
  assert.equal(mascot.badge,false)
  assert.equal(sights.length,3)
})
