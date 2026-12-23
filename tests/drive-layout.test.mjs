// B1143 (M072): one engine, three layouts: front, rear and all-wheel drive share its pull out differently and none has more.
import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicles} from '../public/motion.js'
import {drive} from '../public/physics.js'

const plain=vehicles.Car
// The same car with each layout: {speed, side, yaw, line} after `seconds`.
function run(layout,{speed,throttle=1,steer=0,hold=1,seconds}){
  vehicles.Car={...plain,drive:layout}
  try{
    const p={x:0,y:0,z:0,a:0,ride:'Car',speed};let slid=0
    for(let i=0;i<seconds*60;i++){drive(p,throttle,1/60,[],[],{steer,hold});slid=Math.max(slid,Math.abs(p.drift||0))}
    return {speed:p.speed,turned:Math.abs(p.a),slid,x:p.x,z:p.z}
  }finally{vehicles.Car=plain}
}
const all=o=>Object.fromEntries(['front','rear','all'].map(k=>[k,run(k,o)]))

test('B1143 on a dry road at speed the pull is the engine\'s: all four wheels do not get it twice',()=>{
  const {front,rear,all:four}=all({speed:25,seconds:4})
  assert.ok(front.speed>27)
  for(const q of [rear,four])assert.ok(Math.abs(q.speed-front.speed)<.15,[front,rear,four].map(q=>q.speed.toFixed(2)).join())
})
test('B1143 from a stand on ice all four wheels get away best',()=>{
  const {front,rear,all:four}=all({speed:0,hold:.22,seconds:4})
  assert.ok(four.speed>front.speed*1.2&&four.speed>rear.speed*1.2,[front,rear,four].map(q=>q.speed.toFixed(2)).join())
})
test('B1143 with the foot down in a slippery bend the front one runs wide and the rear one turns in with its tail out',()=>{
  const {front,rear,all:four}=all({speed:9,steer:.6,hold:.3,seconds:2.5}),text=[front,rear,four].map(q=>q.turned.toFixed(2)+'/'+q.slid.toFixed(3)).join(' ')
  assert.ok(rear.turned>front.turned*1.05,text);assert.ok(rear.slid>front.slid,text)
  assert.ok(four.turned>=Math.min(front.turned,rear.turned)&&four.speed>=Math.min(front.speed,rear.speed),text)
})
test('B1143 every car says how it is driven',()=>{
  for(const [name,s] of Object.entries(vehicles))if(s.mass&&s.power)assert.ok(['front','rear','all'].includes(s.drive),name)
})
