// B2114: the cab of a lorry: its rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles,controls,gearing,RETARD} from '../public/motion.js'
import * as C from '../public/cab-rules.js'

const run=(p,s,pedal=1,o={})=>{for(let t=0;t<s;t+=1/60){controls(p,pedal,0,0,1/60,o.grade||0)}return p}
const rig=o=>({ride:'Rig',x:0,z:0,a:0,speed:0,...o})

test('every lorry has the same cab, and no other vehicle',()=>{
  assert.deepEqual(Object.keys(C.lorries).sort(),['BinLorry','Rig','Timber','Truck'])
  for(const t in C.lorries)assert.ok(vehicles[t].mass)
  assert.equal(C.isLorry('Car'),false);assert.equal(C.isLorry(''),false);assert.equal(C.isLorry('constructor'),false)
})
test('by hand the gear stays the one chosen, by itself it changes',()=>{
  const auto=run(rig(),25);assert.ok(auto.gear>2)
  const hand=run(rig({byHand:2}),25),top=gearing(vehicles.Rig)[1]
  assert.equal(hand.gear,2);assert.ok(hand.speed<top*1.05&&hand.speed>top*.9,'it pulls to the limiter of that gear and no further')
  delete hand.byHand;run(hand,1);assert.ok(hand.gear>2,'back to the automatic at once')
})
test('too low a gear holds the lorry back, a high one pulls away slowly',()=>{
  const fast=rig({speed:18,gear:3,byHand:3}),free=rig({speed:18,gear:6,byHand:6});run(fast,2,0);run(free,2,0)
  assert.ok(fast.speed<free.speed-1)
  assert.ok(run(rig({byHand:6}),6).speed<run(rig({byHand:1}),6).speed)
})
test('the retarder has three steps, each stronger, and lets go on the throttle',()=>{
  const v=[0,1,2,3].map(n=>run(rig({speed:20,gear:6,retard:n}),4,0).speed)
  assert.ok(v[0]>v[1]&&v[1]>v[2]&&v[2]>v[3]);assert.equal(RETARD.length,4)
  assert.equal(run(rig({speed:12,gear:5,retard:3}),2,1).speed,run(rig({speed:12,gear:5}),2,1).speed)
  assert.deepEqual([0,1,2,3].map(C.nextStep),[1,2,3,0]);assert.equal(C.retardWords.length,4)
  const down=n=>run(rig({speed:14,gear:6,retard:n}),10,0,{grade:-.09}).speed
  assert.ok(down(0)>14.5&&down(2)<down(0)-3,'it holds it down a hill')
  assert.ok(run(rig({speed:3,gear:1,retard:3}),20,0).speed>=0,'and never pushes it backwards')
})
test('who asks too much of the engine gets a cough and the right gear',()=>{
  const s={};let r=null,t=0;while(!r&&t<5){r=C.labour(s,{type:'Rig',gear:6,speed:.5,pedal:1},.05);t+=.05}
  assert.ok(t>=C.STALL-.06&&t<C.STALL+.2);assert.equal(r.gear,1)
  for(const o of [{gear:1,speed:0,pedal:1},{gear:6,speed:20,pedal:1},{gear:6,speed:1,pedal:0}]){const q={};for(let i=0;i<99;i++)assert.equal(C.labour(q,{type:'Rig',...o},.05),null)}
  assert.equal(C.shifted('Rig',1,-1),1);assert.equal(C.shifted('Rig',6,1),6);assert.equal(C.shifted('Rig',3,1),4)
  assert.equal(C.fitting('Truck',0),1);assert.equal(C.fitting('Truck',24),6)
  assert.equal(C.advice('Rig',1,gearing(vehicles.Rig)[0]),1);assert.equal(C.advice('Rig',6,4),-1);assert.equal(C.advice('Rig',6,20),0)
})
test('an indicator goes off after its own turn, not after a small correction',()=>{
  let s=C.point({side:0},1);assert.equal(s.side,1)
  for(let i=0;i<30;i++)C.indicate(s,{turn:.004,steer:.05,speed:10},.03)
  assert.equal(s.side,1)
  for(let i=0;i<60;i++)C.indicate(s,{turn:.02,steer:.6,speed:6},.03)
  assert.equal(s.side,1,'not while the wheel is still over')
  C.indicate(s,{turn:0,steer:0,speed:6},.03);assert.equal(s.side,0)
  s=C.point({side:0},-1);for(let i=0;i<60;i++)C.indicate(s,{turn:.02,steer:.6,speed:6},.03)
  assert.equal(s.side,-1,'a turn the other way is not the one it was for')
  assert.equal(C.point(s,-1).side,0,'the same key again puts it off');assert.equal(C.point(s,1).side,1)
  assert.ok(C.lit(0)&&!C.lit(C.BLINK*.6)&&C.lit(C.BLINK))
})
test('the needles go from end to end and never past it',()=>{
  assert.equal(C.needle(0),C.SPAN);assert.equal(C.needle(1),-C.SPAN);assert.equal(C.needle(9),-C.SPAN)
  assert.equal(C.dials({speed:25,rpm:.5}).length,4);assert.ok(Math.abs(C.dials({speed:60/3.6})[0])<1e-9)
})
test('the brakes use air, and it sighs once at a stop',()=>{
  const s={};let n=0
  for(let v=8;v>0;v-=.1)n+=C.airOf(s,{brake:1,speed:v},.05)
  assert.ok(s.air<1&&s.air>.45)
  for(let i=0;i<100;i++)n+=C.airOf(s,{brake:0,speed:0},.05)
  assert.equal(n,1)
  for(let i=0;i<400;i++)n+=C.airOf(s,{brake:0,speed:0},.05);assert.equal(s.air,1);assert.equal(n,1)
  assert.ok(C.fuelOf(.5,1000)<.5&&C.fuelOf(.1,1000)>.9)
})
test('the pennant leans out of a bend, comes to rest and stays within its bounds',()=>{
  const s=C.hang();for(let i=0;i<200;i++)C.swing(s,3,0,1/60)
  assert.ok(s.a[0]>.2&&Math.abs(s.a[1])<1e-9);for(let i=0;i<900;i++)C.swing(s,0,0,1/60)
  assert.ok(Math.abs(s.a[0])<.01);for(let i=0;i<300;i++){C.swing(s,99,-99,.075);assert.ok(Math.abs(s.a[0])<=1&&Math.abs(s.b[1])<=1.2)}
})
test('one mirror a picture at most, by turns, none that is out of sight',()=>{
  const s=[],n=[0,0];for(let i=0;i<600;i++){const k=C.nextMirror(s,i/60);if(k>=0)n[k]++}
  assert.ok(n[0]>=80&&n[0]<=150&&Math.abs(n[0]-n[1])<3,n.join())
  assert.equal(C.nextMirror([],1,{seen:[false,false]}),-1);assert.equal(C.nextMirror([],1,{seen:[false,true]}),1)
  assert.ok(C.MIRROR.wide<=256&&C.MIRROR.high<=384)
  assert.deepEqual(C.inSight(0,.78),[true,true],'both are in a wide picture straight ahead');assert.deepEqual(C.inSight(2.6,.78),[false,false])
})
test('the head turns as far as the bunk and no further round',()=>{
  assert.equal(C.gaze(9,.126).yaw,C.NECK);assert.equal(C.gaze(-9,.126).yaw,-C.NECK)
  assert.ok(C.gaze(.9,.126).x<C.EYE.x&&C.gaze(-.9,.126).x>C.EYE.x)
  let w=0;for(let i=0;i<120;i++)w=C.wider(-1,w,1/60);assert.ok(w>9);for(let i=0;i<120;i++)w=C.wider(5,w,1/60);assert.ok(w<.1)
})
test('the small screen',()=>{
  assert.deepEqual(C.screen({gear:4,speed:12,set:80/3.6,left:123456,minutes:845,retard:2}),{gear:'A4',set:'80 km/h',left:'123 km',clock:'14:05',retard:'R2'})
  assert.equal(C.screen({gear:3,byHand:true,speed:5,tip:1}).gear,'3▲');assert.equal(C.screen({gear:-1,speed:-1}).gear,'R');assert.equal(C.screen({}).gear,'N');assert.equal(C.screen({left:850}).left,'0,8 km'.replace('0,8',(.85).toFixed(1).replace('.',',')))
  assert.equal(C.clock(-5),'23:55')
})
test('high beams are answered seldom and only by one who comes towards one',()=>{
  const q={ahead:60,side:3,facing:-1};assert.equal(C.answers(q,60,.1),true);assert.equal(C.answers(q,10,.1),false);assert.equal(C.answers(q,60,.9),false)
  assert.equal(C.answers({...q,facing:1},60,.1),false);assert.equal(C.answers({...q,ahead:-20},60,.1),false)
  assert.ok(C.daylight(1,0)>C.daylight(1,1)*3&&C.dimmer(C.daylight(1,0))===0&&C.dimmer(C.daylight(0,0))>.9)
})
