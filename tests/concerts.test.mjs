import test from 'node:test'
import assert from 'node:assert/strict'
import {stops} from '../public/rail.js'
import {clubId,club,artist,every,offset,seconds,lead,concert,nextConcert,concertBeat,section,stepSeconds,
  roamer,roamSlot,roamSeconds,towns,spot,townOf,roamStart,roaming,nextRoam,roamBeat,roamLine,roamLevel,hearing,tip} from '../public/concerts.js'
import {knownVolume,musicVolume,setVolume} from '../public/music.js'
import {show as elvaShow} from '../public/plugins/hiphop/rules.js'

const hour=1797465600
test('the Rapla club concert starts every hour at :45 for three minutes, between the Elva shows',()=>{
  assert.equal(hour%every,0);assert.equal(clubId,club.id);assert.equal(club.kind,'ooklubi')
  assert.equal(nextConcert(hour),hour+2700);assert.equal(nextConcert(hour+2700),hour+2700+every)
  assert.equal(concert(hour+2700-lead-1),null)
  const pre=concert(hour+2700-5);assert.equal(pre.live,false);assert.equal(pre.start,hour+2700)
  const on=concert(hour+2700+30);assert.ok(on.live);assert.equal(on.start,hour+2700);assert.ok(on.line)
  assert.equal(concert(hour+2700+seconds),null)
  for(let t=hour+offset-lead;t<=hour+offset+seconds;t++)assert.ok(!elvaShow(t),'not over an Elva show')
  const forced=concert(hour+100,hour+90);assert.equal(forced.start,hour+90);assert.ok(forced.live)
})
test('her song has an intro, verse and chorus in turn, and a beat with her voice on it',()=>{
  assert.equal(section(0).voice,false);assert.equal(section(2).name,'verse');assert.equal(section(10).name,'chorus');assert.equal(section(18).name,'verse')
  const bar=n=>Array.from({length:16},(_,k)=>concertBeat(n*16+k)).flat()
  assert.ok(bar(0).some(e=>e.v==='kick'));assert.ok(!bar(0).some(e=>e.v==='voice'))
  assert.ok(bar(4).some(e=>e.v==='voice'&&e.n>60&&e.n<80))
  assert.deepEqual(concertBeat(-1),[])
  assert.ok(Math.abs(stepSeconds*16-4*60/artist.bpm)<1e-9)
})
test('the roaming singer plays three times an hour, two minutes each, in one slot and never twice in a row in a town',()=>{
  for(const t of towns){const s=spot(t),st=stops.find(o=>o.name===t);assert.ok(s,t);assert.ok(Math.hypot(s.x-st.x,s.z-st.z)<9)}
  let shows=0,prev=null
  for(let k=hour/roamSlot;k<hour/roamSlot+3*24;k++){
    const start=roamStart(k)
    assert.ok(start>=k*roamSlot&&start+roamSeconds<=(k+1)*roamSlot,'inside its slot')
    if(prev!=null)assert.notEqual(townOf(k),prev);prev=townOf(k)
    const r=roaming(start+10);assert.equal(r.town,towns[townOf(k)]);assert.equal(r.start,start);assert.equal(r.into,10)
    assert.equal(roaming(start-1)?.start===start,false);assert.equal(roaming(start+roamSeconds),null)
    shows++
  }
  assert.equal(shows/24,3)
  // Every town gets a turn over a day.
  const seen=new Set(Array.from({length:72},(_,i)=>townOf(hour/roamSlot+i)));assert.equal(seen.size,towns.length)
  // The same on every client: pure functions of the server time.
  assert.deepEqual(roaming(roamStart(hour/roamSlot)+50),roaming(roamStart(hour/roamSlot)+50))
  const n=nextRoam(hour);assert.ok(n.start>hour&&n.start<=hour+2*roamSlot);assert.equal(roaming(n.start+1).town,n.town)
  const f=roaming(hour+30,{town:'Elva',start:hour});assert.equal(f.town,'Elva');assert.equal(f.into,30)
})
test('his waltz is strummed and sung, heard within 30 m, and a tip of €1–5 needs the money',()=>{
  const bar=n=>Array.from({length:12},(_,k)=>roamBeat(n*12+k)).flat()
  assert.equal(bar(0).filter(e=>e.v==='pluck').length,3);assert.ok(bar(2).some(e=>e.v==='voice'));assert.ok(bar(10).some(e=>e.v==='whistle'))
  assert.equal(roamLine(0),'♪');assert.ok(roamLine(3*15/roamer.bpm*12).length>2)
  assert.ok(roamLevel(1)>.9);assert.ok(roamLevel(15)>0&&roamLevel(15)<roamLevel(5));assert.equal(roamLevel(hearing),0)
  assert.deepEqual([tip(10,3).ok,tip(10,3).money,tip(10,9).amount,tip(10,0).amount],[true,7,5,1])
  assert.equal(tip(2,3).ok,false);assert.equal(tip(2,3).money,2)
})
test('the music volume is a whole percent from 0 to 100, 100 by default',()=>{
  assert.deepEqual([knownVolume(null),knownVolume('x'),knownVolume(-5),knownVolume(140),knownVolume('42.4')],[100,100,0,100,42])
  setVolume(0);assert.equal(musicVolume(),0);setVolume(100);assert.equal(musicVolume(),1)
})
