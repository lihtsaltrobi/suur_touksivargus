import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {areas,glide,skiing,gear,snow,liftAt,liftSpeed,station,onSnow,nearestArea,along} from '../public/ski.js'
import {limits} from '../public/ski-tricks-rules.js'
import {vehicles} from '../public/motion.js'
import {enclosed} from '../public/physics.js'
import {terrain} from '../public/streets.js'
import {arrival} from '../public/rail.js'

const dem=JSON.parse(gunzipSync(readFileSync(new URL('../server/slopes.json.gz',import.meta.url)))).grids
// Ground height as the client draws it from the bundled grids.
const ground=(x,z)=>{
  const i=Math.round(x/300),j=Math.round(z/300)
  return terrain({x:i*300,z:j*300,grid:dem[i+','+j]},x,z)
}
const plane=grade=>(x,z)=>grade*z // facing a=0 (towards −z) runs downhill for grade>0
const run=(s,input,seconds,height,blocked,snowy)=>{
  let crash=0
  for(let t=0;t<seconds&&!crash;t+=1/60)crash=glide(s,input,1/60,height,blocked,snowy).crash
  return crash
}

test('the bundled slopes are the real ones, with pistes running down and lifts up the DTM',()=>{
  assert.deepEqual(areas.map(a=>a.name),['Nõmme','Viimsi','Väike Munamägi','Kuutsemägi','Kütioru'])
  for(const a of areas){
    assert.ok(a.pistes.length&&a.lifts.length,a.name)
    for(const q of [...a.pistes,...a.lifts])for(const [x,z] of q.line)assert.ok(dem[Math.round(x/300)+','+Math.round(z/300)],a.name+' grid')
    for(const q of a.pistes){
      const drop=ground(...q.line[0])-ground(...q.line.at(-1))
      assert.ok(drop>8,a.name+' '+q.name+' drops '+drop)
    }
    for(const q of a.lifts)assert.ok(ground(...q.line.at(-1))-ground(...q.line[0])>3,a.name+' lift climbs')
    // The hut, the bus stop and every arrival slot are on snow beside the main lift.
    assert.ok(onSnow(a,a.hut.x,a.hut.z))
    for(let id=0;id<5;id++){const p=arrival(a.stop,id);assert.equal(nearestArea(p.x,p.z),a);assert.ok(Math.hypot(p.x-a.stop.x,p.z-a.stop.z)<2.5)}
    for(const q of a.lifts)assert.equal(station(a,...q.line[0],1)?.id!=null,true)
  }
  const json=JSON.parse(readFileSync(new URL('../public/slopes.json',import.meta.url)))
  assert.match(json.source,/OpenStreetMap/);assert.match(json.date,/^\d{4}-\d\d-\d\d$/)
})

test('lifts carry a rider from the bottom station to the top within about 20 s',()=>{
  for(const a of areas)for(const q of a.lifts){
    const start=liftAt(q.line,0),end=liftAt(q.line,q.length)
    assert.deepEqual([start.x,start.z],q.line[0])
    assert.ok(Math.hypot(end.x-q.line.at(-1)[0],end.z-q.line.at(-1)[1])<.01)
    assert.ok(q.length/liftSpeed(q)<=20.01)
    // Heading points along the line towards the top.
    const ahead=liftAt(q.line,Math.min(q.length,5))
    assert.ok(Math.hypot(start.x-Math.sin(start.a)*Math.min(q.length,5)-ahead.x,start.z-Math.cos(start.a)*Math.min(q.length,5)-ahead.z)<.5)
  }
})

test('skis and the snowboard are ride types, not vehicles',()=>{
  assert.ok(skiing('Ski')&&skiing('Board'))
  for(const t of ['','Car','Bolt','toString',undefined])assert.equal(skiing(t),false)
  for(const t in gear){assert.equal(Object.hasOwn(vehicles,t),false);assert.equal(enclosed(t),false)}
})

test('gravity speeds a skier up downhill, and the steeper the faster',()=>{
  const speeds=[.15,.3].map(g=>{
    const s={x:0,y:0,z:0,a:0,speed:0}
    run(s,{},4,plane(g))
    assert.ok(s.z<-5&&!s.air)
    return s.speed
  })
  assert.ok(speeds[0]>3&&speeds[1]>speeds[0]*1.5)
  // On a long slope air drag caps the speed.
  const s={x:0,y:0,z:0,a:0,speed:0}
  run(s,{},120,plane(.3))
  assert.ok(s.speed<snow.top&&s.speed>15)
})

test('the real Viimsi piste speeds a skier up from the top',()=>{
  const q=areas[1].pistes.reduce((b,p)=>p.line.length>b.line.length?p:b)
  const [x,z]=q.line[0],[u,v]=q.line[1]
  const s={x,y:ground(x,z),z,a:Math.atan2(x-u,z-v),speed:0}
  const seen=[]
  for(let i=0;i<4;i++){run(s,{},1,ground);seen.push(s.speed)}
  assert.ok(seen[3]>seen[0]&&seen[3]>4,seen.join(' '))
})

test('friction, the brake and carving slow a skier; facing uphill stops one',()=>{
  const coast={x:0,y:0,z:0,a:0,speed:10},stop={x:0,y:0,z:0,a:0,speed:10},carve={x:0,y:0,z:0,a:0,speed:10}
  run(coast,{},1,plane(0));run(stop,{brake:1},1,plane(0));run(carve,{steer:1},1,plane(0))
  assert.ok(coast.speed<10&&stop.speed<coast.speed-4&&carve.speed<coast.speed)
  assert.ok(carve.a>.5)
  const up={x:0,y:0,z:0,a:0,speed:8}
  run(up,{},3,plane(-.3))
  assert.equal(up.speed,0)
  // Skating gets a skier moving on the flat, but only to a jog.
  const flat={x:0,y:0,z:0,a:0,speed:0}
  run(flat,{push:1},20,plane(0))
  assert.ok(flat.speed>3&&flat.speed<=snow.pushTop+.1)
  // Off the snow skis drag.
  const grass={x:0,y:0,z:0,a:0,speed:10}
  run(grass,{},1,plane(0),undefined,false)
  assert.ok(grass.speed<coast.speed-2)
})

test('a jump flies and lands softly, a big drop or a wall at speed is a crash',()=>{
  const s={x:0,y:0,z:0,a:0,speed:8}
  for(let i=0;i<45;i++)assert.equal(glide(s,{jump:true},1/60,plane(0)).crash,0)
  assert.ok(!s.air&&s.load===1,'held it only loads')
  let peak=0,crash=0
  for(let i=0;i<150&&(i<2||s.air);i++){crash=glide(s,{},1/60,plane(0)).crash;peak=Math.max(peak,s.y)}
  assert.equal(crash,0);assert.equal(s.air,false);assert.ok(peak>1.5&&peak<2.2,'peak '+peak)
  // Off a 12 m cliff at speed: the ground falls away, the skier flies and lands hard.
  const cliff=(x,z)=>z< -5?-12:0,fall={x:0,y:0,z:0,a:0,speed:12}
  assert.ok(run(fall,{},3,cliff)>limits.into[1])
  assert.equal(fall.speed,0)
  // A small step is a hop, not a crash.
  const step=(x,z)=>z< -5?-.6:0,hop={x:0,y:0,z:0,a:0,speed:12}
  assert.equal(run(hop,{},2,step),0)
  const wall=(x,z)=>z< -3
  assert.ok(run({x:0,y:0,z:0,a:0,speed:12},{},1,plane(0),wall)>snow.wall)
  const slow={x:0,y:0,z:0,a:0,speed:3}
  assert.equal(run(slow,{},2,plane(0),wall),0)
  assert.equal(slow.speed,0)
})

test('the slope helpers find the piste under a skier',()=>{
  const a=areas[1],q=a.pistes[0],[x,z]=q.line[0]
  assert.equal(nearestArea(x,z),a)
  assert.equal(nearestArea(0,0),undefined)
  assert.ok(along(q.line,x,z).d<1e-6)
  assert.ok(onSnow(a,x,z))
  assert.equal(onSnow(a,x+500,z),false)
})

test('the relay serves the bundled elevation grid at the slopes when the WCS is offline',async()=>{
  process.env.OFFLINE='1'
  const {data}=await import('../server/geo.mjs')
  const [x,z]=areas[1].pistes[0].line[0],i=Math.round(x/300),j=Math.round(z/300)
  const live=await data('live',i,j)
  assert.deepEqual(live.grid,dem[i+','+j])
})
