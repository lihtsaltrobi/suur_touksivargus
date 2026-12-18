// B1509: what is happening now on the welcome screen's start list, and where a map point may be picked.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {events,happening,spots,singerSpot,pick,onLand,soon} from '../public/start-live-rules.js'
import {places,tilesAround,ground} from '../public/start-rules.js'
import {shapes} from '../public/flight-rules.js'
import {project} from '../public/projection.js'
import {cityEpoch,dayMs,cityMinutes} from '../public/clock.js'
import {nextConcert,towns} from '../public/concerts.js'
import {lines,departures} from '../public/ferry-rules.js'
import {departures as flights} from '../public/flight-rules.js'
import {present} from '../public/daam-rules.js'
import {data,bundled} from '../server/geo.mjs'

const border=shapes(JSON.parse(gunzipSync(readFileSync(new URL('../server/country.json.gz',import.meta.url)))).land)
// The moment of a city clock time (minutes after midnight) on the city day `day` after the epoch.
const cityAt=(minutes,day=600)=>cityEpoch+(day+(minutes-720)/1440)*dayMs
const keys=list=>list.map(e=>e.key)

test('B1509: a map point on Põlva goes, the sea, Peipus and the neighbours do not',()=>{
  const at=(lon,lat)=>pick(border,...project([lon,lat]))
  assert.ok(at(27.0700,58.0605).ok,'Põlva')
  assert.ok(at(24.4560,59.0440).ok,'Varbola')
  assert.ok(at(22.4850,58.2532).ok,'Kuressaare on Saaremaa')
  assert.deepEqual(at(24.70,59.62),{ok:false,why:'sea',text:'Seal on vesi · vali koht Eesti maismaal'},'the Gulf of Finland off Tallinn')
  assert.equal(at(27.45,58.75).why,'sea','Lake Peipus')
  assert.equal(at(28.215,59.375).why,'abroad','Ivangorod')
  assert.equal(at(26.03,57.765).why,'abroad','Valka')
  assert.equal(at(24.11,56.95).why,'abroad','Riga, off the map')
  assert.equal(at(20.5,59.0).why,'abroad','the open Baltic')
  // Before the country outline has come, any point with tiles goes.
  assert.ok(pick(null,0,-20000).ok&&!pick(null,1e6,0).ok)
  assert.ok(onLand(border,0,0)&&!onLand(border,0,-20000))
})

test('B1509: the events follow the features\' own clocks',()=>{
  // Helmi Neoon: on from 20 s before :45 for three minutes, and listed from ten minutes before.
  const start=nextConcert(cityAt(600)/1000)
  const during=events((start+30)*1000).timed.find(e=>e.key==='concert')
  assert.ok(during&&during.what==='kontsert käib',JSON.stringify(during))
  assert.match(events((start-300)*1000).timed.find(e=>e.key==='concert').what,/^kontsert \d\d:\d\d$/)
  assert.ok(!keys(events((start-soon.concert-60)*1000).timed).includes('concert'))
  assert.ok(!keys(events((start+200)*1000).timed).includes('concert'))
  // Maestro Mart rides from 9 to 21 on the city clock; the camps are dark at night, one a night.
  assert.ok(keys(events(cityAt(10*60)).timed).includes('maestro'))
  assert.ok(!keys(events(cityAt(23*60)).timed).includes('maestro'))
  assert.equal(keys(events(cityAt(23*60)).timed).filter(k=>k.startsWith('camp:')).length,1)
  assert.ok(!keys(events(cityAt(13*60)).timed).some(k=>k.startsWith('camp:')))
  // The white lady exactly when her rules have her out: always at night.
  for(let m=0;m<1440;m+=37){const now=cityAt(m);assert.equal(keys(events(now).timed).includes('daam'),present(now),'minute '+m)}
  assert.ok(keys(events(cityAt(23*60)).timed).includes('daam'))
  assert.ok(Math.abs(cityMinutes(cityAt(23*60))-23*60)<1e-6)
  // Pärnu only in summer.
  assert.ok(keys(events(cityAt(600),{season:'summer'}).timed).includes('parnu'))
  assert.ok(!keys(events(cityAt(600),{season:'winter'}).timed).includes('parnu'))
})

test('B1509: the ferry is the soonest departure of any line, the plane the next one at the desk',()=>{
  for(let k=0;k<40;k++){
    const now=cityAt(k*61),t=now/1000,list=events(now).timed
    const all=lines.flatMap(q=>[0,1].map(end=>({q,end,d:departures(q,end,t,1)[0]}))).sort((a,b)=>a.d.time-b.d.time)
    const ferry=list.find(e=>e.key.startsWith('ferry:')),first=all[0]
    if(first.d.time-t>soon.ferry)assert.equal(ferry,undefined)
    else{
      assert.equal(ferry.key,'ferry:'+first.q.id.toLowerCase()+first.end)
      assert.deepEqual([ferry.x,ferry.z],[spots.ferry[first.q.id][first.end].x,spots.ferry[first.q.id][first.end].z])
      assert.ok(ferry.text.includes(first.d.name))
    }
    const plane=flights((now-cityEpoch)/1000,1)[0],flight=list.find(e=>e.key==='flight')
    assert.equal(!!flight,!!plane&&plane.roll-(now-cityEpoch)/1000<=soon.flight)
    if(flight)assert.equal(flight.what,'lend '+plane.off)
  }
})

test('B1509: the top of the list: players first, at most four timed, filled to six with what always runs',()=>{
  const now=cityAt(23*60)
  const list=happening(now,{crowd:{polva:3,tartu:1,nowhere:9,valga:0}})
  assert.deepEqual(list.slice(0,2).map(e=>[e.key,e.what]),[['players:polva','3 mängijat'],['players:tartu','1 mängija']])
  for(let m=0;m<1440;m+=17){
    const all=happening(cityAt(m),{season:m%2?'summer':'winter'}),{timed}=events(cityAt(m),{season:m%2?'summer':'winter'})
    assert.ok(all.length>=3&&all.length<=6,'minute '+m)
    assert.deepEqual(keys(all).slice(0,Math.min(4,timed.length)),keys(timed).slice(0,4))
    assert.equal(new Set(keys(all)).size,all.length)
    for(const e of all)assert.ok(e.name&&e.what&&e.text&&Number.isFinite(e.x+e.z+e.a)&&/^[a-z0-9:-]{1,40}$/.test(e.key),JSON.stringify(e))
  }
  // Few things on: the gang war in Põlva and Kaarel and Andrus in Varbola fill the list.
  const quiet=happening(cityAt(13*60),{})
  assert.ok(keys(quiet).includes('gang')||events(cityAt(13*60)).timed.length>=4)
})

test('B1509: every live start stands on free ground in the bundled tiles, on land',async()=>{
  const all=[['club',spots.club],['desk',spots.desk],...Object.entries(spots.camps),...Object.entries(spots.ferry).flatMap(([id,ends])=>ends.map((s,e)=>[id+e,s])),
    ...towns.map(t=>['singer '+t,singerSpot(t)])]
  for(const [name,q] of all){
    const tiles=[]
    for(const [i,j] of tilesAround(q.x,q.z,30)){const t=await data('tile',i,j);if(t)tiles.push({...t,i,j})}
    assert.ok(bundled(Math.round(q.x/300),Math.round(q.z/300)),name)
    assert.ok(ground(tiles).free(q.x,q.z),name)
    // The ferries' quays reach past the country outline, simplified by 130 m; the rest is on its land.
    assert.ok(onLand(border,q.x,q.z)||/^(VK|RH|RS|MK)\d$/.test(name)&&pick(border,q.x,q.z).why==='sea',name+' on land')
  }
  assert.ok(places.length>=20)
})
