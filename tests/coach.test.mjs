import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {route,lines,point,nearest,trip,timetable,start,running,arrivals,vehicleId,unpack} from '../public/transit.js'
import {terminals,until,duration,span,seatView,seat,operator} from '../public/coach-rules.js'
import {front as puhvet} from '../public/puhvet-rules.js'
import {project} from '../public/projection.js'
import {validBus} from '../server/state.mjs'
import {data,transit} from '../server/geo.mjs'

const coach=JSON.parse(readFileSync(new URL('../server/coach.json',import.meta.url)))
const [there,back,toParnu,fromParnu]=coach.routes.map(route)

test('the coach runs Tallinna bussijaam to Tartu bussijaam and back with its stops named',()=>{
  assert.equal(coach.routes.length,4)
  for(const [r,from,to] of [[there,0,1],[back,1,0]]){
    assert.equal(r.mode,8)
    assert.ok(r.length>175000&&r.length<190000,'length '+r.length)
    assert.ok(Math.hypot(r.line[0][0]-terminals[from].x,r.line[0][1]-terminals[from].z)<80)
    assert.ok(Math.hypot(r.line.at(-1)[0]-terminals[to].x,r.line.at(-1)[1]-terminals[to].z)<80)
    assert.equal(r.names.length,r.stops.length)
    assert.ok(r.stops.every((d,i)=>!i||d>r.stops[i-1]))
    for(const name of ['Kose','Ardu','Mäo','Põltsamaa','Puurmani'])assert.ok(r.names.includes(name),name)
    assert.ok(r.fare>=2&&r.fare<=10)
  }
  assert.deepEqual(back.names,there.names.slice().reverse())
  assert.equal(there.names[0],'Tallinna bussijaam')
})
test('between the towns the coach keeps to the national main roads (Tallinn–Tartu mnt)',()=>{
  const nation=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
  const trunk=nation.roads.filter(r=>r[0]===0).map(r=>route([1,'','',r.slice(4),[]]))
  for(const r of [there,back])for(let d=20000;d<r.length-15000;d+=5000){
    const q=point(r,d)
    assert.ok(trunk.some(t=>Math.abs(t.line[0][0]-q.x)<60000&&nearest(t,q.x,q.z).off<25),'off the highway at '+d)
  }
})
test('the coach leaves every hour, takes about two and a half hours and is the same for everyone',()=>{
  const [a,b]=lines(coach.routes)
  for(const r of [a,b]){
    assert.equal(r.headway,3600)
    const T=duration(r)
    assert.ok(T>2.25*3600&&T<2.75*3600,span(T))
  }
  // Departures leave the bay on the hour from Tallinn and on the half hour from Tartu.
  assert.equal((start(a,7)+a.waits[0])%3600,0)
  assert.equal((start(b,7)+b.waits[0])%3600,1800)
  const now=1.8e9,deps=running(a,now)
  assert.ok(deps.length>=2&&deps.length<=4)
  const s=trip(a,now-start(a,deps[0]))
  assert.ok(s&&s.d>0&&s.speed<=22.01)
  // Two browsers with the same clock put the same departure at the same point.
  const id=vehicleId(a,deps[0])
  assert.ok(validBus(id))
  assert.deepEqual(point(a,trip(a,now-start(a,deps[0])).d),point(lines(coach.routes)[0],trip(a,now-start(a,deps[0])).d))
  // The board at Tallinn: the next coaches an hour apart, and until() agrees with arrivals().
  const next=arrivals(a,0,now,2)
  assert.equal(next[1].at-next[0].at,3600)
  const k=+next[0].id.split(':')[1]
  assert.ok(Math.abs(until(a,k,0,now)-(next[0].at-now))<1e-6)
  // Highway legs at 79 km/h, the town legs slower.
  const {legs}=timetable(a)
  assert.ok(legs[0].v<=11.01&&Math.max(...legs.map(l=>l.v))<=22.01)
})
test('the server sends the coach after the city lines, and its stops go out with their tiles',async()=>{
  const {routes,stops}=JSON.parse(gunzipSync(transit))
  assert.deepEqual(routes.filter(r=>r[0]<16).slice(-4).map(r=>r[0]+r[2]),['8Tartu','8Tallinn','8Pärnu','8Tallinn'])
  assert.ok(stops.some(s=>s[3]===8&&s[2]==='Mäo'))
  const q=stops.find(s=>s[3]===8&&s[2]==='Kose'),tile=await data('tile',Math.round(q[0]/300),Math.round(q[1]/300))
  assert.ok(tile.stops.some(s=>s[2]==='Kose'))
})
test('past the edge of the Tallinn archives the highway is in the tiles, under the coach',async()=>{
  for(const d of [18500,19000,19500]){
    const q=point(there,d),tile=await data('tile',Math.round(q.x/300),Math.round(q.z/300))
    const near=tile.ways.some(w=>w.width>=4&&nearest(route([1,'','',w.line.flatMap((p,i)=>i?[p[0]-w.line[i-1][0],p[1]-w.line[i-1][1]]:p),[]]),q.x,q.z).off<6)
    assert.ok(near,'no road under the coach at '+d)
  }
})
test('the window seat turns with the coach and the free look',()=>{
  const v={x:100,y:2,z:50,a:0}
  const s=seatView(v)
  assert.deepEqual([s.x,s.z],[100+seat.x,50+seat.z])
  assert.ok(s.y-v.y>2&&s.y-v.y<3)
  const t=seatView({...v,a:Math.PI/2},.5)
  assert.ok(Math.abs(t.x-(100+seat.z))<1e-9&&Math.abs(t.z-(50-seat.x))<1e-9)
  assert.ok(Math.abs(t.yaw-(Math.PI/2+.5-.75))<1e-9)
  assert.equal(span(125*60),'2 h 05 min');assert.equal(span(38*60),'38 min')
  assert.equal(unpack([1,2,3,4]).length,2)
})
// B1404: Rannakajakas, Tallinn–Pärnu along the E67, at the real roadside stops.
const pz=project([24.50505,58.3859])
test('Rannakajakas runs Tallinna bussijaam to Pärnu bussijaam and back, its stops in order along the E67',()=>{
  const names=['Tallinna bussijaam','Vana-Pääsküla','Ääsmäe','Haiba sild','Varbola tee','Vaimõisa','Orgita ristmik','Konuvere',
    'Libatse','Pärnu-Jaagupi tee','Are','Pärnu bussijaam']
  assert.deepEqual(toParnu.names,names)
  assert.deepEqual(fromParnu.names,names.slice().reverse())
  for(const [r,a,b] of [[toParnu,terminals[0],pz],[fromParnu,pz,terminals[0]]]){
    assert.equal(r.mode,8);assert.equal(r.ref,'RK');assert.equal(operator(r).company,'Rannakajakas');assert.equal(r.company,'Rannakajakas')
    assert.ok(r.length>125000&&r.length<135000,'length '+r.length)
    assert.ok(Math.hypot(r.line[0][0]-(a.x??a[0]),r.line[0][1]-(a.z??a[1]))<80)
    assert.ok(Math.hypot(r.line.at(-1)[0]-(b.x??b[0]),r.line.at(-1)[1]-(b.z??b[1]))<80)
    assert.ok(r.stops.every((d,i)=>!i||d>r.stops[i-1]))
    // Southwards the stops lie further south, Pärnu last.
    const zs=r.stops.slice(1,-1).map(d=>point(r,d).z)
    assert.ok(zs.every((z,i)=>!i||(r.to==='Pärnu'?z>zs[i-1]:z<zs[i-1])),r.to)
  }
  assert.ok(operator(toParnu).company!==operator(there).company)
})
test('Vaimõisa stops in front of Puhvet 24h and Varbola tee at the turn to Varbola',()=>{
  for(const r of [toParnu,fromParnu]){
    const v=point(r,r.stops[r.names.indexOf('Vaimõisa')])
    assert.ok(Math.hypot(v.x-puhvet.x,v.z-puhvet.z)<40,'Vaimõisa '+Math.hypot(v.x-puhvet.x,v.z-puhvet.z))
    const b=point(r,r.stops[r.names.indexOf('Varbola tee')]),walk=Math.hypot(b.x+15843,b.z-43942)
    assert.ok(walk>300&&walk<500,'Varbola walk '+walk)
  }
  // The stop's pole stands by the café too.
  assert.ok(coach.stops.some(s=>s[2]==='Vaimõisa'&&Math.hypot(s[0]-puhvet.x,s[1]-puhvet.z)<45))
})
test('between Tallinn and Pärnu the coach keeps to the national main roads (E67)',()=>{
  const nation=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
  const trunk=nation.roads.filter(r=>r[0]<=1).map(r=>route([1,'','',r.slice(4),[]]))
  for(const r of [toParnu,fromParnu])for(let d=16000;d<r.length-6000;d+=4000){
    const q=point(r,d)
    assert.ok(trunk.some(t=>Math.abs(t.line[0][0]-q.x)<60000&&nearest(t,q.x,q.z).off<25),'off the E67 at '+d)
  }
})
test('Rannakajakas leaves Tallinn every hour on the half hour and Pärnu on the hour, about two hours a trip',()=>{
  const ls=lines(coach.routes),[a,b]=ls.slice(2)
  for(const r of [a,b]){
    assert.equal(r.headway,3600)
    const T=duration(r)
    assert.ok(T>1.75*3600&&T<2.25*3600,span(T))
  }
  assert.equal((start(a,7)+a.waits[0])%3600,1800)
  assert.equal((start(b,7)+b.waits[0])%3600,0)
  // Its vehicles have their own ids after Kiirtigu's.
  assert.notEqual(vehicleId(a,7),vehicleId(ls[0],7))
})
test('the road the coach drives is in the tiles at Vaimõisa and Varbola tee',async()=>{
  for(const name of ['Vaimõisa','Varbola tee']){
    const q=point(toParnu,toParnu.stops[toParnu.names.indexOf(name)]),tile=await data('tile',Math.round(q.x/300),Math.round(q.z/300))
    const near=tile.ways.some(w=>w.width>=4&&nearest(route([1,'','',w.line.flatMap((p,i)=>i?[p[0]-w.line[i-1][0],p[1]-w.line[i-1][1]]:p),[]]),q.x,q.z).off<6)
    assert.ok(near,'no road under the coach at '+name)
  }
})
