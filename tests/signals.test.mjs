// B1190 (M123): reactive traffic lights and junctions (signals-rules.js, with jams-rules.js stopLines).
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {splitFor,night,plan,cycleOf,timing,walkOf,headPhase,besidePhase,onRoad,kerb,runs,runsRed,seedOf,RUN_WINDOW,turnOf,leftGo,
  arrival,oncoming,rightYield,giveWay,sirenClaims,sirenBoxes,crossed,redTicket,COOLDOWN,RED,flashOn,MIN_SPLIT,MAX_SPLIT,GAP,LEFT_MOST,WALK_END} from '../public/signals-rules.js'
import {stopLines,light,CYCLE,AMBER,CLEAR,offsetOf} from '../public/jams-rules.js'
import {network} from '../public/traffic.js'
import {cityMinutes,cityEpoch} from '../public/clock.js'
import {crimes} from '../public/chase.js'
import {shove} from '../public/transit-yield.js'
import {clearance} from '../public/spacing.js'

const h=(hh,mm=0)=>hh*60+mm
const fixed=m=>()=>m
// Pärnu mnt north-south through (0,0), a side street from the west, a one-way out to the east (as jams.test.mjs).
const main={line:[[0,-200],[0,0],[0,200]],width:14,lanes:4,name:'Pärnu mnt',noise:72}
const west={line:[[-150,0],[0,0]],width:7,name:'Tatari',noise:66}
const out={line:[[0,0],[150,0]],width:7,oneway:true,name:'Väike',noise:66}
const [junction]=stopLines(network([main,west,out]))

test('the split follows the rush: side roads longer in the morning, the main road in the evening, B1192 at noon',()=>{
  assert.equal(splitFor(h(12),'main','street'),.6)
  assert.equal(splitFor(h(12),'arterial','street'),.55)
  const am=splitFor(h(8,15),'main','street'),pm=splitFor(h(17,30),'main','street')
  assert.ok(am<.5&&1-am>1-splitFor(h(12)),'side green longer at its rush: '+am)
  assert.ok(pm>.7&&pm<=MAX_SPLIT,'main longer in the evening: '+pm)
  // An arterial side road feeds more than a street; the weekend rush moves it less.
  assert.ok(splitFor(h(8,15),'main','arterial')<am)
  assert.ok(Math.abs(splitFor(h(8,15),'main','street',true)-.6)<Math.abs(am-.6))
  for(let m=0;m<1440;m+=5)for(const lead of ['main','arterial'])for(const c of ['main','arterial','street']){
    const s=splitFor(m,lead,c);assert.ok(s>=MIN_SPLIT&&s<=MAX_SPLIT)
  }
})

test('the lights flash from 23:00 to 5:00, every cycle keeps one plan, chosen from the minutes it began at',()=>{
  for(const [m,on] of [[h(23),true],[h(2),true],[h(4,59),true],[h(5),false],[h(12),false],[h(22,59),false]])assert.equal(night(m),on,String(m))
  const minutesAt=t=>cityMinutes(t*1000,cityEpoch),offset=offsetOf('Pärnu mnt'),t0=cityEpoch/1000+1000
  // Within a cycle the plan stays, whatever second it is asked at.
  const {start}=cycleOf(t0,offset),a=plan(start+.01,offset,minutesAt),b=plan(start+CYCLE-.01,offset,minutesAt)
  assert.equal(a.k,b.k);assert.equal(a.split,b.split);assert.equal(a.minutes,b.minutes)
  // Two players with the shared clock agree: the plan depends only on t.
  assert.deepEqual(plan(t0,offset,minutesAt),plan(t0,offset,minutesAt))
  // 2:00 flashes, both phases; the lamp is on half of each second.
  const night2=plan(0,0,fixed(h(2)))
  assert.equal(night2.mode,'flash')
  assert.equal(timing(10,0,night2).state,'flash');assert.equal(timing(40,1,night2).state,'flash')
  assert.equal(flashOn(100.2),true);assert.equal(flashOn(100.7),false)
  assert.equal(walkOf(10,0,night2),'off')
})

test('timing agrees with B1192 light() at the fixed split, with into and left',()=>{
  const pl={mode:'normal',split:.6}
  for(let u=0;u<CYCLE;u+=.25)for(const ph of [0,1])assert.equal(timing(u,ph,pl).state,light(u,ph,0,.6),u+' '+ph)
  const first=.6*CYCLE
  assert.deepEqual(timing(0,0,pl),{state:'green',into:0,left:first-AMBER-CLEAR})
  const red0=timing(first-CLEAR+.5,0,pl);assert.equal(red0.state,'red');assert.ok(Math.abs(red0.into-.5)<1e-9)
  // Phase 1 is red from the end of its own amber of the cycle before.
  const red1=timing(1,1,pl);assert.equal(red1.state,'red');assert.ok(Math.abs(red1.into-(1+CLEAR))<1e-9&&Math.abs(red1.left-(first-1))<1e-9)
  const amber1=timing(CYCLE-CLEAR-1,1,pl);assert.equal(amber1.state,'amber');assert.ok(Math.abs(amber1.left-1)<1e-9)
})

test('walk heads: the crossing beside the road with green walks, not in its last seconds',()=>{
  const pl={mode:'normal',split:.6},first=.6*CYCLE
  assert.equal(walkOf(1,0,pl),'walk');assert.equal(walkOf(1,1,pl),'stop')
  assert.equal(walkOf(first-AMBER-CLEAR-WALK_END+.1,0,pl),'stop')
  assert.equal(walkOf(first+1,1,pl),'walk')
  // The head on a side arm (phase 1) shows the main road's walk.
  assert.equal(headPhase(1),0);assert.equal(headPhase(0),1)
  assert.equal(junction.walks.length,8,"a pair on each of the four arms, the one-way out too")
  // Each head stands off the carriageway and faces across its arm.
  for(const w of junction.walks)assert.ok(!onRoad(junction,w.x,w.z),JSON.stringify(w))
})

test('a walker waits at the kerb on red, steps out on green, and never stops halfway',()=>{
  const s=junction,pl={mode:'normal',split:.6}
  // Walking north along the west side of Pärnu mnt (x = -7.65), over the mouth of the side street from the west.
  assert.equal(besidePhase(0,-1,s.axis),0)
  const atKerb=[-7.65,4.6],onIt=[-7.65,3]
  assert.ok(!onRoad(s,...atKerb)&&onRoad(s,...onIt))
  assert.equal(kerb(s,...atKerb,...onIt,40,pl),true,'red for the main road: wait')
  assert.equal(kerb(s,...atKerb,...onIt,5,pl),false,'green for the main road: walk')
  assert.equal(kerb(s,...onIt,-7.65,1,40,pl),false,'on the road: go on')
  // Crossing Pärnu mnt itself (walking east) goes with the side road's green.
  assert.equal(kerb(s,-8,-9,-6.5,-9,first(pl)+2,pl),false)
  assert.equal(kerb(s,-8,-9,-6.5,-9,5,pl),true)
  // At night nobody waits.
  assert.equal(kerb(s,...atKerb,...onIt,40,{mode:'flash',split:.6}),false)
  function first(p){return p.split*CYCLE}
})

test('about 3 % run a red, only one that has just turned',()=>{
  let n=0
  for(let seed=0;seed<20000;seed++)if(runsRed(seed))n++
  assert.ok(n/20000>.02&&n/20000<.04,String(n/20000))
  assert.equal(seedOf('300,-600,42'),42)
  const amber={state:'amber',into:1,left:2},early={state:'red',into:.5,left:20},late={state:'red',into:RUN_WINDOW+.1,left:20}
  assert.equal(runs(true,amber,20,7),true,'reaches it 2.9 s on, 0.9 s into the red')
  assert.equal(runs(true,amber,30,7),false,'too far: it would cross 2.3 s into the red')
  assert.equal(runs(true,early,6,7),true)
  assert.equal(runs(true,late,2,7),false)
  assert.equal(runs(false,early,6,7),false)
  assert.equal(runs(true,early,6,1),false,'not from a crawl')
})

test('left turns wait in the box for a 4 s gap, right turns for the walkers',()=>{
  assert.equal(turnOf(0,.6),'left');assert.equal(turnOf(0,-.6),'right');assert.equal(turnOf(3.1,-3.1),'straight')
  assert.equal(leftGo([2.5],'green',1),false)
  assert.equal(leftGo([GAP+.1,9],'green',1),true)
  assert.equal(leftGo([],'green',0),true)
  assert.equal(leftGo([1],'amber',1),true,'clears the junction on amber')
  assert.equal(leftGo([1],'green',LEFT_MOST),true)
  // Oncoming: 28 m south of the node going north at 7 m/s arrives in 4 s.
  assert.ok(Math.abs(arrival(0,28,0,7,0,0)-4)<1e-9)
  assert.equal(arrival(0,-5,0,7,0,0),Infinity,'already past');assert.equal(arrival(0,28,0,.5,0,0),Infinity)
  assert.equal(oncoming(0,Math.PI),true);assert.equal(oncoming(0,Math.PI/2),false)
  // A car facing west (yaw π/2) with a walker 5 m ahead on its crossing waits; one 2 m behind it does not hold it.
  assert.equal(rightYield(0,0,Math.PI/2,[{x:-5,z:.5}]),true)
  assert.equal(rightYield(0,0,Math.PI/2,[{x:2,z:0}]),false)
})

test('at night the side road gives way to a main road car coming',()=>{
  const s=junction
  assert.equal(giveWay(s,[{x:0,z:25,yaw:0,speed:7}]),true)
  assert.equal(giveWay(s,[{x:0,z:-25,yaw:0,speed:7}]),false,'gone past')
  assert.equal(giveWay(s,[{x:-25,z:0,yaw:-Math.PI/2,speed:7}]),false,'a side road car')
  assert.equal(giveWay(s,[{x:0,z:60,yaw:0,speed:7}]),false)
})

test('a siren claims the road ahead: cars in it are shoved aside, crossing cars wait, it runs red itself',()=>{
  const pieces=sirenClaims(0,0,0,0),boxes=sirenBoxes(pieces)
  assert.ok(pieces.length>=8&&pieces.every(q=>q.z<0&&q.claim&&q.hard))
  // A car standing at a red 15 m ahead in the same lane pulls aside.
  const off=shove(boxes,0,-15,0)
  assert.ok(off&&Math.abs(off.x)>1,JSON.stringify(off))
  // A car crossing from the east, heading west, stops before the claim; one beside it is not held by it.
  assert.ok(clearance({x:6,y:0,z:-12},Math.PI/2,false,pieces)<3)
  assert.equal(clearance({x:3,y:0,z:-12},0,false,pieces),Infinity)
  // The chase car is not ticked by the traffic (road-art.js returns on car.pursuit), so no stop line holds it.
  assert.match(readFileSync(new URL('../public/road-art.js',import.meta.url),'utf8'),/if\(car\.pursuit\|\|car\.stolen\)\{if\(wheels4\)wheels4\.on=false;return\}/)
})

test('the player who crosses a stop line at red in front of police gets the speeding star',()=>{
  const arm=junction.arms.find(a=>a.phase===1),line=arm.line
  assert.ok(line,'the west arm has its line')
  // Coming from the west in the right (south) lane: x grows across the line.
  const a={x:line.x-1,z:line.z+1.8},b={x:line.x+1,z:line.z+1.8}
  assert.equal(crossed(a,b,line),true)
  assert.equal(crossed(b,a,line),false,'the way out')
  assert.equal(crossed({x:a.x,z:line.z-6},{x:b.x,z:line.z-6},line),false,'not in its lanes')
  assert.deepEqual(redTicket({wanted:0,crime:''},'red',100,true),{wanted:10,crime:RED,last:100})
  assert.equal(RED,crimes.redLight)
  assert.equal(redTicket({wanted:0,crime:''},'amber',100,true),null)
  assert.equal(redTicket({wanted:0,crime:''},'red',100,false),null)
  assert.equal(redTicket({wanted:0,crime:'',last:90},'red',100,true),null)
  assert.ok(redTicket({wanted:0,crime:'',last:100-COOLDOWN},'red',100,true))
  assert.deepEqual(redTicket({wanted:25,crime:crimes.theft},'red',1,true),{wanted:25,crime:crimes.theft,last:1})
})

test('wired: jams.js runs lights() from the shared clock, the walkers wait in road-art.js, city.js hands in the boxes',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  assert.match(read('jams.js'),/lights\(tiles,time,obstacles,boxes,minutesAt,weekend,about\)/)
  assert.match(read('jams.js'),/cityMinutes\(t\*1000,net\?\.epoch\)/)
  assert.match(read('road-art.js'),/rec\.kerb&&!rec\.talking&&!still&&last!==null\)\{?held\+=time-last/) // B1176 takes a habit's stop off it
  assert.match(read('city.js'),/jams\(tiles,time,x,z,obstacles,watched,boxes,here\)/)
  assert.match(read('features.js'),/import '\.\/signals-play\.js'/)
})

test('B1982: timing written into an object that is there says the same as a new one',()=>{
  const out={state:'',into:.5,left:.5}
  for(const pl of [{mode:'normal',split:.6},{mode:'normal',split:.35},{mode:'flash',split:.5}])for(let u=0;u<CYCLE;u+=.37)for(const ph of [0,1]){
    assert.equal(timing(u,ph,pl,CYCLE,out),out);assert.deepEqual(out,timing(u,ph,pl))
  }
})
