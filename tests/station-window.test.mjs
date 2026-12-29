// B2160: the trains of a station and the way to another one, from the timetable the trains really drive.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lines,trip,start,parseId} from '../public/transit.js'
import {stops,second,halts,platformNear} from '../public/rail-stops.js'
import {cityTime,citySpan,cityMinutes,clockText} from '../public/clock.js'
import {trainsFrom,journey,platformAt,directions,along,places,callsText,sidesOf} from '../public/station-rules.js'

const routes=lines(JSON.parse(readFileSync(new URL('../server/trains.json',import.meta.url))).routes),now=1.8e9
const standing=(id,at)=>{const {index,k}=parseId(id),r=routes[index];return {r,s:trip(r,at-start(r,k))}}

test('every station and halt has trains, and from every halt one gets to Balti jaam and back, without a change where a line of it goes there',()=>{
  for(const s of stops)assert.ok(trainsFrom(routes,s.label,now).length>0,s.label)
  const direct=new Set(routes.filter(r=>r.names[0]==='Balti jaam').flatMap(r=>r.names))
  for(const s of halts){
    // B2161: Piusa is behind Koidula, where the train turns back: a change there and one in Tartu.
    if(s.label==='Piusa'){assert.equal(journey(routes,'Piusa','Koidula',now).length,1);assert.equal(journey(routes,'Piusa','Tartu',now).length,2);assert.equal(journey(routes,'Tartu','Piusa',now).length,2);continue}
    for(const [a,b] of [[s.label,'Balti jaam'],['Balti jaam',s.label]]){
      const way=journey(routes,a,b,now);if(direct.has(s.label))assert.ok(way,a+' → '+b);else assert.equal(way?.length,2,a+' → '+b)
      assert.ok(way[0].leaves>now&&way.at(-1).comes-now<6*3600,a+' → '+b+' '+(way.at(-1).comes-now))
    }
  }
})
test('B2161: every station is on a line of the window, the nearest first, and a few letters find it',()=>{
  const from=stops.find(s=>s.label==='Peedu'),far=s=>Math.hypot(s.x-from.x,s.z-from.z),all=new Set(directions.flatMap(([name])=>along(routes,name)))
  for(const s of stops)assert.ok(all.has(s.label),s.label)
  for(const [line] of [['',0],...directions]){
    const list=places(stops,routes,from,{line});assert.ok(list.length>=8&&list.length<=30,line+' '+list.length);assert.ok(!list.includes(from))
    list.forEach((s,i)=>assert.ok(!i||far(s)>=far(list[i-1])))
  }
  assert.deepEqual(places(stops,routes,from).slice(0,2).map(s=>s.label),['Elva','Tõravere'])
  for(const [typed,want] of [['kilt','Kiltsi'],['polva','Põlva'],['ulenu','Ülenurme'],['balti','Balti jaam'],['aedlinn','Klooga-Aedlinn']])assert.equal(places(stops,routes,from,{typed,line:'Turba'})[0].label,want)
  assert.deepEqual(places(stops,routes,from,{typed:'xyz'}),[])
  assert.equal(callsText(['a','b']),'Peatub: a, b.');assert.equal(callsText([...'abcdefghij']),'Peatub: a, b, c, d, e ja veel 4 kohas, lõpuks j.')
})
test('Rahumäe to Turba is one train, half an hour apart, and it stands at both when the timetable says',()=>{
  const list=trainsFrom(routes,'Rahumäe',now,20,3).filter(q=>q.r.to==='Turba');assert.ok(list.length>=3)
  assert.equal(list[1].at-list[0].at,1800)
  const [leg,...more]=journey(routes,'Rahumäe','Turba',now);assert.equal(more.length,0);assert.equal(leg.r.ref,'T5')
  assert.ok(leg.leaves-now<1900&&leg.comes-leg.leaves<3600,String(leg.comes-leg.leaves))
  const q=list[0],{r,s}=standing(q.id,(q.at+q.leaves)/2);assert.equal(s.state,'wait');assert.equal(r.names[s.next-1],'Rahumäe')
  assert.ok(q.calls.includes('Turba')&&!q.calls.includes('Järve'))
  // And back.
  assert.equal(journey(routes,'Turba','Rahumäe',now).length,1)
})
test('from one line to another there is a change, never before the first train is there',()=>{
  for(const [a,b] of [['Turba','Männiku'],['Paldiski','Turba'],['Järve','Tartu'],['Narva','Rahumäe'],['Koidula','Tapa']])for(let t=now;t<now+3600;t+=431){
    const way=journey(routes,a,b,t);assert.equal(way.length,2,a+' '+b);const [p,q]=way
    assert.equal(p.r.names[p.j],q.r.names[q.i]);assert.ok(p.leaves>t&&q.leaves>=p.comes+60);assert.equal(q.r.names[q.j],b)
  }
  assert.equal(journey(routes,'Järve','Järve',now),null);assert.equal(journey(routes,'Piusa','Narva',now),null,'more than one change')
})
test('each way of a halt with two platforms has the one by its own track, and both open the menu',()=>{
  for(const s of second.filter(s=>s.halt)){
    const both=[halts.find(h=>h.label===s.label),s],used=new Set(routes.flatMap(r=>r.names.flatMap((n,i)=>n===s.label?[platformAt(both,r,i).name]:[])))
    assert.equal(used.size,2,s.label)
    for(const q of both)assert.equal(platformNear(q.x+1,q.z,5),q)
  }
  assert.equal(platformNear(0,0,5),undefined)
})
test('B2261: the board of a platform has only the trains that stop at it, each side those of its own track',()=>{
  const deckOf=s=>({id:s.name,x:s.x,z:s.z,a:s.a,u0:-8,u1:8,near:[-1.98,-1.98],far:s.deep?[s.deep,s.deep]:[2.1,2.1]})
  for(const s of second.filter(s=>s.halt)){
    const list=[halts.find(h=>h.label===s.label),s],all=trainsFrom(routes,s.label,now,40),[a,b]=list.map(q=>sidesOf(all,list,deckOf(q)))
    assert.deepEqual(a[0],a[1]);assert.equal(a[0].length+b[0].length,all.length,s.label)
    assert.ok(a[0].length&&b[0].length&&!a[0].some(q=>b[0].some(o=>o.id===q.id&&o.i===q.i)),s.label+': not the same trains at both')
  }
  // One platform between two tracks: a side for each.
  const islands=halts.filter(s=>s.deep&&!second.some(q=>q.label===s.label))
  assert.ok(islands.length)
  let split=0
  for(const s of islands){const [near,far]=sidesOf(trainsFrom(routes,s.label,now,40),[s],deckOf(s));assert.ok(near.length&&far.length,s.label);if(near!==far)split++}
  assert.ok(split>0)
})
test('B2261: a timetable is told in the time of the clock on the screen',()=>{
  assert.equal(cityTime(now),clockText(cityMinutes(now*1000)))
  assert.deepEqual([0,60,300,45*60,3*45*60+112.5].map(citySpan),['0 min','32 min','2 h 40 min','1 p 0 h','3 p 1 h'])
})
