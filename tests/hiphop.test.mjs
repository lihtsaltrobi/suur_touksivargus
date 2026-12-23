import test from 'node:test'
import assert from 'node:assert/strict'
import {project,data} from '../server/geo.mjs'
import {spot} from '../public/venues.js'
import {inside,distance} from '../public/city.js'
import {stops} from '../public/rail.js'
import {manifest} from '../public/plugins/hiphop/index.js'
import {stage,marker,deck,acts,every,offset,actSeconds,showSeconds,lead,nextShow,show,beat,beatOf,line,tap,fresh,hype,verdict,resultText,calls,callText,calledAfar,clock,streak,most,costs} from '../public/plugins/hiphop/rules.js'
import {every as songEvery,song} from '../public/plugins/laulupidu/rules.js'

test('the stage stands on the grass of the Elva station square, off the roads and the station house',async()=>{
  const elva=stops.find(s=>s.name==='Elva'),at=spot(manifest.at)
  assert.equal(manifest.city,'Elva');assert.ok(manifest.icon)
  assert.ok(Math.hypot(at.x-marker.x,at.z-marker.z)<.02)
  assert.ok(Math.hypot(stage.x-elva.x,stage.z-elva.z)<120,'beside the station')
  // OSM way 1070841634, the grass north of the loop road, holds the middle of the deck.
  const [gx,gz]=project([26.42114,58.22445]);assert.ok(Math.hypot(stage.x-gx,stage.z-gz)<25)
  const t=await data('tile',Math.round(stage.x/300),Math.round(stage.z/300))
  const box=b=>({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity})
  for(const [u,v] of [[0,0],[-5,-2.5],[5,-2.5],[-5,2.5],[5,2.5],[-6.7,1.1],[6.7,1.1]]){
    const q=stage.world(u,v)
    for(const b of t.blocks)assert.ok(!inside(box(b),q.x,q.z,1),'stage in a building')
    for(const w of t.ways)if(w.width>=4)assert.ok(distance(w.line,q.x,q.z)>w.width/2+1,'stage on '+(w.name||'a road'))
    for(const l of t.rails)assert.ok(distance(l,q.x,q.z)>10,'stage on the railway')
  }
  // The crowd faces the deck: the marker is in front of it.
  const m=stage.local(marker.x,marker.z);assert.ok(m.z>deck.deep/2+3&&Math.abs(m.x)<1)
})
test('a show starts every quarter of an hour for everyone, between the song festivals',()=>{
  const hour=1797465600;assert.equal(hour%every,0)
  assert.equal(nextShow(hour),hour+offset);assert.equal(nextShow(hour+offset),hour+every+offset)
  assert.equal(show(hour+offset-lead-1),null);assert.equal(show(hour+offset-5).live,false)
  const s=show(hour+offset+1);assert.equal(s.i,0);assert.equal(s.act,acts[0]);assert.ok(Math.abs(s.into-1)<1e-9)
  assert.equal(show(hour+offset+actSeconds+2).act,acts[1]);assert.equal(show(hour+offset+showSeconds-1).act,acts.at(-1))
  assert.equal(show(hour+offset+showSeconds),null)
  // Laulupidu takes :00 and :30; no show of the hour touches it.
  assert.deepEqual([0,1,2,3].map(i=>nextShow(hour+i*every)-hour),[480,1380,2280,3180])
  for(let i=0;i<4;i++)for(const t of [hour+offset+i*every,hour+offset+i*every+showSeconds])assert.ok(t%songEvery>song.seconds+10&&t%songEvery<songEvery-lead)
  // A forced start (the test hook) runs the same way at any time.
  const f=show(hour+100,hour+90);assert.equal(f.start,hour+90);assert.ok(f.live)
  assert.ok(calls.every(c=>c<offset));assert.deepEqual([0,1,2,3].map(i=>calledAfar(hour+offset+i*every)),[true,false,false,false]);assert.match(callText(180),/3 min/);assert.match(callText(30),/30 s/)
  assert.match(clock(hour+offset),/^\d\d:08$/)
})
test('three invented acts with their own beat, words and crew',()=>{
  assert.equal(acts.length,3);assert.equal(new Set(acts.map(a=>a.name)).size,3)
  for(const a of acts){
    assert.ok(a.bpm>=80&&a.bpm<=110&&a.crew>=1&&a.lines.length>=4)
    for(const k of ['kick','snare','hat'])assert.equal(a[k].length,16)
    assert.ok(beat(a,0).some(e=>e.v==='kick'),'downbeat kick')
    assert.ok(Array.from({length:16},(_,i)=>beat(a,i)).flat().some(e=>e.v==='snare'),'a backbeat')
    const s={act:a,into:a.lines.length*8*60/a.bpm+.01,live:true};assert.equal(line(s),a.lines[0])
    assert.equal(beatOf({act:a,into:-3}),0)
  }
})
test('hands up count once a beat, only on the beat, and hype grows with the crowd',()=>{
  const s=fresh(),bpm=90,b=60/bpm
  assert.equal(tap(s,4*b+.05,bpm),true);assert.equal(tap(s,4*b+.1,bpm),false,'same beat twice')
  assert.equal(tap(s,5.5*b,bpm),false,'off beat');assert.equal(tap(s,-.01,bpm),false,'before the act')
  assert.equal(tap(s,6*b-.05,bpm),true);assert.deepEqual([s.miss,s.row],[3,1])
  assert.equal(hype(0,3),0);assert.equal(hype(1e6,1),100);assert.ok(hype(20,1)>hype(20,2))
  assert.ok(hype(40,2)>hype(20,1),'two players keeping time beat one')
  assert.equal(hype(35,1),50)
  assert.equal(verdict(90),'Elva põleb!');assert.equal(verdict(0),'Vaikne publik')
  assert.match(resultText(64,2),/hype 64 % · Elva kõigub · rahvast 2/)
})

test('B968: a row of good beats counts double, a miss breaks it and costs hype, and hammering F ends at nothing',()=>{
  const bpm=88,b=60/bpm,good=fresh()
  for(let n=0;n<streak+4;n++)assert.ok(tap(good,n*b,bpm))
  assert.equal(good.points,streak-1+2*5)
  const had=good.points;assert.equal(tap(good,20.5*b,bpm),false);assert.deepEqual([good.points,good.row],[had-costs,0])
  assert.ok(tap(good,21*b,bpm));assert.equal(good.points,had-costs+1)
  for(const rate of [5,8,12,20]){ // presses a second, from full hype
    const s={...fresh(),points:most};for(let t=0;t<40;t+=1/rate)tap(s,t,bpm)
    assert.ok(s.points<=3,rate+' a second leaves '+s.points)
  }
  const s=fresh();for(let n=0;n<200;n++)tap(s,n*b,bpm);assert.equal(s.points,most);assert.equal(hype(s.points,1),100)
})
