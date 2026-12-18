// B1580: students on Pirogovi plats in Tartu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {voiceId} from '../public/voice-rules.js'
import {dayMs,cityEpoch} from '../public/clock.js'
import {foodOf} from '../public/foods.js'
import {spoken,collect} from '../tools/voice-lines.mjs'
import {square,bust,inside,world,along,front,steps,fountain,bushes,spots,most,students,bottles,lookOf,weekday,clock,crowd,
  night,lines,voiced,lineFor,speaker,song,falling,sickness,patrol,patrolEvery,refuge,where,beer,beerAgain,back,downFor,away}
  from '../public/piro-rules.js'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// A server time on city day d (0 = Thursday 1 January 2026) at city minutes m.
const at=(d,m)=>cityEpoch+d*dayMs+(m-720)*dayMs/1440

test('the square is Pirogovi plats in Tartu, the bust at its north-east end, south-west of Raekoja plats', () => {
  const [tx,tz]=project([26.7225,58.3780]) // Tartu centre
  assert.ok(dist(bust,{x:tx,z:tz})<500)
  assert.ok(inside(bust.x,bust.z),'the bust stands on the square')
  // The game's Tartu streets (server/cities.bin): Ülikooli runs past the east side, Raekoja plats lies to the north-east.
  const ulikooli={x:117507,z:114918},raekoda={x:117551,z:114867}
  assert.ok(dist(bust,ulikooli)<60&&dist(bust,raekoda)<110)
  assert.ok(bust.z>raekoda.z,'south of Raekoja plats (+z is south)')
  assert.ok(square.length>20)
})

test('steps, fountain, bushes and every place are on the square; the bust looks down it', () => {
  assert.ok(Math.abs(Math.hypot(along.x,along.z)-1)<1e-9)
  const fx=-Math.sin(front),fz=-Math.cos(front)
  assert.ok(fx*along.x+fz*along.z>.999,'a figure turned to front faces down the square')
  for(let k=1;k<steps.length;k++)assert.ok(steps[k][0]<steps[k-1][0]&&steps[k][1]>steps[k-1][1],'each step higher and narrower')
  assert.ok(inside(fountain.x,fountain.z))
  for(const b of bushes)assert.ok(inside(b.x,b.z))
  for(const s of spots){
    assert.ok(inside(s.x,s.z),JSON.stringify(s))
    assert.ok(dist(s,fountain)>fountain.r||s.h===fountain.rim)
  }
  // No two people in one place.
  for(let i=0;i<spots.length;i++)for(let j=i+1;j<spots.length;j++)assert.ok(dist(spots[i],spots[j])>.7,i+' '+j)
  // The first two, the day's couple, sit side by side on the steps.
  assert.equal(spots[0].pose,'sit');assert.equal(spots[1].pose,'sit');assert.ok(dist(spots[0],spots[1])<2)
  assert.equal(most,students.length)
})

test('the city weekday: 1 January 2026 was a Thursday, days run on round the week', () => {
  assert.equal(weekday(at(0,720)),4)
  assert.equal(weekday(at(1,720)),5)
  assert.equal(weekday(at(1,1439)),5)
  assert.equal(weekday(at(2,1)),6)
  assert.equal(weekday(at(4,600)),1)
  assert.equal(weekday(at(-1,720)),3)
  const c=clock(at(8,23*60))
  assert.equal(c.day,5);assert.ok(Math.abs(c.minutes-23*60)<1e-6)
})

test('most on Friday and Saturday nights, a couple in the daytime, none in the early morning', () => {
  assert.equal(crowd(5,23*60),most)
  assert.equal(crowd(6,22*60),most)
  assert.equal(crowd(6,2*60),most,'Friday night runs on into Saturday morning')
  assert.equal(crowd(7,2*60),most,'and Saturday night into Sunday')
  assert.ok(crowd(2,23*60)<crowd(5,23*60)&&crowd(2,23*60)>=4)
  assert.ok(crowd(4,23*60)>crowd(2,23*60),'Thursday is the students\' night')
  assert.equal(crowd(3,14*60),2);assert.equal(crowd(5,12*60),2)
  assert.equal(crowd(3,8*60),0)
  assert.ok(crowd(5,19*60)>crowd(3,19*60))
  assert.ok(night(23*60)&&night(2*60)&&!night(14*60))
})

test('made-up students with made-up bottles; a bummed bottle is a drink with a short boost', () => {
  assert.equal(new Set(students.map(s=>s.name)).size,students.length)
  assert.ok(students.some(s=>s.woman)&&students.some(s=>!s.woman))
  for(const s of students){assert.ok(bottles[s.bottle]);assert.equal(lookOf(s).model,s.woman?1:0)}
  for(const [i,b] of bottles.entries()){
    const f=foodOf('piro:'+i)
    assert.equal(f.name,b.name);assert.equal(f.drink,true);assert.ok(f.boost>0&&f.boost<=20);assert.equal(f.look,'beer')
  }
  assert.equal(foodOf('piro:99'),null);assert.equal(foodOf('piro:x'),null)
})

test('their lines: short spoken Estonian, each in a man\'s or a woman\'s voice, and listed for the voice clips', () => {
  for(const [k,list] of Object.entries(lines)){
    assert.ok(list.some(l=>l[0]==='m')&&list.some(l=>l[0]==='w'),k+' has lines for both')
    for(const [v,t] of list){assert.ok(v==='m'||v==='w');assert.ok(t.length<=60,t);assert.ok(spoken(t),t)}
  }
  assert.equal(new Set(voiced.map(l=>l.text)).size,voiced.length)
  const rows=new Map(collect().map(r=>[r.id,r]))
  for(const l of voiced){const r=rows.get(voiceId(l.text));assert.ok(r,l.text);assert.equal(r.voice,l.voice,l.text)}
  // A woman never gets a man's line.
  for(let n=0;n<20;n++){
    const t=lineFor(lines.chatter,n,'w');assert.equal(lines.chatter.find(l=>l[1]===t)[0],'w')
  }
})

test('one talks every few seconds; songs only at night with a crowd', () => {
  const s=speaker(1000,5);assert.ok(s.who>=0&&s.who<5)
  assert.equal(speaker(1000,0),null)
  let sung=0
  for(let t=0;t<4000;t+=1){const g=song(t,10,23*60);if(g){sung++;assert.ok(g.lead<10&&g.singers<=5)}}
  assert.ok(sung>0)
  for(let t=0;t<4000;t+=7){assert.equal(song(t,10,14*60),null);assert.equal(song(t,2,23*60),null)}
})

test('now and then a standing one falls over, and one goes to a bush to be sick and comes back', () => {
  let falls=0,sick=0
  for(let t=0;t<6000;t+=1){
    const f=falling(t,most)
    if(f){falls++;assert.equal(spots[f.who].pose,'stand')}
    const s=sickness(t,most)
    if(s){sick++;assert.ok(s.k>=0&&s.k<=1)}
  }
  assert.ok(falls>0&&sick>0)
  for(let t=0;t<3000;t+=1)assert.equal(falling(t,2),null,'the day\'s two sit, nobody falls')
  // Walking to the bush ends next to it, and back at the place.
  for(let t=0;t<6000;t+=.5){
    const s=sickness(t,most);if(!s||s.phase!=='sick')continue
    const w=where(s.who,t,most,23*60);if(patrol(t,most))continue
    assert.equal(w.pose,'sick');assert.ok(dist(w,bushes[s.bush])<1.5)
    break
  }
})

test('a patrol now and then: they run off, are gone while it passes and come back to their places', () => {
  let seen=null
  for(let t=0;t<patrolEvery*20&&!seen;t+=1){const c=patrol(t,most);if(c&&c.phase==='coming')seen=t}
  assert.ok(seen!=null)
  const c0=patrol(seen,most),start=seen-c0.at
  const flee=where(0,start+12,most,23*60),away=where(0,start+40,most,23*60),home=where(0,start+130,most,23*60)
  assert.equal(flee.pose,'run')
  assert.equal(away.pose,'gone');assert.ok(dist(away,spots[0])>30)
  assert.equal(home.pose,spots[0].pose);assert.deepEqual([home.x,home.z],[spots[0].x,spots[0].z])
  assert.ok(dist(refuge(3),spots[3])>30)
  // Not in the daytime with two on the steps.
  for(let t=0;t<patrolEvery*10;t+=5)assert.equal(patrol(t,2),null)
})

test('one beer per student every two minutes; up again after a while with nobody near', () => {
  assert.equal(beer(undefined,1000),true)
  assert.equal(beer(1000,1000+beerAgain*1000-1),false)
  assert.equal(beer(1000,1000+beerAgain*1000),true)
  assert.equal(back(downFor-1,away+5),false)
  assert.equal(back(downFor+1,away-5),false)
  assert.equal(back(downFor+1,away+5),true)
  assert.deepEqual(world(0,0),{x:+bust.x.toFixed(2),z:+bust.z.toFixed(2)})
})
