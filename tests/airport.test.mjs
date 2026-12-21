// B1395: the airliners' timetable, the airfield and the plane the player flies. B1575: Tallinn's own week of flights.
import test from 'node:test'
import assert from 'node:assert/strict'
import {traffic,parked,flights,plan,tips,airside,paved,runway,onRunway,runwayFor,airway,heading08} from '../public/airport-rules.js'
import {fleet,places,bearing,board,minute,midnight,daySeconds,perMinute,weekdayOf,cityDay} from '../public/flights-rules.js'
import {hangar,craft,stepPlane,canLeave,plane,run} from '../public/plane-rules.js'
import {pads,validHeli} from '../public/heli-rules.js'
import {validState} from '../server/state.mjs'

const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const gap=(a,b)=>Math.min(...tips(a).flatMap(q=>tips(b).map(u=>Math.hypot(q[0]-u[0],q[1]-u[1]))))
// Monday 5 January 2026 in the city's days (day 0, 1 January, was a Thursday).
const monday=4,week=midnight(monday)
test('the timetable: real places, Kyiv closed, trips that fit, the city clock and its weekdays',()=>{
  assert.equal(weekdayOf(monday),1);assert.equal(cityDay(midnight(monday)+1),monday);assert.equal(daySeconds,2700)
  assert.ok(!('Kiiev' in places)&&!('Kyiv' in places))
  // Bearings from Tallinn, rounded: Helsinki due north, Riga south-south-west, Stockholm west.
  assert.ok(Math.abs(bearing('Helsingi')-4)<3&&Math.abs(bearing('Riia')-191)<3&&Math.abs(bearing('Stockholm')-277)<3&&Math.abs(bearing('Istanbul')-171)<3)
  assert.equal(flights.length,6);assert.ok(new Set(fleet.map(f=>f.name)).size>=5)
  for(const f of fleet)for(const [days,off,place,back] of f.trips){
    assert.ok(/^[1-7]+$/.test(days)&&places[place],place)
    assert.ok(minute(back)-minute(off)>=2*places[place][2]+30,place+' '+off+' '+back)
  }
  for(let w=1;w<=7;w++){
    const b=board(w);assert.ok(b.length>=18,'flights on '+w)
    // A plane's trips on a day follow one another.
    for(const f of fleet.map((_,i)=>b.filter(e=>e.stand===i)))for(let i=1;i<f.length;i++)assert.ok(f[i].minute>f[i-1].minute)
  }
  assert.equal(runwayFor('Helsingi','out'),'08');assert.equal(runwayFor('Stockholm','out'),'26');assert.equal(runwayFor('Riia','out'),'26')
  for(const p of Object.keys(places))assert.equal(runwayFor(p,'in'),'26')
})
test('flights go roughly on time, and every take-off and landing of the week happens',()=>{
  const late=[]
  for(let w=1;w<=7;w++){
    const trips=plan(w);assert.equal(trips.length*2,board(w).length)
    for(const q of trips){
      // Out a plane leaves its stand after the one before it is back, and is back after it has gone.
      late.push((q.out.start+q.out.wait-q.out.wish)/perMinute,(q.in.start-q.in.wish)/perMinute)
      assert.ok(q.in.start>=q.out.start+q.out.run.time+q.out.wait,q.place)
    }
  }
  // City minutes late: like a tower, the rules hold a plane at the gate, short of taxiway A or in the air until the way
  // is clear. Never early.
  assert.ok(late.every(m=>m>=0&&m<90),'late '+Math.max(...late))
  assert.ok(late.reduce((a,b)=>a+b)/late.length<25,'on average')
})
test('no two planes come close, only one uses the runway, and wheels stay on the tarmac',()=>{
  for(let t=week-600;t<week+7*daySeconds;t+=2){
    const list=traffic(t)
    assert.ok(list.filter(onRunway).length<=1,'runway '+t)
    assert.equal(new Set(list.map(q=>q.id)).size,list.length,'one plane in one place '+t)
    for(const q of list){
      if(q.alt<.1)assert.ok(paved(q.x,q.z),q.name+' '+q.doing+' '+t+' '+q.x+','+q.z)
      for(const o of [...list,...parked])if(o!==q&&Math.abs(o.alt-q.alt)<30&&Math.hypot(o.x-q.x,o.z-q.z)<60)assert.ok(gap(q,o)>3,q.name+' '+q.doing+' × '+o.name+' '+o.doing+' '+t)
    }
  }
  for(const q of parked)assert.ok(airside(q.x,q.z),q.id)
})
test('a plane moves, climbs and turns smoothly, also over midnight',()=>{
  const from=week+daySeconds-1500
  let before=new Map(traffic(from-.5).map(q=>[q.id,q]))
  for(let t=from;t<=from+daySeconds+200;t+=.5){
    const now=new Map(traffic(t).map(q=>[q.id,q]))
    for(const [id,q] of now){
      const o=before.get(id);if(!o)continue
      const went=Math.hypot(q.x-o.x,q.z-o.z)
      assert.ok(Math.abs(went-(q.speed+o.speed)/4)<.8,q.doing+' '+t+' went '+went+' at '+q.speed)
      assert.ok(Math.abs(q.alt-o.alt)<6.5,q.doing+' '+t);assert.ok(turned(q.a,o.a)<.16,q.doing+' spins '+t);assert.ok(Math.abs(q.pitch-o.pitch)<.06,q.doing+' '+t+' pitch')
    }
    before=now
  }
})
test('everyone sees the same planes; they leave towards where they fly and come in from there',()=>{
  assert.deepEqual(traffic(week+777),traffic(week+777));assert.deepEqual(traffic(week+50).map(q=>q.id),traffic(week+50+7*daySeconds).map(q=>q.id))
  const seen=new Set(),centre=[(runway[0]+runway[2])/2,(runway[1]+runway[3])/2],from=([x,z])=>(Math.atan2(x-centre[0],-(z-centre[1]))*180/Math.PI+360)%360
  const off=(a,b)=>Math.abs((a-b+540)%360-180),last=new Map(),first=new Map()
  for(let t=week;t<week+daySeconds;t+=1)for(const q of traffic(t)){
    seen.add(q.doing)
    if(q.way==='out'&&q.alt>0)last.set(q.place+q.id,q)
    if(q.way==='in'&&!first.has(q.place+q.id))first.set(q.place+q.id,q.doing==='maandub'?q:null)
  }
  for(const what of ['väravas','lükatakse välja','käivitab mootorid','ruleerib rajale','rajal','tõuseb õhku','maandub','ruleerib väravasse'])assert.ok(seen.has(what),what)
  const heads=q=>(-q.a*180/Math.PI+720)%360
  assert.ok(last.size>=8&&first.size>=8)
  for(const q of last.values()){
    assert.ok(off(heads(q),bearing(q.place))<10,q.place+' flies towards it')
    assert.ok(Math.hypot(q.x-centre[0],q.z-centre[1])>5000&&q.alt>400,q.place+' gone far and high')
    assert.ok(off(from([q.x,q.z]),bearing(q.place))<35,q.place+' leaves towards it '+from([q.x,q.z]))
  }
  for(const q of [...first.values()].filter(Boolean)){
    assert.ok(off(heads(q),bearing(q.place)+180)<15,q.place+' flies from there')
    assert.ok(Math.hypot(q.x-centre[0],q.z-centre[1])>6000&&q.alt>400,q.place+' comes from far and high')
    assert.ok(off(from([q.x,q.z]),bearing(q.place))<60,q.place+' comes from its side '+from([q.x,q.z]))
  }
  // A turn eases in and out and ends on the new bearing.
  const w=airway(0,0,0,Math.PI/2,1000,2000),[x,z]=w.line.at(-1),[u,v]=w.line.at(-2)
  assert.ok(Math.abs(Math.atan2(x-u,-(z-v))-Math.PI/2)<.01&&w.bends[0]===0&&w.bends.at(-1)===0&&Math.max(...w.bends)<=1/1800+1e-9)
  assert.ok(Math.abs(heading08*180/Math.PI-90)<2)
})
const open=[()=>0,()=>false],fly=(h,input,seconds,...world)=>{let last='';for(let i=0;i<seconds*60;i++){last=stepPlane(h,input,1/60,...world.length?world:open)||last;if(last==='crash')break}return last}
test('the little plane starts from a short run, flies level and lands softly with the nose down',()=>{
  assert.ok(run()<90,'run '+run())
  const h=craft({x:0,z:0,y:0,a:0})
  fly(h,{rise:1},3);assert.ok(h.landed,'no lift without speed')
  fly(h,{gas:1},5);assert.equal(fly(h,{gas:1,rise:1},3),'lift');assert.ok(h.y>8&&h.z<-60)
  fly(h,{},4);const y=h.y;fly(h,{},5);assert.ok(Math.abs(h.y-y)<2,'level');assert.ok(h.speed>35)
  const a=h.a;fly(h,{turn:1},2);assert.ok(h.a>a+.6&&h.roll>.5);fly(h,{},2);assert.ok(Math.abs(h.roll)<.05)
  fly(h,{gas:-1},1.6);assert.equal(fly(h,{rise:-1},14),'land');assert.ok(h.landed);fly(h,{gas:-1},6);assert.ok(canLeave(h))
  fly(h,{gas:1},9);fly(h,{gas:1,rise:1},30);assert.ok(h.y<=plane.ceiling+2)
})
test('it stalls when too slow, and walls, water and a low wing wreck it',()=>{
  const up=more=>({...craft({x:0,z:0,y:0,a:0}),y:60,landed:false,speed:30,...more})
  assert.equal(fly(up({speed:12}),{},12),'crash')
  assert.equal(fly(up(),{gas:1},4,()=>0,(x,y,z)=>z<-40),'crash')
  assert.equal(fly(up({y:6}),{rise:-1},5,()=>0,()=>false,()=>true),'crash')
  assert.equal(fly(up({y:.2,roll:.7}),{turn:1,rise:-1},2),'crash')
  const slow={...craft({x:0,z:0}),speed:4,power:.1};assert.equal(stepPlane(slow,{},1/60,()=>0,()=>true),'bump');assert.equal(slow.speed,0)
})
test('the server knows the second helicopter and the plane, and a pilot of it banks further',()=>{
  for(const key of ['heli','heli2','plane','plane2']){ // B1572: plane2 is the jet at Ämari
    assert.ok(validState('city',{[key]:{...hangar,y:0,owner:3}}),key);assert.ok(!validState('city',{[key]:{...hangar,y:NaN}}),key)
  }
  assert.deepEqual(validHeli({s:.5,p:.1,r:.8,k:1}),{s:.5,p:.1,r:.8,k:1});assert.deepEqual(validHeli({s:.5,p:.1,r:.8,k:2}),{s:.5,p:.1,r:.8,k:2});assert.deepEqual(validHeli({s:.5,p:.1,r:.8,k:3}),{s:.5,p:.1,r:.5,k:3}) // B1653: k 3 is the jetpack, which leans as the copter
  assert.equal(new Set(pads.map(q=>q.key)).size,pads.length)
  // The plane and the helicopter at the airport stand clear of the airliners that come and go.
  for(let t=week;t<week+daySeconds;t+=5)for(const q of traffic(t))if(q.alt<20)for(const at of [hangar,pads[1]])assert.ok(tips(q).every(([x,z])=>Math.hypot(x-at.x,z-at.z)>11),q.name+' '+t)
})
