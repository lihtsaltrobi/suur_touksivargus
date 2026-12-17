// B1395: the airliners' timetable, the airfield and the plane the player flies.
import test from 'node:test'
import assert from 'node:assert/strict'
import {traffic,parked,flights,period,dwells,tips,airside,paved,runway} from '../public/airport-rules.js'
import {hangar,craft,stepPlane,canLeave,plane,run} from '../public/plane-rules.js'
import {pads,validHeli} from '../public/heli-rules.js'
import {validState} from '../server/state.mjs'

const turned=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const gap=(a,b)=>Math.min(...tips(a).flatMap(q=>tips(b).map(u=>Math.hypot(q[0]-u[0],q[1]-u[1]))))
const onRunway=q=>q.alt<200&&q.x>runway[0]-900&&q.x<runway[2]&&Math.abs(q.z-2741)<45
test('no two planes come close, only one uses the runway, and wheels stay on the tarmac',()=>{
  for(let t=0;t<period;t+=4){
    const list=traffic(t)
    assert.ok(list.filter(onRunway).length<=1,'runway '+t)
    for(const q of list){
      if(q.alt<.1)assert.ok(paved(q.x,q.z),q.name+' '+q.doing+' '+t+' '+q.x+','+q.z)
      for(const o of [...list,...parked])if(o!==q&&Math.abs(o.alt-q.alt)<30&&Math.hypot(o.x-q.x,o.z-q.z)<60)assert.ok(gap(q,o)>3,q.name+' × '+o.name+' '+t)
    }
  }
  for(const q of parked)assert.ok(airside(q.x,q.z),q.id)
})
test('a plane moves, climbs and turns smoothly, also over the end of the timetable',()=>{
  let before=new Map(traffic(-.5).map(q=>[q.id,q]))
  for(let t=0;t<=period+20;t+=.5){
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
test('everyone sees the same planes, and each stands at the gate for a while',()=>{
  assert.deepEqual(traffic(777),traffic(777));assert.deepEqual(traffic(50).map(q=>q.id),traffic(50+period).map(q=>q.id))
  assert.ok(dwells.every(d=>d>400&&d<period*.7));assert.equal(flights.length,6)
  const seen=new Set();for(let t=0;t<period;t+=5)for(const q of traffic(t))seen.add(q.doing)
  for(const what of ['väravas','lükatakse välja','ruleerib rajale','tõuseb õhku','maandub','ruleerib väravasse'])assert.ok(seen.has(what),what)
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
  for(const key of ['heli','heli2','plane']){
    assert.ok(validState('city',{[key]:{...hangar,y:0,owner:3}}),key);assert.ok(!validState('city',{[key]:{...hangar,y:NaN}}),key)
  }
  assert.deepEqual(validHeli({s:.5,p:.1,r:.8,k:1}),{s:.5,p:.1,r:.8,k:1});assert.deepEqual(validHeli({s:.5,p:.1,r:.8,k:2}),{s:.5,p:.1,r:.5})
  assert.equal(new Set(pads.map(q=>q.key)).size,pads.length)
  // The plane and the helicopter at the airport stand clear of the airliners that come and go.
  for(let t=0;t<period;t+=5)for(const q of traffic(t))if(q.alt<20)for(const at of [hangar,pads[1]])assert.ok(tips(q).every(([x,z])=>Math.hypot(x-at.x,z-at.z)>11),q.name+' '+t)
})
