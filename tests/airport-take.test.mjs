// B2152: the airport's planes, taken from their stands and flown: their handling, the timetable without them, the ticket
// desk, the server's checks and the police.
import test from 'node:test'
import assert from 'node:assert/strict'
import {traffic,parked,plan,missed,away,flights,stands,kinds,runway,paved} from '../public/airport-rules.js'
import {departures} from '../public/flight-rules.js'
import {midnight,weekdayOf,daySeconds} from '../public/flights-rules.js'
import {frames,airMark,airLook,specOf,craft,stepPlane,stepAt,canLeave,run,fastest,lift} from '../public/plane-rules.js'
import {validHeli,airKey} from '../public/heli-rules.js'
import {validState} from '../server/state.mjs'
import {topSpeed} from '../server/leap.mjs'
import {crimes,escalate,response} from '../public/chase.js'
import {raise,none,keyOf,starsOf} from '../public/wanted-rules.js'

const week=midnight(4),open=[()=>0,()=>false]
const step=(h,input,seconds,spec)=>{let last='';for(let i=0;i<seconds*60;i++){last=stepPlane(h,typeof input==='function'?input(h):input,1/60,...open,undefined,spec)||last;if(last==='crash'||last==='land')break}return last}
const toward=(h,pitch,bank=0,more={})=>({...more,rise:Math.max(-1,Math.min(1,(pitch-h.pitch)*8)),turn:Math.max(-1,Math.min(1,(bank-h.roll)*3))})
const hold=(h,vy,bank=0,more={})=>toward(h,Math.max(-.25,Math.min(.4,h.pitch+(vy-h.vy)*.03)),bank,more)

test('each kind starts on the runway it has, climbs, turns and lands with a flare; the bigger, the longer and slower',()=>{
  const long=Math.hypot(runway[2]-runway[0],runway[3]-runway[1]),runs=[],turns=[]
  for(const kind of ['small','prop','jet','freighter']){
    const spec=frames[kind],r=run(spec);runs.push(r);assert.ok(r>60&&r<long*.6,kind+' run '+Math.round(r))
    assert.ok(fastest(spec)<=120,kind);assert.ok(spec.long*2>kinds[kind].length*.85&&spec.long*2<kinds[kind].length,kind)
    const h=craft({x:0,z:0});step(h,h=>({gas:1,rise:h.speed>spec.lift*.85?1:0}),40,spec);assert.ok(!h.landed&&h.y>5,kind+' lifts '+h.y)
    step(h,h=>toward(h,.12,0,{gas:1}),12,spec);assert.ok(h.y>40,kind+' climbs '+h.y)
    const a=h.a;step(h,h=>hold(h,0,.45),8,spec);turns.push(h.a-a);assert.ok(h.a-a>.25,kind+' turns '+(h.a-a))
    h.roll=0;h.y=60;h.vy=0;h.speed=spec.lift*1.15;h.power=.4
    const got=step(h,h=>hold(h,h.y>12?-3.2:-1.2,0,{gas:h.y<4?-1:h.speed<spec.lift*1.02?1:h.speed>spec.lift*1.15?-1:0}),160,spec)
    assert.equal(got,'land',kind+' lands');step(h,{gas:-1},40,spec);assert.ok(canLeave(h),kind+' stops')
  }
  assert.ok(runs[0]<runs[1]&&runs[1]<runs[3]);assert.ok(turns[0]>turns[2])
})
test('a big plane is pushed back with S from a standstill, not at the end of braking, and turns the other way round',()=>{
  const spec=frames.jet,h=craft({x:0,z:0});step(h,{gas:0},.1,spec);step(h,{gas:-1},6,spec)
  assert.ok(h.z>5&&h.speed<0&&h.speed>=-spec.reverse,'backs '+h.z);assert.ok(!canLeave(h))
  const a=h.a;step(h,{gas:-1,turn:1},3,spec);assert.ok(h.a<a);step(h,{},3,spec);assert.equal(h.speed,0);assert.ok(canLeave(h))
  step(h,{gas:1},4,spec);assert.ok(h.speed>2,'and forwards again '+h.speed)
  const b=craft({x:0,z:0});b.speed=15;step(b,{gas:-1},12,spec);assert.equal(b.speed,0,'braking ends at rest')
  // Backing out asks only for room behind.
  const asked=[];const c=craft({x:0,z:0});stepPlane(c,{},1/60,()=>0,()=>false,undefined,spec);for(let i=0;i<60;i++)stepPlane(c,{gas:-1},1/60,()=>0,(x,y,z,back)=>{asked.push(back);return !back&&c.speed!==0},undefined,spec)
  assert.ok(c.speed<0&&asked.includes(true))
  // The little plane of the airport's own (Pääsuke) still only brakes.
  const d=craft({x:0,z:0});step(d,{},.1);step(d,{gas:-1},3);assert.equal(d.speed,0)
})
test('a plane taken from its gate is gone, its flight cancelled, and the next one comes in as planned; the others fly on',()=>{
  for(let i=0;i<stands.length;i++){
    const first=plan(weekdayOf(4)).filter(q=>q.stand===i)[0],at=week+first.out.start-30
    assert.equal(traffic(at).find(q=>q.id===i).doing,'väravas')
    const m=missed(i,at),taken={[i]:at};assert.equal(m.place,first.place);assert.ok(m.till>m.start)
    for(let t=at;t<m.till;t+=20){assert.ok(!traffic(t,taken).some(q=>q.id===i));assert.deepEqual(traffic(t,taken),traffic(t).filter(q=>q.id!==i))}
    assert.equal(traffic(m.till+1,taken).find(q=>q.id===i).doing,'maandub')
    assert.deepEqual(traffic(m.till+500,taken),traffic(m.till+500))
    const list=departures(at,12,taken),gone=list.filter(d=>d.cancelled);assert.equal(gone.length,1);assert.equal(gone[0].stand,i);assert.equal(gone[0].place,m.place)
    assert.ok(!departures(at,12).some(d=>d.cancelled))
  }
  assert.ok(!away(0,undefined,week)&&!away(0,week,week-1))
  // Taken late in the evening: the first plane of the next day is the missed one.
  const last=plan(weekdayOf(4)).filter(q=>q.stand===1).at(-1),late=week+Math.max(last.in.start+last.in.run.time+10,daySeconds-5)
  assert.ok(missed(1,late).start>late&&missed(1,late).till<late+2*daySeconds)
})
test('nothing only stands about: every plane left at the airport can be flown, and stands on the tarmac',()=>{
  assert.deepEqual(parked.map(q=>q.kind).sort(),['freighter','small','small','small'])
  for(const q of [...parked,...flights]){const m=airLook(airMark(q.look));assert.equal(m.kind,q.kind,q.name);assert.equal(specOf(airMark(q.look)),frames[q.kind])}
  for(const q of parked)assert.ok(paved(q.x,q.z),q.id)
  assert.equal(airLook(9),null);assert.equal(airLook(18),null);assert.equal(airLook(undefined),null);assert.equal(airLook(10.5),null)
})
test('the server knows a taken plane and its pilot',()=>{
  const s={x:3895,y:36,z:2350,a:3.1,at:week,owner:7}
  for(const key of ['air:0','air:5','air:s2'])assert.ok(validState('city',{[key]:s}),key)
  assert.ok(validState('city',{'air:1':{x:1,y:1,z:1,a:0,at:5,gone:true}}))
  for(const bad of [{...s,at:undefined},{...s,at:'x'},{...s,gone:1},{...s,more:1},{...s,x:NaN}])assert.ok(!validState('city',{'air:1':bad}))
  assert.ok(!validState('city',{'air:12':s})&&!airKey.test('air:s22')&&!airKey.test('air:'))
  for(let look=0;look<8;look++)assert.deepEqual(validHeli({s:.5,p:.1,r:.8,k:10+look}),{s:.5,p:.1,r:.8,k:10+look})
  assert.equal(validHeli({s:.5,p:.1,r:.8,k:18}).k,undefined)
  assert.ok(topSpeed({heli:{k:10}})>=fastest(frames.jet)&&topSpeed({heli:{k:18}})===70)
})
test('an airliner taken brings four stars at once, on the page and on the server',()=>{
  assert.equal(escalate(0,crimes.hijack,''),35);assert.equal(response(35).label,'K-KOMANDO');assert.equal(escalate(30,crimes.hijack,crimes.theft),60)
  const s=raise(none(),keyOf(crimes.hijack),'seen');assert.equal(starsOf(s.lv),4);assert.equal(s.armed,false)
  assert.equal(escalate(0,crimes.theft,''),10)
})
