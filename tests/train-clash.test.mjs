// B1875: no two trains on one piece of track at one time, in the whole network and between both kinds of trains.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lines,route,timetable,trip} from '../public/transit.js'
import {shared,overlap,when,all,touching,clashes,hour} from '../server/train-clash.mjs'
import {trains,ownTrack,order,cycle,dwell,cars} from '../public/trains-rules.js'
import {held,phase} from '../public/trains-slots.js'

const routes=lines(JSON.parse(readFileSync(new URL('../server/trains.json',import.meta.url))).routes)
const line=(ref,x0,x1,z,offset)=>route([32,ref,ref,[x0,z,x1-x0,0],[100,4900],{waits:[120,40],tops:[33],headway:hour,layover:60,offset,sides:[1,1]}])

test('two trains on one track overlap when their times do, not a track further and not at another time',()=>{
  const a=line('a',0,5000,0,0),back=line('b',5000,0,0,0),beside=line('c',5000,0,4.5,0),after=line('d',0,5000,0,600)
  const same=shared(a,back);assert.ok(same.length>450)
  for(const [d,e] of same)assert.ok(Math.abs(d+e-5000)<4)
  assert.ok(overlap(a,back,same)>0);assert.equal(shared(a,beside).length,0)
  assert.equal(overlap(a,after,shared(a,after)),0)
  assert.ok(overlap(a,after,shared(a,after),500)>0,'closer than the spare time asked for')
  // The same meeting whichever is asked first, and over the end of the hour.
  back.offset=1000;assert.equal(overlap(a,back,same),0)
  back.offset=hour-100;assert.ok(overlap(a,back,same)>0);assert.ok(Math.abs(overlap(back,a,shared(back,a))-overlap(a,back,same))<overlap(a,back,same)*.05)
  // Train by train it says the same.
  assert.ok(clashes([a,back],{commuters:false}).length>0);back.offset=1000;assert.equal(clashes([a,back],{commuters:false}).length,0);back.offset=0;assert.equal(clashes([a,beside],{commuters:false}).length,0)
})
test('the time a train is at a point is the inverse of its timetable',()=>{
  for(const r of routes)for(let d=r.stops[0]+7;d<r.length;d+=1777.7){const s=when(r,d),q=trip(r,Math.min(s,timetable(r).gone));assert.ok(Math.abs(q.d-d)<.5,r.ref+' '+d+' '+q.d)}
})
test('no two trains of either kind are on one piece of track, in the stations, on the points or on the line, in a whole cycle',()=>{
  const list=clashes(routes);assert.deepEqual(list,[])
  // The next cycles are the same one: the commuter trains come round every hour too, only their kinds change.
  assert.deepEqual(clashes(routes,{from:7*hour,step:3}),[])
  assert.equal(hour%cycle,0)
})
test('the Vikerrong trains have the third track of Balti jaam to themselves, with trains of both kinds in at once',()=>{
  let both=0
  for(let t=0;t<hour;t+=5){
    const list=all(routes,t),ours=list.filter(q=>q.vikerrong&&!q.speed&&Math.hypot(q.spine[0][0]-157,q.spine[0][1]+166)<200)
    assert.ok(ours.length<=1);assert.ok(trains(t).every(q=>q.track!==ownTrack));if(ours.length&&trains(t).some(q=>q.standing))both++
    assert.equal(touching(ours).length,0)
  }
  assert.ok(both>100)
})
test('where a change of trains would be in a Vikerrong\'s way the train at the platform stays on',()=>{
  const i=held.findIndex(l=>l.length),n=held[i].find(n=>!held[i].includes((n-1+hour/cycle)%(hour/cycle)))
  const came=phase+i*cycle/order.length+n*cycle+100*hour,here=t=>trains(t).filter(q=>q.track===order[i]&&q.standing)
  const id=here(came+1)[0].id
  for(let t=came+1;t<came+cycle+dwell;t+=7){const [q,...more]=here(t);assert.ok(!more.length&&q.id===id);assert.ok(Math.abs(q.since-(t-came))<1e-6&&q.leaves>=came+cycle+dwell-t-1e-6);assert.equal(cars(q).length>0,true)}
})
