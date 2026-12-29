// B2160: the trains of a station and the way to another one, from the timetable the trains really drive.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lines,trip,start,parseId} from '../public/transit.js'
import {stops,second,halts,platformNear} from '../public/rail-stops.js'
import {trainsFrom,journey,platformAt} from '../public/station-rules.js'

const routes=lines(JSON.parse(readFileSync(new URL('../server/trains.json',import.meta.url))).routes),now=1.8e9
const standing=(id,at)=>{const {index,k}=parseId(id),r=routes[index];return {r,s:trip(r,at-start(r,k))}}

test('every station and halt has trains, and from every halt one gets to Balti jaam and back without a change',()=>{
  for(const s of stops)assert.ok(trainsFrom(routes,s.label,now).length>0,s.label)
  for(const s of halts){
    for(const [a,b] of [[s.label,'Balti jaam'],['Balti jaam',s.label]]){
      const way=journey(routes,a,b,now);assert.equal(way?.length,1,a+' → '+b);assert.ok(way[0].leaves>now&&way[0].comes-now<2*3600)
    }
  }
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
  assert.equal(journey(routes,'Järve','Järve',now),null);assert.equal(journey(routes,'Koidula','Kehra',now),null,'two changes')
})
test('each way of a halt with two platforms has the one by its own track, and both open the menu',()=>{
  for(const s of second.filter(s=>s.halt)){
    const both=[halts.find(h=>h.label===s.label),s],used=new Set(routes.flatMap(r=>r.names.flatMap((n,i)=>n===s.label?[platformAt(both,r,i).name]:[])))
    assert.equal(used.size,2,s.label)
    for(const q of both)assert.equal(platformNear(q.x+1,q.z,5),q)
  }
  assert.equal(platformNear(0,0,5),undefined)
})
