// B1727: weather stations (Keskkonnaagentuur WFS) set the season and the weather of all Estonia for a little money.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pack,placeOf} from '../tools/pack-weather-stations.mjs'
import {stations,wish,refuse,apply,fresh,steer,price,wait,hold,serverReach,nearest} from '../public/weather-station-rules.js'
import {climateStore} from '../server/climate.mjs'
import {climateField} from '../server/msg/climate.mjs'
import {write} from '../public/news-rules.js'
import {forecast,chosenWeather} from '../public/weather.js'
import {now as calendar,setSeason,onSeason} from '../public/season.js'

// 1e12, the moment these tests are at, is in spring by the game's calendar (B2025).
const feature=(nimi,prog,lon=24,lat=59)=>({properties:{nimi,prog_keht:prog},geometry:{coordinates:[lon,lat]}})

test('the packer keeps the WFS stations with a weather programme, one a place, by their place names',()=>{
  assert.equal(placeOf('Virtsu RJ (Meteo)'),'Virtsu');assert.equal(placeOf('Himmiste II HJ'),'Himmiste')
  assert.equal(placeOf('Tooma SJ mineraalväljak'),'Tooma');assert.equal(placeOf('Sürgavere radar'),'Sürgavere')
  const list=pack({features:[feature('Võru MJ','Meteoroloogiline seire',27,57.8),feature('Emajõgi HJ','Vooluveekogude hüdroloogia'),
    feature('Tooma SJ','Meteoroloogiline seire',26.25,58.87),feature('Tooma SJ mineraalväljak','Meteoroloogiline seire',26.2501,58.8701),
    feature('Kunda RJ (Meteo)','Rannikumere hüdroloogia,Meteoroloogiline seire',26.5,59.5)]})
  assert.deepEqual(list.map(r=>r[0]),['Kunda','Tooma','Võru'])
})

test('the stations lie in Estonia, apart, with their names',()=>{
  assert.ok(stations.length>=60)
  for(const s of stations){assert.ok(s.name);assert.ok(Number.isFinite(s.x)&&Number.isFinite(s.z))}
  assert.equal(nearest(stations[5].x+1,stations[5].z).station,stations[5])
})

test('a wish is a season or a weather at a station, and refused while the stations rest or it is so already',()=>{
  assert.equal(wish({at:0,season:'talv'}),null);assert.equal(wish({at:-1,season:'winter'}),null);assert.equal(wish({at:0,weather:'tornaado'}),null)
  const w=wish({at:2,season:'winter'}),t=1e12
  assert.deepEqual(w,{kind:'season',value:'winter',at:2})
  let s=fresh('spring')
  assert.equal(refuse(s,w,t),'')
  s=apply(s,w,t)
  assert.equal(s.season,'winter')
  assert.equal(refuse(s,w,t),'Juba on talv')
  assert.match(refuse(s,wish({at:2,season:'summer'}),t+60e3),/puhkavad veel 19 min/)
  assert.equal(refuse(s,wish({at:2,season:'summer'}),t+wait.season),'')
  // The weather waits on its own clock.
  const rain=wish({at:2,weather:'vihm'})
  assert.equal(refuse(s,rain,t),'')
  s=apply(s,rain,t)
  assert.deepEqual(s.weather,{kind:'vihm',until:t+hold})
  assert.equal(refuse(s,rain,t+1000),'Juba on vihm')
})

test('a chosen weather steers the shared forecast while it holds, a storm thunders, winter snows',()=>{
  const base={name:'Selge',cloud:0,rain:0,flash:0,thunder:null}
  assert.equal(steer(base,'vihm',0,'spring'),base)
  const half=steer(base,'vihm',.5,'spring')
  assert.equal(half.cloud,.4);assert.equal(half.rain,.3)
  const storm=steer(base,'aike',1,'summer',5) // (5+8)%13 = 0: a flash
  assert.equal(storm.flash,1);assert.equal(storm.rain,1)
  assert.equal(steer(base,'aike',1,'summer',6).thunder,0)
  const blizzard=steer({...base,snow:true},'aike',1,'winter',5)
  assert.equal(blizzard.name,'Tuisk');assert.equal(blizzard.flash,0);assert.equal(blizzard.thunder,null)
  assert.equal(steer(base,'selge',1,'autumn').rain,0)
  // weather.js forecast asks it.
  try{
    chosenWeather.kind='vihm';chosenWeather.mix=1
    assert.equal(forecast(30,'spring').rain,.6)
  }finally{chosenWeather.kind=null;chosenWeather.mix=0}
  assert.equal(forecast(30,'spring').rain,0)
})

test('the season changes in play and tells who listens; a forced test season stays',()=>{
  const before=calendar.season,heard=[]
  onSeason((s,was)=>heard.push([s,was]))
  try{
    // Node tests see summer forced (season.js), so setSeason refuses.
    assert.equal(setSeason('winter'),false)
    assert.equal(calendar.season,before)
    assert.deepEqual(heard,[])
  }finally{calendar.season=before}
})

test('the server keeps one climate, checks the station and the wait, and keeps it over a restart',()=>{
  const t=1e12,s=stations[7],p={room:'city',x:s.x+3,z:s.z-2}
  const c=climateStore(':memory:')
  assert.deepEqual(c.view(t),fresh('spring'))
  assert.deepEqual(c.check({at:7,season:'winter'},{...p,x:s.x+serverReach+1},t),{error:'Mine ilmajaama juurde'})
  assert.deepEqual(c.check({at:7,season:'winter'},{...p,room:'place-1'},t),{error:'Mine ilmajaama juurde'})
  const r=c.check({at:7,season:'winter'},p,t)
  assert.deepEqual(r,{wish:{kind:'season',value:'winter',at:7}})
  assert.equal(c.done(r.wish,t).season,'winter')
  assert.match(c.check({at:7,season:'autumn'},p,t+1000).error,/puhkavad/)
  c.done({kind:'weather',value:'aike',at:7},t)
  assert.equal(c.view(t+hold-1).weather.kind,'aike')
  assert.equal(c.view(t+hold).weather,null)
})

test('the store reads its row back',async()=>{
  const {mkdtempSync,rmSync}=await import('node:fs'),{join}=await import('node:path'),{tmpdir}=await import('node:os')
  const dir=mkdtempSync(join(tmpdir(),'climate-')),file=join(dir,'g.db'),t=1e12
  try{
    const a=climateStore(file);a.done({kind:'season',value:'autumn',at:1},t);a.close()
    const b=climateStore(file)
    assert.equal(b.view(t).season,'autumn');assert.equal(b.view(t).next.season,t+wait.season)
    b.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})

function world({cash=100}={}){
  const sent=[],peers=new Map(),stories=[],purse={cash}
  const me={id:'me'},other={id:'other'}
  const s=stations[4],p={uid:'u1',name:'Mari',room:'city',x:s.x,z:s.z}
  peers.set(me,p);peers.set(other,{uid:'u2',name:'Jüri',room:'city',x:0,z:0})
  const w={peers,climate:climateStore(':memory:'),send:(t,o)=>sent.push([t.id,o]),news:(k,o)=>stories.push([k,o]),
    money:{adjust:(who,d)=>purse.cash+d<0?null:{cash:purse.cash+=d},ack:()=>0}}
  return {w,me,p,sent,stories,purse,c:{},run:(o,now=1e12,c={})=>climateField.climate({climate:o},{s:me,p,now,c,w})}
}

test('a paid change goes to everyone and into the paper; a short purse or a far player changes nothing',()=>{
  const x=world()
  x.run({at:4,season:'winter'})
  assert.equal(x.purse.cash,100-price.season)
  const toOther=x.sent.find(([id])=>id==='other')[1].climate,toMe=x.sent.find(([id])=>id==='me')[1].climate
  assert.equal(toOther.state.season,'winter');assert.equal(toOther.by,'Mari')
  assert.match(toMe.done,/talv terves Eestis/)
  assert.deepEqual(x.stories,[['climate',{key:'u1',by:'Mari',title:'talv',place:stations[4].name,season:true}]])
  // The weather, at once (its own wait), a second later (the per-connection pace).
  x.sent.length=0
  x.run({at:4,weather:'aike'},1e12+1000)
  assert.equal(x.sent.find(([id])=>id==='other')[1].climate.weather,'aike')
  assert.equal(x.purse.cash,100-price.season-price.weather)

  const poor=world({cash:price.season-1})
  poor.run({at:4,season:'summer'})
  assert.equal(poor.purse.cash,price.season-1)
  assert.match(poor.sent[0][1].climate.error,/tahab/)
  assert.equal(poor.w.climate.view(1e12).season,'spring')
  assert.deepEqual(poor.stories,[])

  const far=world();far.p.x+=100
  far.run({at:4,season:'summer'})
  assert.equal(far.sent[0][1].climate.error,'Mine ilmajaama juurde');assert.equal(far.purse.cash,100)
})

test('Tõuksi Tõde writes the station change in its Ilm section',()=>{
  const a=write('climate',{by:'Mari',title:'talv',place:'Haapsalu',season:true},1,()=>0)
  assert.equal(a.section,'Ilm');assert.match(a.headline,/talv/);assert.match(a.body,/Haapsalu/)
  const b=write('climate',{by:'Mari',title:'äike',place:'Võru'},1,()=>0)
  assert.match(b.headline,/äike/)
  assert.match(write('climate',{by:'Mari',title:'vihm'},3,()=>0).body,/3\. tellimus/)
})
