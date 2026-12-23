// B1958: with the phone in the hand one looks through one's own eyes, and gets the chosen view back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {eyesUp,rise} from '../public/phone-view-rules.js'
import {bonnet} from '../public/first-person-rules.js'
import {mode,eyesOnly,way,overRoof,phoneTime,time,smooth} from '../public/camera-blend-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const held={open:true,tilted:true}

test('the eyes only with the phone open in the hand',()=>{
  assert.equal(eyesUp(held),true)
  assert.equal(eyesUp({}),false);assert.equal(eyesUp({open:true}),false,'the plain phone: small window, touch, WebGPU');assert.equal(eyesUp({tilted:true}),false,'sinking')
})
test('every way out: death, arrest, a wall, a film, a seat, a craft, the drone, binoculars and the camera app; and back in after it',()=>{
  for(const o of [{down:true},{caught:true},{hanging:true},{film:true},{aboard:true},{craft:true},{drone:true},{bino:true},{app:'camera'},{open:false},{tilted:false}]){
    assert.equal(eyesUp({...held,...o}),false,JSON.stringify(o));assert.equal(eyesUp(held),true)
  }
  for(const app of ['home','messages','taxi','wall','work'])assert.equal(eyesUp({...held,app}),true,app)
})
test('worked out every frame before the camera is placed, from the open dialog itself, so nothing is left behind',()=>{
  const s=read('phone-view.js');assert.match(s,/onFrame\(499,\(\)=>throughEyes\(eyesUp\(\{open:box\.open,tilted:up&&!!at,/)
  assert.doesNotMatch(read('first-person.js').match(/export const throughEyes=.*/)[0],/localStorage|view=/)
})
test('one glide for the phone: only the eyes differ; as fast as the hand',()=>{
  assert.ok(eyesOnly(mode({}),mode({first:true}))&&eyesOnly(mode({ride:'Car',first:true}),mode({ride:'Car'})))
  assert.ok(!eyesOnly(mode({}),mode({})));assert.ok(!eyesOnly(mode({}),mode({ride:'Car',first:true})));assert.ok(!eyesOnly(mode({}),mode({room:'arena',first:true})))
  assert.ok(Math.abs(phoneTime-rise)<.05&&phoneTime<time)
})
test('the way ends exactly where it should, straight on foot',()=>{
  const a={x:1,y:2,z:3},b={x:0,y:1.6,z:0}
  for(const over of [null,4])for(const eye of ['a','b']){assert.deepEqual(way(a,b,0,over,eye),a);assert.deepEqual(way(a,b,1,over,eye),b)}
  assert.deepEqual(way(a,b,.5),{x:.5,y:1.8,z:1.5})
})
test('in a vehicle the camera goes over the roof, in and out, from near and from far',()=>{
  const cars=[['Car',true,0,1.5,2.4],['Van',true,0,2.5,2.8],['Truck',true,3.4,3.6,4.3],['Bolt',false,0,1.95,.9]]
  for(const [type,enclosed,bulk,top,reach] of cars)for(const back of enclosed?[7.7+bulk,17]:[3.8,8]){
    const e=bonnet(type,enclosed,bulk),eye={x:0,y:e.up,z:-e.ahead},behind={x:.9,y:2.6,z:back}
    for(const [a,b,end] of [[behind,eye,'b'],[eye,behind,'a']]){
      const h=overRoof(a,b,end,top,reach);assert.ok(h<7,type+' '+h)
      for(let t=0;t<=1;t+=.02){const q=way(a,b,smooth(t),h,end),inside=Math.hypot(q.x,q.z)<reach&&Math.hypot(q.x,q.z+e.ahead)>.5;if(inside)assert.ok(q.y>top,type+' '+back+' '+end+' '+q.y)}
    }
  }
})
test('the driver’s view stands before the windscreen of the van, the pickup and the lorry, and above the fist on the scooter’s bar',()=>{
  const car=bonnet('Car',true)
  for(const [t,bulk] of [['Van',0],['SUV',0],['Hiiluks',0],['Truck',3.4]]){const b=bonnet(t,true,bulk);assert.ok(b.ahead>car.ahead&&b.up>car.up,t)}
  assert.ok(bonnet('Bolt',false).up>bonnet('Bike',false).up+.2)
  bonnet('Van',true).up=0;assert.ok(bonnet('Van',true).up>1,'a copy each time')
})
test("the lent view: first person while it lasts, the chosen one untouched",()=>{
  const s=read('first-person.js')
  assert.match(s,/export const firstPerson=\(\)=>view==='first'\|\|eyes/);assert.match(s,/export const cinematic=\(\)=>view==='cine'&&!eyes/)
  assert.match(s,/export const lent=\(\)=>eyes&&view!=='first'/)
  assert.equal(s.match(/setItem/g).length,1,'only the , key keeps a view')
})
test('the hand is asked for at the start, before the city, but not on a touch screen',()=>{
  const s=read('phone-view.js'),at=s.indexOf("if(!matchMedia('(pointer:coarse)').matches)hand.load()");assert.ok(at>s.indexOf('onSetup(')&&at<s.indexOf('const early='))
})
