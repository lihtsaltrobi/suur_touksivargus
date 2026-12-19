// B1198: the street's people react to the shared weather, the same way for every player.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frac,mood,moodAt,target,density,factor,riders,pace,shift,keen,react,flip,flipFor,chatStays,benchUse,offView,
  sledgeLoop,minutesAt,base,least,live} from '../public/weather-npc-rules.js'
import {forecast,weatherPeriod} from '../public/weather.js'
import {poseNpc,holdArm,holdFore} from '../public/npc-motion.js'

const noon=720,midnight=0
const ids=Array.from({length:2000},(_,i)=>[i*7-300,i*13+40,i].join(','))
const plain={rain:0,snowfall:0,cold:0,wind:0,night:0,sun:0,fog:0}
const wet={...plain,rain:.8,wind:.6},snowy={...plain,snowfall:.6,cold:1,wind:.5},sunny={...plain,sun:1},cold={...plain,cold:1}
const share=(list,f)=>list.filter(f).length/list.length
// Seconds of the plain (spring) cycle with a kind of weather at its height.
const at=(season,ok)=>{for(let s=0;s<weatherPeriod;s++)if(ok(forecast(s,season)))return s}

test('the same walker and the same weather give the same reaction, on any client',()=>{
  for(const id of ids.slice(0,200))for(const m of [plain,wet,snowy,sunny,cold]){
    assert.deepEqual(react(id,m,{}),react(id,{...m},{}))
  }
  assert.equal(frac('1,2,3','x'),frac('1,2,3','x'))
  assert.notEqual(frac('1,2,3','x'),frac('1,2,4','x'))
  const f=forecast(200,'autumn')
  assert.deepEqual(mood(f,'autumn',noon),mood(forecast(200,'autumn'),'autumn',noon))
  assert.equal(density(123456.5,'autumn'),density(123456.5,'autumn'))
  assert.equal(flip('a',99.3,1),flip('a',99.3,1))
})

test('rain: most open an umbrella, a lighter shower fewer, nobody on a bicycle or in uniform; they hurry',()=>{
  const out=ids.map(id=>react(id,wet,{}))
  const u=share(out,r=>r.umbrella)
  assert.ok(u>.7&&u<.9,'umbrellas in rain '+u)
  const drizzle=share(ids,id=>react(id,{...plain,rain:.15},{}).umbrella)
  assert.ok(drizzle>.1&&drizzle<u,'drizzle '+drizzle)
  assert.equal(share(ids,id=>react(id,plain,{}).umbrella),0)
  assert.ok(!ids.some(id=>react(id,wet,{},true).umbrella||react(id,wet,{},false,true).umbrella))
  assert.ok(pace(wet)>1.25&&pace(plain)===1)
  // The same people open theirs first as the rain grows.
  for(const id of ids.slice(0,300))if(react(id,{...plain,rain:.2},{}).umbrella)assert.ok(react(id,{...plain,rain:.6},{}).umbrella)
})

test('snow and cold: slower, shorter steps, hands in the pockets, fewer on bicycles; wind makes them lean',()=>{
  assert.ok(pace(snowy)<.85&&pace(cold)<1)
  const r=ids.map(id=>react(id,snowy,{}))
  assert.ok(share(r,q=>q.pockets)>.6,'pockets')
  assert.ok(r.every(q=>q.stride<1))
  assert.ok(share(r,q=>q.umbrella)<.15,'a few umbrellas in snow')
  assert.ok(riders(snowy)<.4&&riders(plain)===1&&riders(wet)<1)
  assert.ok(react(ids[0],{...plain,wind:1},{}).lean>.08&&react(ids[0],plain,{}).lean===0)
})

test('sunny warm days: everybody out, some with an ice cream; the night and mist thin the street',()=>{
  assert.equal(target(sunny),1)
  assert.equal(target(plain),base)
  const ice=share(ids,id=>react(id,sunny,{}).ice)
  assert.ok(ice>.08&&ice<.16,'ice '+ice)
  assert.ok(target(wet)<.8,'rain sends more indoors')
  assert.ok(target(snowy)<.85)
  assert.ok(target({...plain,fog:1})<target(plain))
  assert.ok(target({...wet,snowfall:1,fog:1,cold:1})>=least)
  // Mood from the real forecast: rain in autumn, snow in winter, sun only on clear spring or summer days.
  const autumnRain=moodAt(at('autumn',f=>f.rain>.5),'autumn')
  assert.ok(autumnRain.rain>.5&&autumnRain.snowfall===0)
  const winterSnow=moodAt(at('winter',f=>f.rain>.5),'winter')
  assert.ok(winterSnow.snowfall>.5&&winterSnow.rain===0&&winterSnow.cold===1)
  const clear=at('summer',f=>f.rain===0&&f.cloud<.05)
  assert.ok(mood(forecast(clear,'summer'),'summer',noon).sun>.9)
  assert.equal(mood(forecast(clear,'summer'),'summer',midnight).sun,0)
  assert.equal(mood(forecast(clear,'winter'),'winter',noon).sun,0)
})

test('the weather multiplies B1475\'s density (throng.js): 1 on a grey day, more in sun, less in rain',()=>{
  assert.equal(factor(target(plain)),1)
  assert.ok(factor(target(sunny))>1.05)
  assert.ok(factor(target(wet))<.85&&factor(target(snowy))<.9)
  const throng=readFileSync(new URL('../public/throng.js',import.meta.url),'utf8')
  assert.match(throng,/density\(rec\.spot,at\)\*factor\(weather\.density\)/)
  assert.match(throng,/riders\(weather\.mood\)/)
})

test('the density changes gradually with the shared weather and fills up again after rain',()=>{
  for(const season of ['spring','autumn','winter','summer']){
    let prev=density(0,season),lo=1,hi=0
    for(let s=1;s<weatherPeriod*2;s++){
      const d=density(s,season)
      assert.ok(Math.abs(d-prev)<.02,season+' jump at '+s+': '+prev+' -> '+d)
      prev=d;lo=Math.min(lo,d);hi=Math.max(hi,d)
    }
    assert.ok(hi-lo>.05,season+' the weather shows in the crowd')
  }
  // After the storm (ends 258 s, rain stops by ~300 s): it takes a minute or more to fill up again.
  const wetAt=density(240,'autumn'),soon=density(310,'autumn'),later=density(420,'autumn')
  assert.ok(wetAt<soon&&soon<later,[wetAt,soon,later].join(' '))
  assert.ok(later-wetAt>.1)
})

test('the walkers\' clock shift follows the pace: ahead after rain, behind on winter pavements, continuous',()=>{
  assert.equal(shift(0,'spring'),0)
  const P=weatherPeriod
  assert.ok(shift(P,'autumn')>5,'rain hurries them')
  assert.ok(shift(P,'winter')<-P*.08,'winter slows them')
  for(const season of ['autumn','winter'])for(let s=0;s<3*P;s+=.37){
    const a=shift(s,season),b=shift(s+.01,season),k=pace(moodAt(s,season))
    assert.ok(Math.abs(b-a)<.01*.5,'continuous')
    assert.ok(b-a>-.01,'walkers never walk backwards')
  }
  assert.ok(Math.abs(shift(5*P+10,'autumn')-(5*shift(P,'autumn')+shift(10,'autumn')))<1e-6)
  for(const id of ids.slice(0,50)){const k=keen(id);assert.ok(k>=.7&&k<=1.3)}
})

test('a gust turns an umbrella inside out briefly, only in strong wind, the same moment for all',()=>{
  assert.equal(flip('x',10,.3),0)
  let flips=0,longest=0,run=0
  for(let s=0;s<800;s+=.1){const f=flip('walker',s,1);if(f>0){run+=.1}else{longest=Math.max(longest,run);run=0};if(f>.99)flips++}
  assert.ok(flips>0,'it flips in a storm')
  assert.ok(longest<=flipFor+.11)
  const storm=share(ids,id=>{for(let s=0;s<80;s+=.2)if(flip(id,s,1)>.5)return true;return false})
  assert.ok(storm>.5&&storm<1,'most holders see a flip in 80 s of storm: '+storm)
})

test('street chats end in rain and snow, benches: sitters in sun, waiting in shelters in rain, sledges in winter',()=>{
  const seeds=Array.from({length:1000},(_,i)=>i*7919+3)
  assert.equal(share(seeds,s=>chatStays(s,plain)),1)
  assert.ok(share(seeds,s=>chatStays(s,wet))<.3)
  assert.ok(share(seeds,s=>chatStays(s,snowy))>.4)
  const open=Array.from({length:800},(_,i)=>({x:i*3.1,z:i*1.7})),shelters=open.map(b=>({...b,r:1.1}))
  assert.ok(share(open,b=>benchUse(b,sunny)==='sit')>.3)
  assert.equal(share(open,b=>benchUse(b,wet)),0,'the open benches empty in rain')
  assert.ok(share(shelters,b=>benchUse(b,wet)==='wait')>.5)
  assert.equal(share(shelters,b=>benchUse(b,sunny)),0)
  const sled=share(open,b=>benchUse(b,cold)==='sledge')
  assert.ok(sled>.15&&sled<.3)
  assert.equal(share(open,b=>benchUse(b,{...cold,night:1})==='sledge'),0)
  // A sledge child faces the way it goes round its loop.
  const a=sledgeLoop(0,0,5,10,{}),b=sledgeLoop(0,0,5,10.05,{})
  const vx=b.x-a.x,vz=b.z-a.z,fx=-Math.sin(a.a),fz=-Math.cos(a.a)
  assert.ok((vx*fx+vz*fz)/Math.hypot(vx,vz)>.99)
})

test('changes of who is out only off the camera\'s view',()=>{
  const view={x:0,z:0,fx:0,fz:-1}
  assert.equal(offView(view,0,-20),false)
  assert.equal(offView(view,0,20),true)
  assert.equal(offView(view,0,-80),true)
  assert.equal(minutesAt(0),720)
  assert.equal(live.density,1)
})

test('poses: umbrella arm up, hands in pockets, lean into the wind',()=>{
  const g=()=>({rotation:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}},position:{x:0,y:0,z:0,set(x,y,z){this.x=x;this.y=y;this.z=z}},quaternion:{x:0,y:0,z:0,w:1}})
  const joints=()=>({body:g(),legs:[g(),g()],shins:[g(),g()],arms:[g(),g()],forearms:[g(),g()]})
  const a=joints();poseNpc(a,1,1.3,0,{umbrella:true})
  assert.equal(a.arms[1].rotation.x,holdArm);assert.equal(a.forearms[1].rotation.x,holdFore)
  const b=joints(),c=joints();poseNpc(b,1,1.3,0,{pockets:1,lean:.1});poseNpc(c,1,1.3,0)
  assert.ok(Math.abs(b.arms[0].rotation.x)<Math.abs(c.arms[0].rotation.x)||Math.abs(c.arms[0].rotation.x)<.07)
  assert.ok(b.forearms[0].rotation.x>.3)
  assert.ok(Math.abs(b.body.rotation.x-c.body.rotation.x+.1)<1e-9)
})

test('wired: road-art.js shifts the walkers\' clock, chats.js lets the rain end talks, features load it',()=>{
  const road=readFileSync(new URL('../public/road-art.js',import.meta.url),'utf8')
  assert.match(road,/time-held(-restedFor\(time,habit\))?\+hurry\*outside\.shift/) // B1176: a habit's stops in the clock too
  assert.match(readFileSync(new URL('../public/chats.js',import.meta.url),'utf8'),/chatStays\(/)
  assert.match(readFileSync(new URL('../public/features.js',import.meta.url),'utf8'),/import '\.\/weather-npc\.js'/)
})
