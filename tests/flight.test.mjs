// B1581: a holiday flight from Tallinn airport that always ends at the state border, in the nearest hospital.
import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {desk,price,into,departures,label,wait,shapes,estonian,crossing,sea,failures,failure,captains,script,wards,hospitalFor,woke} from '../public/flight-rules.js'
import {departure,plan,airside} from '../public/airport-rules.js'
import {places,fleet,bearing,midnight,weekdayOf,daySeconds} from '../public/flights-rules.js'
import {hospitals} from '../public/hospital-rules.js'
import {inverse} from '../public/projection.js'

const country=JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url))))
const all=shapes(country.land)
const monday=4
const heading=place=>-bearing(place)*Math.PI/180

test('every timetable place has a price from €40 to €150, longer flights cost more, and a way to say "into"',()=>{
  for(const p of Object.keys(places)){
    assert.ok(price(p)>=40&&price(p)<=150&&price(p)%5===0,p+' '+price(p));assert.ok(into[p],p)
  }
  assert.equal(price('Helsingi'),45);assert.equal(price('Istanbul'),150)
  assert.ok(price('London')>price('Stockholm')&&price('Stockholm')>price('Helsingi'))
})
test('the desk lists the next departures of the timetable in take-off order, with the made-up airline and price',()=>{
  const t=midnight(monday)+6*60*daySeconds/1440,list=departures(t)
  assert.equal(list.length,6)
  for(let i=1;i<list.length;i++)assert.ok(list[i].roll>=list[i-1].roll)
  for(const d of list){
    assert.ok(d.roll>t,'still to take off');assert.ok(d.start<d.roll&&d.roll<d.end)
    assert.ok(fleet.some(f=>f.name===d.name&&f.trips.some(([days,off,place])=>place===d.place&&off===d.off&&days.includes(String(weekdayOf(d.day))))),d.name+' '+d.place)
    assert.equal(d.price,price(d.place))
    assert.match(label(d),new RegExp('^'+d.off+' '+d.place+' · '+d.name+' · €'+d.price+'$'))
  }
  // 06:40 Amsterdam (Monday) has not taken off at 06:00.
  assert.deepEqual(list.slice(0,2).map(d=>[d.off,d.place]),[['06:40','Amsterdam'],['07:20','Helsingi']])
  assert.ok(wait(list[0],t)>30&&wait(list[0],t)<50,'about 40 city minutes')
  // Late in the evening tomorrow's first flights come next.
  const late=departures(midnight(monday)+23.5*60*daySeconds/1440)
  assert.ok(late.length===6&&late.every(d=>d.day===monday+1))
})
test('a departure is the scheduled run: at its stand before the push-back, rolling at the roll, away on its course at the end',()=>{
  for(const q of plan(weekdayOf(monday))){
    const d=departure(monday,q.stand,q.place),before=d.at(d.start-50),roll=d.at(d.roll+1),end=d.at(d.end)
    assert.equal(before.doing,'lükatakse välja');assert.equal(before.speed,0);assert.ok(airside(before.x,before.z))
    assert.equal(roll.doing,'tõuseb õhku');assert.ok(roll.alt<1)
    assert.ok(end.alt>500&&end.speed===105,q.place)
    assert.ok(Math.abs(Math.atan2(Math.sin(end.a+bearing(q.place)*Math.PI/180),Math.cos(end.a+bearing(q.place)*Math.PI/180)))<.01,'on course for '+q.place)
  }
  assert.equal(departure(monday,0,'Istanbul'),null)
})
test('Estonia is its land and the sea near its coast; Finland, Latvia and the open Baltic are not',()=>{
  assert.ok(estonian(all,4500,2700),'the airport')
  assert.ok(estonian(all,-130613,131000),'Kuressaare')
  assert.ok(estonian(all,9000,-15000),'Tallinn bay, 15 km out')
  for(const [name,lon,lat] of [['Helsinki',24.94,60.17],['Riga',24.1,56.95],['Valka',26.0,57.75],['Gotland',18.5,57.5],['mid-Gulf of Finland',24.9,59.85]]){
    // Forward: a coarse search for a point near lon,lat.
    let best=null,gap=Infinity
    for(let x=-400000;x<=300000;x+=2000)for(let z=-200000;z<=350000;z+=2000){const [a,b]=inverse(x,z),g=Math.hypot(a-lon,b-lat);if(g<gap){gap=g;best=[x,z]}}
    assert.ok(!estonian(all,...best),name)
  }
})
test('every destination leaves Estonia on its own course: over the sea about the territorial waters out, over land at the border',()=>{
  const seen={}
  for(const p of Object.keys(places)){
    const c=crossing(all,4500,2700,heading(p))
    assert.ok(c,p);seen[p]=c
    assert.ok(c.d>30000&&c.d<300000,p+' '+c.d)
    assert.ok(estonian(all,4500+(c.x-4500)*(c.d-30)/c.d,2700+(c.z-2700)*(c.d-30)/c.d),'Estonian just before '+p)
    assert.ok(!estonian(all,c.x,c.z),'not after '+p)
  }
  // Helsinki is across the Gulf of Finland: the border is some 40–50 km north, at sea.
  assert.ok(seen.Helsingi.d>35000&&seen.Helsingi.d<55000)
  assert.ok(seen.Helsingi.z<-35000&&Math.abs(seen.Helsingi.x-4500)<6000)
  // Vilnius and Istanbul lie south over land: the border to Latvia, south of Valga's latitude 57.8° or so.
  for(const p of ['Vilnius','Istanbul']){const [lon,lat]=inverse(seen[p].x,seen[p].z);assert.ok(lat>57.5&&lat<57.95&&lon>24.5&&lon<26,p+' '+lat+' '+lon)}
  // Westward courses run along the coast or over the islands and leave far off Saaremaa or Hiiumaa.
  for(const p of ['London','Amsterdam','Kopenhaagen']){const [lon]=inverse(seen[p].x,seen[p].z);assert.ok(lon<22.5,p+' '+lon)}
  // Over the sea the border is sea metres off the land.
  const h=seen.Helsingi;assert.ok(sea>=12000&&sea<=22300)
  assert.ok(!estonian(all,h.x,h.z-50)&&estonian(all,h.x,h.z+50))
})
test('the crash wakes the passenger in the hospital nearest the crash, never a health centre',()=>{
  assert.ok(wards.length>=15&&wards.every(h=>h.kind==='hospital'))
  const gap=(h,x,z)=>Math.hypot(h.x-x,h.z-z)
  for(const p of Object.keys(places)){
    const c=crossing(all,4500,2700,heading(p)),h=hospitalFor(c.x,c.z)
    assert.equal(h.kind,'hospital')
    for(const o of wards)assert.ok(gap(h,c.x,c.z)<=gap(o,c.x,c.z)+1e-6,p+': '+h.name+' vs '+o.name)
  }
  const west=crossing(all,4500,2700,heading('London'));assert.equal(hospitalFor(west.x,west.z).name,'Kuressaare haigla')
  const south=crossing(all,4500,2700,heading('Vilnius'));assert.equal(hospitalFor(south.x,south.z).name,'Valga haigla')
  assert.ok(hospitals.some(h=>h.kind==='centre'))
  const text=woke(hospitalFor(west.x,west.z),'London')
  assert.match(text,/^Ärkasid haiglas · Kuressaare haigla\. Lend Londonisse jäi seekord ära\. Raha tagasi ei saa, vaata tingimusi\.$/)
})
test('the failures and the captain\'s words vary, never the same failure twice running, all Estonian and light',()=>{
  assert.ok(failures.length>=5);assert.equal(new Set(failures.map(f=>f.id)).size,failures.length)
  assert.ok(failures.some(f=>f.feathers)&&failures.some(f=>f.stop)&&failures.some(f=>f.turn>1)&&failures.some(f=>f.smoke!=null))
  for(const f of failures){
    assert.ok(f.line.length>40&&f.line.length<160,f.id)
    for(let r=0;r<1;r+=.05)assert.notEqual(failure(r,f.id).id,f.id)
  }
  const ids=new Set();for(let r=0;r<1;r+=.01)ids.add(failure(r,'').id);assert.equal(ids.size,failures.length)
  const said=new Set(),bosses=new Set()
  for(let r=0;r<1;r+=.013){
    const s=script('London',failure(r,''),r)
    assert.ok(captains.includes(s.captain));bosses.add(s.captain)
    assert.ok(s.hello.includes(s.captain.split(' ')[0])&&!s.hello.includes('undefined'))
    for(const line of [s.hello,s.warn,s.fail,s.last]){assert.ok(line&&!/\b(veri|surm|tapa|laip)\w*/i.test(line.replace('verivorst','')),line);said.add(line)}
  }
  assert.ok(bosses.size>=4,'captains');assert.ok(said.size>=15,'lines: '+said.size)
})
test('the desk stands landside in front of the terminal, off the airfield',()=>{
  assert.ok(!airside(desk.x,desk.z));assert.ok(Math.hypot(desk.x-3600,desk.z-2410)<60)
})
