import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,charged,drain,power,label,RANGE,EMPTY_POWER} from '../public/battery-rules.js'

test('a fresh scooter has 60–100% and the same for every player (B1028)',()=>{
  for(const id of ['s12.3:4.5','s-80.0:3.1','x']){
    const c=initial(id)
    assert.ok(c>=.6&&c<=1,id+' '+c)
    assert.equal(initial(id),c)
  }
})
test('a short ride does not empty even the weakest fresh battery',()=>{
  assert.ok(drain(.6,2000)>.4)
  assert.ok(drain(.6,5000)>0)
})
test('a long ride empties it and an empty scooter is slow but still moves',()=>{
  assert.equal(drain(1,RANGE+500),0)
  assert.equal(power(0),EMPTY_POWER)
  assert.equal(power(.01),1)
})
test('a parked scooter charges back over time',()=>{
  const now=1e12
  assert.equal(charged({id:'a',charge:0,parked:now},now),0)
  assert.ok(Math.abs(charged({id:'a',charge:0,parked:now-10*60000},now)-.2)<1e-9)
  assert.equal(charged({id:'a',charge:.5,parked:now-600*60000},now),1)
  assert.equal(charged({id:'a',charge:.3},now),.3)
})
test('the label shows whole percent',()=>{
  assert.equal(label(.726),'aku 73%')
  assert.equal(label(0),'aku 0%')
})
import {validState} from '../server/state.mjs'
test('the server keeps a valid scooter charge and refuses a bad one',()=>{
  const ride=o=>({'ride:s':{id:'s',type:'Bolt',x:0,z:0,a:0,...o}})
  assert.ok(validState('city',ride({charge:.42,parked:1e12})))
  assert.ok(validState('city',ride({})))
  for(const charge of [-.1,1.5,'full',NaN])assert.equal(validState('city',ride({charge})),false)
  assert.equal(validState('city',ride({parked:'now'})),false)
})

test('B2131: an electric car has a battery too, a larger one, and the others have none',async()=>{
  const {hasBattery,isCar,CAR_RANGE}=await import('../public/battery-rules.js'),{cars}=await import('../public/car-types.js')
  for(const c of cars)assert.equal(hasBattery(c.type),!!c.drive.motor,c.type)
  assert.ok(isCar('Tossutay')&&!isCar('Bolt')&&!isCar('Laada'))
  assert.equal(drain(1,CAR_RANGE/2,'Leht'),.5);assert.equal(drain(1,6000,'Bolt'),.5)
  const now=1e12;assert.ok(charged({id:'a',type:'Leht',charge:0,parked:now-10*60000},now)>charged({id:'a',type:'Bolt',charge:0,parked:now-10*60000},now)*3)
})
