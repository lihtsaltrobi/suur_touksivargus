// B2320: the ferry harbours: their waiting ground, the clock's cars in it, who is let on when, the ticket's way and the quay.
import test from 'node:test'
import assert from 'node:assert/strict'
import {smooth} from '../public/ways.js'
import {readFileSync} from 'node:fs'
import {berths,lines,departures,layout,ferry,fares} from '../public/ferry-rules.js'
import {yards,inYard,ofYard,laneAt,laneOf,onGround,quay,quayPoint,quayFrame,quayTop,quayHeight,quaysAt,quayAt,quayHalf,gateState,hours,tripOf,carAt,deckSpot,driveTime,driven,validFor,laneFor,inMinutes,nextStep,bar,apartFrom} from '../public/ferry-harbour-rules.js'

const day=Date.UTC(2026,11,18)/1000,near=(a,b,d=.01)=>Math.abs(a-b)<=d
const next=(y,t=day+7000)=>departures(y.q,y.berth.end,t,1)[0].time

test('every berth has a harbour: lanes, booths, a terminal and machines, all inland of the quay',()=>{
  assert.equal(yards.length,berths.length)
  for(const y of yards){
    const n=y.name+' '+y.line;assert.ok(y.lanes>=2&&y.free.length&&y.taken.length&&y.free.every(k=>!y.taken.includes(k)),n)
    assert.ok(near(y.quay[0],y.berth.x,1)&&near(y.quay[1],y.berth.z,1),n)
    for(let k=1;k<=y.lanes;k++){const q=inYard(y,9,laneAt(y,k));assert.equal(laneOf(y,q.x,q.z),k,n);assert.ok(onGround(y,q.x,q.z))}
    const q=inYard(y,12,3),o=ofYard(y,q.x,q.z);assert.ok(near(o.s,12)&&near(o.w,3))
    assert.equal(y.gates.length,2*y.islands.length);assert.ok(y.arm>y.long-3&&y.arm<y.booth&&y.booth<y.end,n)
    assert.ok(quayFrame(y,y.house.x,y.house.z).u>0&&y.machines.length===2&&y.wait.length===8&&y.walk.length>2,n)
    // Nobody who waits on foot stands in the way of the cars.
    for(const [x,z] of y.wait)assert.ok(apartFrom(y.lead,x,z)>3.5&&apartFrom(y.come,x,z)>3.5,n)
  }
  // The big harbours are fuller than the small ones.
  assert.ok(Math.min(...yards.filter(y=>y.big).map(y=>y.lanes))>Math.max(...yards.filter(y=>!y.big).map(y=>y.lanes)))
})
test('the quay is as high as the deck by the ferry, and the tiles of the city stand on it',()=>{
  for(const y of yards){
    const deck=lines[y.berth.line].deck,p=quayPoint(y,2,0);assert.ok(near(quayTop(y,p.x,p.z),deck-quay.lip))
    assert.equal(quayTop(y,quayPoint(y,-1,0).x,quayPoint(y,-1,0).z),null)
    const list=quaysAt(p.x,p.z);assert.ok(quayAt(p.x,p.z)&&near(quayHeight(list,p.x,p.z,-20,14.8),deck-quay.lip-14.8)&&quayHeight(list,p.x,p.z,3,14.8)===3)
    const o=quayPoint(y,5,quayHalf(y)+1);assert.ok(!quayAt(o.x,o.z))
  }
  assert.equal(quaysAt(0,0),null)
})
test('the lanes are let on after the ferry has emptied, the players\' last, all before the ramp goes up',()=>{
  for(const y of yards){
    const h=hours(y.q),time=next(y),at=s=>gateState(y,time-y.q.dock+s)
    assert.ok(h.open>h.off&&h.mine>h.open&&h.shut-h.mine>60,y.name)
    assert.ok(!at(-5).ferry||y.q.ships.length*y.q.headway-y.q.dock<5);assert.ok(at(10).ferry&&!at(10).on)
    assert.ok(at(10).lanes.every(on=>!on));assert.ok(at(h.open+4).lanes.some(Boolean)&&!at(h.open+4).lanes[y.free[0]-1])
    for(const k of y.free)assert.ok(at(h.mine+1).lanes[k-1]&&at(h.shut-1).lanes[k-1]&&!at(h.shut+1).lanes[k-1])
    assert.ok(near(at(h.open).opens,time-y.q.dock+h.open,1e-3))
    // The ramp is down as long as anybody is let on.
    for(const s of [h.open,h.mine,h.shut-1])assert.equal(ferry(y.q,at(s).next.k,time-y.q.dock+s).ramps[y.berth.end],1)
  }
})
test('the cars of the clock wait in their lanes, never in each other, and all get on in time',()=>{
  for(const y of yards)for(const from of [day+7000,day+40000]){
    const time=next(y,from),trip=tripOf(y,time),h=hours(y.q);assert.ok(trip.cars.length>=2&&trip.cars.length<=h.most)
    assert.deepEqual(trip.cars.map(c=>[c.lane,c.row,c.type,c.color,c.come]),tripOf(y,time).cars.map(c=>[c.lane,c.row,c.type,c.color,c.come]))
    for(const c of trip.cars)assert.ok(y.taken.includes(c.lane)&&c.come<c.load)
    let most=0
    for(let t=time-y.q.headway;t<time+1;t+=5){
      const list=trip.cars.map(c=>carAt(trip,c,t)).filter(q=>q&&q.x!==undefined)
      const rest=list.filter(q=>q.rests);most=Math.max(most,rest.length)
      for(const q of rest)assert.ok(laneOf(y,q.x,q.z),y.name)
      for(let i=0;i<rest.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(rest[i].x-rest[j].x,rest[i].z-rest[j].z)>3.3,y.name)
    }
    assert.ok(most>=Math.min(2,trip.cars.length),y.name+' '+most)
    // When the ramp goes up every one has its place on the deck, within the bulwarks and clear of the casings, the middle lane free.
    const o=layout(y.q.size),seen=[]
    for(const c of trip.cars){
      const q=carAt(trip,c,time-17);assert.ok(q?.deck&&q.rests,y.name+' '+c.order);const [u,v]=deckSpot(y.q,c.order)
      assert.ok(Math.abs(v)>2&&Math.abs(v)+1<o.casing.v0&&Math.abs(u)<y.q.length/2-4);for(const [a,b] of seen)assert.ok(Math.hypot(u-a,v-b)>3);seen.push([u,v])
      // Gone from the ferry again well before the next ones are let on at the other side.
      assert.equal(carAt(trip,c,time+y.q.sail+y.q.dock+30),null)
    }
  }
})
test('a car sets off and stops softly over the length it has',()=>{
  for(const L of [4,30,120]){const T=driveTime(L);let was=0;for(let t=0;t<=T;t+=.2){const s=driven(L,t);assert.ok(s>=was-1e-9&&s-was<3);was=s};assert.ok(near(driven(L,T+1),L)&&driven(L,-1)===0)}
})
test('the ticket: for its line, its end and what one drives; the words always say the next step',()=>{
  const y=yards.find(y=>y.berth.harbour==='rohukyla'&&y.line==='RH'),other=yards.find(y=>y.line==='RS'&&y.berth.end===0),k={line:y.berth.line,end:y.berth.end,paid:fares.foot,lane:0}
  assert.ok(validFor(k,y,fares.foot)&&!validFor(k,y,fares.car)&&!validFor(k,other,fares.foot)&&!validFor(null,y,3)&&validFor({...k,paid:10},y,3))
  assert.equal(laneFor(y,false),0);for(let n=0;n<9;n++)assert.ok(y.free.includes(laneFor(y,true,n)))
  assert.deepEqual([20,100,480].map(inMinutes),['kohe','2 min pärast','8 min pärast'])
  const h=hours(y.q),time=next(y),say=(s,more)=>{const t=time-y.q.dock+s;return nextStep({y,g:gateState(y,t),t,has:true,vehicle:true,lane:y.free[0],inLane:true,...more})}
  assert.match(say(0,{has:false}),/^Osta pilet kassast · sõidukiga €10$/)
  assert.match(say(0,{has:false,vehicle:false}),/^Osta pilet kassast või automaadist · jalgsi €3$/)
  assert.match(say(0,{inLane:false}),/^Sõida rajale 2 · pealesõit \d\d:\d\d \(\d min pärast\)$/)
  assert.match(say(0),/^Oota rajal, pealesõit algab \d\d:\d\d \(\d min pärast\)$/)
  assert.match(say(h.mine+3),/^Sõida laevale · väljub \d\d:\d\d \(\d min pärast\)$/)
  assert.match(say(h.open+3,{vehicle:false}),/^Mine laevale · väljub/)
  // Too late for this one: the next boarding, in the future.
  assert.match(say(h.shut+2),/^Oota rajal, pealesõit algab \d\d:\d\d \([1-9]\d* min pärast\)$/)
  assert.match(say(h.shut+2,{inLane:false}),/pealesõit \d\d:\d\d \([1-9]\d* min pärast\)$/)
})
test('who comes ashore drives past the waiting cars, not among them',()=>{
  for(const y of yards){const l=smooth(y.leave);for(let i=1;i<l.length;i++)for(let f=0;f<1;f+=.1){
    const x=l[i-1][0]+(l[i][0]-l[i-1][0])*f,z=l[i-1][1]+(l[i][1]-l[i-1][1])*f,{s,w}=ofYard(y,x,z);assert.ok(y.machines.every(m=>Math.hypot(m.x-x,m.z-z)>1.8),y.name+': a machine in the way');for(const [b,r] of [[y.board,1.9],[y.sign,1.6]])for(const e of [-r,r])assert.ok(Math.hypot(b.x+Math.cos(b.a)*e-x,b.z-Math.sin(b.a)*e-z)>2.2,y.name+': a sign in the way');assert.ok(Math.hypot(s+1.4,Math.abs(w)-y.half-.7)>1.4,y.name+': the gantry in the way');for(const e of [-1,1]){const r=quayPoint(y,bar.u,e*(bar.half+.7));assert.ok(Math.hypot(r.x-x,r.z-z)>1.6,y.name+': the rail in the way')}assert.ok(Math.max(-s,s-y.end,Math.abs(w)-y.half)>1.2,y.name+' '+y.line+' '+s.toFixed(1)+','+w.toFixed(1))}}
})
test('the way on board goes through the bar, under the middle of the ramp',()=>{
  for(const y of yards){const l=smooth(y.lead);for(let i=1;i<l.length;i++)for(let f=0;f<1;f+=.1)for(const e of [-1,1]){const r=quayPoint(y,bar.u,e*(bar.half+.7));assert.ok(Math.hypot(r.x-l[i-1][0]-(l[i][0]-l[i-1][0])*f,r.z-l[i-1][1]-(l[i][1]-l[i-1][1])*f)>1.6,y.name+' '+y.line)}}
})
test('what the harbour needs is wired in',()=>{
  const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),features=read('features.js')
  for(const f of ['ferry-harbour.js','ferry-queue.js','ferry-crew.js'])assert.ok(features.includes("import './"+f+"'"),f)
  assert.ok(bar.u>8);assert.match(read('ferry.js'),/passes\(ticketAt\)/)
})

test('no car of the city drives the road to a ferry nor the one that leads ashore; a street beside them stays open',async()=>{
  const {yards:all,harbourWay}=await import('../public/ferry-harbour-data.js')
  for(const [k,y] of Object.entries(all)){
    for(const line of [[...y.way,y.at],y.out,y.off])for(let i=1;i<line.length;i++)assert.ok(harbourWay(line[i-1],line[i]),k+' '+line[i])
    const [a,b]=y.way,d=Math.hypot(b[0]-a[0],b[1]-a[1]),o=[(a[0]-b[0])/d*60,(a[1]-b[1])/d*60]
    assert.ok(!harbourWay([a[0]+o[0],a[1]+o[1]],[a[0]+o[0]*2,a[1]+o[1]*2]),k+' the road before it')
  }
})
