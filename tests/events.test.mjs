import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,validate,nextAt,ideaPage,ideas,countdown,places} from '../public/events-rules.js'
import {eventBoard} from '../server/events.mjs'

const now=1_800_000_000_000,ok={type:'piknik',place:'toompark',title:'Piknik Toompargis',text:'Too tekk',at:now+3600e3,len:60}
const A={id:1,uid:'anu_________',name:'Anu',room:'city',x:600,z:460},B={id:2,uid:'bert________',name:'Bert',room:'city',x:0,z:0}

test('validation cleans text and rejects bad or oversize fields', () => {
  const e=validate({...ok,title:'  Piknik\u0000  Toompargis  '},now)
  assert.equal(e.title,'Piknik Toompargis');assert.equal(e.where,'Toompark');assert.equal(e.clock,'real')
  assert.equal(validate({...ok,type:'rave'},now),'Unknown type')
  assert.equal(validate({...ok,title:'   '},now),'Title missing')
  assert.equal(validate({...ok,title:'x'.repeat(41)},now),'Title too long')
  assert.equal(validate({...ok,title:'õ'.repeat(40)},now).title.length,40)
  assert.equal(validate({...ok,text:'y'.repeat(141)},now),'Description too long')
  assert.equal(validate({...ok,place:'mars'},now),'Unknown place')
  assert.equal(validate({...ok,at:now+plan.ahead+1},now),'Start within the next 24 h')
  assert.equal(validate({...ok,at:now-5*60e3},now),'Start within the next 24 h')
  assert.equal(validate({...ok,len:45},now),'Bad length')
  assert.equal(validate({...ok,clock:'city',cityAt:'25:00'},now),'Bad city time')
  assert.equal(validate({...ok,clock:'city',cityAt:'20:30'},now).cityAt,'20:30')
  assert.equal(validate({...ok,place:'here'},now),'Not in the city')
  const here=validate({...ok,place:'here'},now,{x:590,z:450})
  assert.deepEqual([here.x,here.z,here.where],[590,450,'Vabaduse väljak lähedal'])
  assert.equal(validate(null,now),'Bad request')
})
test('start times come from a wall clock, real or city', () => {
  assert.equal(nextAt(0,600,'10:30'),30*60e3)
  assert.equal(nextAt(0,600,'09:00'),(1440-60)*60e3)
  assert.equal(nextAt(0,600,'10:30',2e3),60e3) // city minutes are shorter
  assert.equal(nextAt(0,600,'x'),null)
})
test('ideas rotate three at a time and point to known places', () => {
  assert.equal(ideaPage(0).length,3)
  assert.notDeepEqual(ideaPage(0),ideaPage(1))
  assert.ok(ideas.some(i=>/Pride/.test(i.title)))
  for(const i of ideas)assert.ok(places.some(q=>q.id===i.place)&&validate({...i,at:now,len:60},now).title)
})
test('board: create, RSVP once per identity, rate and count limits', () => {
  const b=eventBoard()
  assert.equal(b.create({...A,name:''},ok,now),'Pick a name first')
  const id=b.create(A,ok,now)
  assert.ok(Number.isSafeInteger(id))
  assert.equal(b.create(A,ok,now+1000),'Wait a moment')
  assert.equal(b.create({...A,id:9},ok,now+1000),'Wait a moment') // reconnect keeps the wait
  assert.equal(b.rsvp(B,id,now),true)
  assert.equal(b.rsvp({...B,id:7,name:'Bertie'},id,now),false) // same identity toggles off, whatever the name
  assert.equal(b.rsvp({...A,uid:undefined},id,now),'Not signed in')
  assert.equal(b.rsvp(B,id,now),true)
  assert.equal(b.rsvp(A,id,now),'You host it')
  assert.deepEqual(b.view(now).list[0].going,['Bert'])
  b.create(A,ok,now+61e3);b.create(A,ok,now+122e3)
  assert.equal(b.create(A,ok,now+183e3),'Too many events')
  b.close()
})
test('only the organiser cancels; cancelled events stay listed until they end, then expire', () => {
  const b=eventBoard(),id=b.create(A,ok,now)
  b.rsvp(B,id,now)
  assert.equal(b.cancel(B,id,now),'Only the organiser can cancel')
  assert.equal(b.cancel({...B,name:''},id,now),'Only the organiser can cancel')
  assert.equal(b.cancel({...B,name:'Anu'},id,now),'Only the organiser can cancel','the host\'s name is not enough')
  assert.equal(b.cancel({...A,uid:undefined},id,now),'Only the organiser can cancel')
  assert.equal(b.view(now).list[0].by,'anu_________')
  assert.equal(b.cancel({...A,name:'Renamed'},id,now),null)
  assert.equal(b.cancel(A,id,now),'Cancelled')
  assert.equal(b.rsvp(B,id,now),'Cancelled')
  const e=b.view(now).list[0]
  assert.equal(e.cancelled,true);assert.equal(countdown(e,now),'Tühistatud')
  // A cancelled event frees its slot for a new one.
  assert.ok(Number.isSafeInteger(b.create(A,ok,now+61e3)))
  const end=ok.at+ok.len*60e3
  assert.equal(b.view(end-1).list.length,2)
  assert.equal(b.view(end).list.length,0)
  assert.equal(b.rsvp(B,id,end),'Event gone')
  assert.equal(b.cancel(A,id,end),'Event gone')
  b.close()
})
