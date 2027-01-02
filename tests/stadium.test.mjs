import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stadium,outer,pitch,inside,onPitch,replaced,edge,stands,gate,gateOut,gateIn,fences,fenceHigh,deck,crowd,crowdArea,
  standPoint,rakeAt,evening,concertOn,nextShow,showSeconds,doorsAt,startsAt,songs,songSeconds,songAt,section,beat,stepOf,
  lineOf,level,hear,stageMiddle,buy,price,through,status,band,name} from '../public/stadium-rules.js'
import {regulars,playing,when} from '../public/concert-calendar.js'
import {cityEpoch,cityMinutes,dayMs} from '../public/clock.js'
import {mantle} from '../public/climb-rules.js'

// Server milliseconds when the city clock shows h:m on city day `day`.
const at=(h,m=0,day=5)=>cityEpoch+day*dayMs+((h*60+m-720+1440)%1440)*dayMs/1440
const world=([u,v])=>stadium.world(u,v)

test('the stadium sits on the OSM grandstand at Lilleküla and replaces the generic house there',()=>{
  // A. Le Coq Arena's pitch is about 72 by 122 m with its run-off, turned 15° off north.
  const l=pitch.slice(0,-1).map(([x,z])=>stadium.local(x,z))
  assert.ok(l.every(q=>Math.abs(q.x)<41&&Math.abs(q.z)<62),'pitch in the frame')
  assert.ok(inside(stadium.x,stadium.z)&&onPitch(stadium.x,stadium.z))
  assert.equal(outer[0].join(),outer.at(-1).join())
  // The grandstand ring (its box middle is on the pitch) gives way; the service huts south of it do not.
  assert.ok(replaced(outer))
  assert.ok(!replaced([[-87.4,2025.8],[-87.3,2021.6],[-93.8,2021.5],[-93.9,2025.6],[-87.4,2025.8]]))
  assert.ok(!replaced([[0,0],[10,0],[10,10],[0,10],[0,0]]))
  assert.ok(edge(stadium.x,stadium.z)>30&&edge(...outer[3])<1e-9)
})

test('the stage, the stands, the gate and the crowd are inside the stadium footprint',()=>{
  for(const [u,v] of [[deck.u0,deck.v0],[deck.u1,deck.v0],[deck.u0,deck.v1],[deck.u1,deck.v1]]){
    const q=world([u,v]);assert.ok(inside(q.x,q.z),'stage corner '+u+','+v)
  }
  const deckMiddle=world([0,(deck.v0+deck.v1)/2]);assert.ok(onPitch(deckMiddle.x,deckMiddle.z),'the stage stands on the pitch')
  for(const st of stands)for(const r of [0,1])for(const s of [0,1]){
    const q=standPoint(st,r,s),w=world([q.u,q.v])
    assert.ok(edge(w.x,w.z)<4||inside(w.x,w.z),st.id+' corner '+r+','+s)
    assert.equal(rakeAt(st,q.u,q.v),q.y)
  }
  assert.equal(rakeAt(stands[0],0,0),null)
  // The gate's outer mouth is outside the wall, the inner one on the pitch side.
  assert.ok(!inside(gateOut.x,gateOut.z)&&edge(gateOut.x,gateOut.z)<6)
  assert.ok(inside(gateIn.x,gateIn.z))
  // The corner fences are low enough to pull oneself over.
  assert.ok(fenceHigh<=mantle.high&&fences.length===6)
  for(const ends of fences)for(const e of ends){const q=world(e);assert.ok(edge(q.x,q.z)<10,'fence end on the wall')}
  const people=crowd()
  assert.ok(people.length>1200)
  for(const q of people){const w=world([q.u,q.v]);assert.ok(inside(w.x,w.z),'everyone inside')}
  const floor=people.filter(q=>!q.stand)
  assert.ok(floor.every(q=>{const w=world([q.u,q.v]);return onPitch(w.x,w.z)&&q.v<deck.v0&&q.v>=crowdArea.v0}),'the floor crowd on the pitch, in front of the stage')
  assert.ok(floor.filter(q=>q.v>0).length>floor.length*.6,'thickest towards the stage')
  assert.ok(!people.some(q=>q.stand==='south'),'nobody behind the stage')
  assert.ok(!people.some(q=>q.stand==='east'&&Math.abs(q.v-gate.v)<gate.wide/2&&q.y<gate.high),'nobody in the tunnel')
  assert.deepEqual(crowd().slice(0,5),people.slice(0,5),'the same crowd on every client')
})

test('NOEP plays every city evening 20–24, the doors open at 19, nothing at other hours',()=>{
  assert.equal(showSeconds,450) // four city hours of a 45-minute day
  for(const [h,m,phase] of [[12,0,null],[18,59,null],[19,0,'doors'],[19,45,'doors'],[20,0,'live'],[21,30,'live'],[23,59,'live'],[0,0,null],[3,0,null]]){
    const ms=at(h,m),e=evening(ms)
    assert.equal(e?.phase??null,phase,h+':'+m)
    assert.equal(concertOn(ms),phase==='live',h+':'+m)
  }
  // The show's start is 20:00 of that evening, the same seen from any moment of it.
  const start=evening(at(20)).start
  assert.ok(Math.abs(start*1000-at(20))<1)
  for(const [h,m] of [[19,10],[21,0],[23,30]])assert.ok(Math.abs(evening(at(h,m)).start-start)<1e-6)
  assert.ok(Math.abs(evening(at(22)).into-225)<1e-6)
  // The next one: tonight's at 18:00, the one on stage while it plays, tomorrow's after midnight.
  assert.ok(Math.abs(nextShow(at(18))-at(20))<1)
  assert.ok(Math.abs(nextShow(at(21))-at(20))<1)
  assert.ok(Math.abs(nextShow(at(0,30))-at(20,0,6))<1)
  // A test start is live for one show whatever the clock.
  const t=at(12)/1000
  assert.equal(evening(at(12),cityEpoch,t-10).phase,'live')
  assert.equal(evening(at(12),cityEpoch,t+30).phase,'doors')
  assert.equal(evening(at(12),cityEpoch,t-showSeconds-1),null)
  assert.ok(cityMinutes(at(20))>=startsAt-1e-6&&doorsAt<startsAt)
})

test('three made-up songs fill the show; the words and the beat follow the sections',()=>{
  assert.equal(songs.length*songSeconds,showSeconds)
  const e=evening(at(20))
  assert.equal(songAt(e).i,0);assert.equal(songAt({...e,into:songSeconds+1}).i,1);assert.equal(songAt({...e,into:showSeconds-1}).i,2)
  assert.equal(songAt({...e,phase:'doors'}),null)
  for(const song of songs){
    assert.equal(section(song,0).name,'intro');assert.equal(section(song,4).name,'verse');assert.equal(section(song,12).name,'chorus')
    assert.equal(section(song,12).line,song.chorus[0]);assert.equal(section(song,4).line,song.verse[0])
    const bars=Math.floor(songSeconds/(stepOf(song)*16))
    assert.equal(section(song,bars-1).name,'end');assert.equal(section(song,bars-2).voice,false)
    // Drums and bass every bar of a verse and a chorus, the voice only where there are words.
    for(const bar of [4,12]){
      const steps=Array.from({length:16},(_,k)=>beat(song,bar*16+k)).flat()
      for(const v of ['kick','snare','hat','bass','pluck','voice'])assert.ok(steps.some(x=>x.v===v),song.title+' bar '+bar+' '+v)
    }
    assert.ok(!Array.from({length:16},(_,k)=>beat(song,k)).flat().some(x=>x.v==='voice'),'no voice in the intro')
    assert.deepEqual(beat(song,-1),[])
  }
  assert.equal(lineOf(null),'')
})

test('the music is loud inside, loudest at the stage, and fades away outside',()=>{
  const stage=level(stageMiddle.x,stageMiddle.z),pitchMiddle=level(stadium.x,stadium.z),door=level(gateOut.x,gateOut.z)
  assert.equal(stage,1)
  assert.ok(pitchMiddle<stage&&pitchMiddle>=.65)
  // Inside anywhere is louder than just outside the wall.
  assert.ok(level(gateIn.x,gateIn.z)>door)
  assert.ok(door>.3&&door<=.4)
  let last=Infinity
  for(const d of [5,40,100,200,250]){
    const q={x:gateOut.x+d*Math.cos(stadium.a),z:gateOut.z-d*Math.sin(stadium.a)},l=level(q.x,q.z)
    assert.ok(l<last,'fades at '+d);last=l
  }
  assert.equal(level(gateOut.x+hear+80,gateOut.z),0)
})

test('a ticket costs €25 from the purse, opens the gate for the evening only',()=>{
  const r=buy(40,1000,null)
  assert.deepEqual([r.ok,r.money,r.key],[true,40-price,1000])
  assert.equal(buy(24,1000,null).ok,false);assert.equal(buy(24,1000,null).money,24)
  assert.equal(buy(100,1000,1000).ok,false)
  assert.equal(buy(100,2000,1000).ok,true,'a new evening needs a new ticket')
  const e=evening(at(20,30))
  assert.ok(through(e,e.start));assert.ok(!through(e,e.start-2700));assert.ok(!through(e,null));assert.ok(!through(null,e.start))
})

test('the map and the concert list say what is on',()=>{
  const clock=s=>new Date(s*1000).toISOString().slice(11,16)
  assert.match(status(null,at(12),clock),/^NOEP · iga linnaõhtu 20–24 · järgmine \d\d:\d\d$/)
  assert.match(status(evening(at(19,30)),at(19,30),clock),/väravad lahti · algab 1 min pärast/)
  assert.match(status(evening(at(20)),at(20),clock),/laval praegu · 8 min veel/)
  const noep=regulars.find(r=>r.id==='noep')
  assert.equal(noep.icon,'🎤');assert.equal(noep.who,band);assert.equal(noep.where,name)
  assert.equal(when(noep,at(21)),'käib praegu')
  assert.match(when(noep,at(12)),/^algab \d+ min pärast$/)
  assert.ok(playing(at(21)).some(r=>r.id==='noep'));assert.ok(!playing(at(12)).some(r=>r.id==='noep'))
  // Every regular concert answers on, open and next, and a performer may stand at several places in the list.
  for(const r of regulars){
    assert.equal(typeof r.on(at(21)),'boolean');assert.ok(r.next(at(21))>=at(21)-showSeconds*1000)
    assert.ok(Number.isFinite(r.x)&&Number.isFinite(r.z))
  }
  assert.equal(new Set(regulars.map(r=>r.id)).size,regulars.length)
})

test('B2432: the light beams are dark as built and whenever nobody is near',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(src('stadium-art.js'),/cone\.visible=false/);assert.match(src('stadium.js'),/if\(!near\)\{for\(const h of q\.heads\)h\.cone\.visible=false;for\(const h of q\.sky\)h\.cone\.visible=false/)
})
