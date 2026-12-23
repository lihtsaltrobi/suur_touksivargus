import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {network,edgeBetween,drive} from '../public/traffic.js'
import {passingCars} from '../public/city.js'
import {T} from '../public/art.js'

function oneWay(){
  const line=[[0,0],[70,0]],nodes=network([{line,width:7,oneway:true}])
  return drive(nodes,edgeBetween(nodes,...line),line[0],0,()=>true,320,7)
}
test('B1440: a visible one-way end waits even through multiple trip periods',()=>{
  const path=oneWay(),end=p=>p.x>50
  assert.ok(path.at(9.9,end).x>69)
  for(const time of [10.1,14,42]){
    const q=path.at(time,end)
    assert.ok(q.stopped&&Math.abs(q.x-70)<.001)
  }
  assert.ok(path.at(42.1,()=>false).gone)
  assert.ok(path.at(48.2,()=>false).x<2)
})
test('B1440: a player looking at the start during the last frame of the gap prevents a pop-in',()=>{
  const path=oneWay()
  assert.ok(path.at(15.99,()=>false).gone)
  assert.ok(path.at(16.1,p=>p.x<10).gone)
  assert.ok(path.at(35,p=>p.x<10).gone)
  const q=path.at(35.1,()=>false)
  assert.ok(!q.gone&&q.x>0&&q.x<1)
})
function tile(){
  return {dynamic:new T.Group(),cars:[],traffic:[()=>{}]}
}
function add(t,x){
  const actor=new T.Group(),car={id:'0,0,2',actor,tick:()=>actor.position.x++}
  actor.position.x=x;t.dynamic.add(actor)
  t.cars.push(car);t.traffic.push(car.tick)
  return car
}
test('B1440: a rapid return to a tile keeps one actor, one clock and one obstacle',()=>{
  const pass=passingCars(new T.Group(),p=>p.x<20)
  const home=tile(),other=tile(),back=tile(),car=add(home,3),copy=add(back,0)
  pass.move(home,other)
  other.traffic.forEach(tick=>tick())
  pass.move(other,tile(),true)
  pass.move(tile(),back,true)
  back.traffic.forEach(tick=>tick())
  assert.equal(car.actor.position.x,5)
  assert.equal(car.actor.parent,back.dynamic)
  assert.equal(copy.actor.parent,null)
  assert.deepEqual(back.cars,[car])
  assert.equal(back.traffic.length,2)
  car.actor.position.x=30;pass.release()
  assert.equal(back.cars.length,1)
})
test('B1440: a passing car leaves no obstacle or callback once out of view',()=>{
  const pass=passingCars(new T.Group(),p=>p.x<20)
  const home=tile(),other=tile(),car=add(home,19)
  pass.move(home,other);pass.release()
  assert.equal(other.cars[0],car)
  car.tick();pass.release()
  assert.equal(car.actor.parent,null)
  assert.equal(other.cars.length,0)
  assert.equal(other.traffic.length,1)
})
test('B1884: a new tile keeps its own exotic away while another one is still passing, and has it otherwise',()=>{
  const pass=passingCars(new T.Group(),p=>p.x<20),home=tile(),other=tile(),back=tile()
  const car=add(home,3),plain=add(back,1),own=add(back,2)
  car.type=own.type='Sport';plain.type='Car';plain.id='0,0,3';own.id='0,0,46'
  pass.move(home,other);pass.move(tile(),back,true)
  assert.deepEqual(back.cars,[plain]);assert.equal(back.traffic.length,2);assert.equal(own.actor.parent,null);assert.deepEqual(other.cars,[car])
  car.actor.position.x=50;pass.release()
  const again=tile(),next=add(again,2);next.type='Sport';next.id='0,0,46'
  pass.move(tile(),again,true);assert.deepEqual(again.cars,[next])
})
test('a tile built again counts its rush hour cars, its walkers and its exotic anew, not on top of the last time',()=>{
  // roads() adds to t.jams and t.throng and stops at the tier's cap; the new tile inherits from the old one until it is done.
  const line=readFileSync(new URL('../public/city.js',import.meta.url),'utf8').split('\n').find(l=>l.includes('t=Object.assign(Object.create(tile0)'))
  for(const key of ['exotic:null','jams:0','throng:0'])assert.ok(line.includes(key),key)
})
