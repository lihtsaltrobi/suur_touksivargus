// B2133: a car answers the wheel at once and firmly: its nose does not swing far past the way it goes nor whip back when the
// wheel is let go, and its body leans in one swing. The numbers of every kind: node dev/steer-bench.mjs; docs/physics.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import {run,answer,turns} from '../dev/steer-bench.mjs'

const kinds=['Car','SUV','Van','Sport']
test('B2133 the wheel hard over at 60 to 130 km/h: the nose turns at once and is held to the way',()=>{
  // It was 54, 125 and 317 % too far (Car 90, Car 130, Sport 130).
  const most={60:10,90:15,130:30}
  for(const type of kinds)for(const kmh of [60,90,130]){
    const rows=run(type,kmh,t=>t<2?1:0,3.5),yaw=answer(rows,'yaw',0,2,1),name=type+' '+kmh
    assert.ok(yaw.t63<.25,name+' answers in '+yaw.t63);assert.ok(yaw.over<most[kmh],name+' over '+yaw.over)
    assert.ok(Math.max(...rows.map(r=>Math.abs(r.side)))<9,name+' slides')
    const back=Math.min(...rows.filter(r=>r.t>2).map(r=>r.yaw))
    assert.ok(back>-6,name+' whips back '+back)
  }
})
test('B2133 a car that a knock set turning goes on turning: only the tyres are held back',async()=>{
  const {drive}=await import('../public/physics.js'),p={ride:'Car',x:0,y:0,z:0,a:0,speed:10,side:0,yaw:3}
  for(let i=0;i<6;i++)drive(p,0,1/60,[],[],{steer:0})
  assert.ok(p.a>.1,'turned '+p.a)
})
test('B2133 the body leans some 4 degrees at 1 g and is still after one swing, at 30 frames a second too',()=>{
  for(const fps of [30,60])for(const type of kinds){
    const rows=run(type,90,t=>t<2?1:0,3.5,fps),bend=rows.filter(r=>r.t<2),after=rows.filter(r=>r.t>2),name=type+' at '+fps
    const roll=answer(rows,'roll',0,2,.15),g=bend.at(-1).g
    assert.ok(roll.end/g>2&&roll.end/g<5.5,name+' leans '+roll.end/g+' a g');assert.ok(roll.over<20,name+' over '+roll.over)
    assert.ok(turns(bend,'roll',.15)<=1&&turns(after,'roll',.15)<=1,name+' rocks')
    assert.ok(Math.min(...after.map(r=>r.roll))>-1,name+' is thrown to the other side')
  }
})
