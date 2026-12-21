import test from 'node:test'
import assert from 'node:assert/strict'
import {gentle,inCone,minGap,fair,pick,behind,drive,alight,mayPin,getUp,ramp,charge} from '../public/pursuit-rules.js'

// a=0 looks along -z: ahead is negative z.
const fast={x:0,z:0,a:0,speed:150/3.6}
const still={x:0,z:0,a:0,speed:0}

test('one or two stars are a gentle chase, three and more are not',()=>{
  assert.equal(gentle(0),false)
  assert.equal(gentle(10),true)
  assert.equal(gentle(17),true)
  assert.equal(gentle(20),true)
  assert.equal(gentle(21),false)
  assert.equal(gentle(50),false)
})

test('the cone is round the way the player drives',()=>{
  assert.equal(inCone(fast,0,-100),true)
  assert.equal(inCone(fast,30,-100),true)
  assert.equal(inCone(fast,0,100),false)
  assert.equal(inCone(fast,100,0),false)
  assert.equal(inCone({...fast,a:Math.PI/2},-100,0),true) // a quarter turn left looks along -x
})

test('at the first star the police never start ahead, nor close at speed',()=>{
  assert.equal(fair(fast,0,-200,10),false)
  assert.equal(fair(fast,0,60,10),false,'behind but too close at 150 km/h')
  assert.equal(fair(fast,0,200,10),true)
  assert.equal(fair(fast,-200,0,10),true,'a side street')
  assert.ok(minGap(fast.speed)>=140)
  assert.equal(fair(still,0,30,10),true)
  assert.equal(fair(fast,0,-20,30),true,'from three stars anywhere')
})

test('the patrol car taken is the nearest fair one',()=>{
  const cars=[{x:0,z:-60},{x:0,z:180},{x:0,z:400}]
  assert.deepEqual(pick(cars,c=>c,fast,10),{x:0,z:180})
  assert.deepEqual(pick(cars,c=>c,fast,30),{x:0,z:-60})
  assert.equal(pick([{x:0,z:-60}],c=>c,fast,10),null)
})

test('the fallback is straight behind, further at speed',()=>{
  const [x,z]=behind(fast,10)
  assert.ok(Math.abs(x)<1e-9&&z>=minGap(fast.speed))
  assert.deepEqual(behind(still,10).map(Math.round),[0,45])
})

test('gently the car follows behind, speeding up, and waits rather than meet an oncoming player',()=>{
  const car={x:0,z:200}
  const early=drive(car,fast,10,0,1),later=drive(car,fast,10,20,1)
  assert.equal(early.step,ramp.from)
  assert.equal(later.step,ramp.top)
  assert.ok(early.z>0,'heads for a spot behind the player')
  assert.equal(drive({x:0,z:-80},fast,10,3,1).step,0,'ahead of the player it waits')
  const near=drive({x:0,z:10},fast,10,30,1)
  assert.ok(near.step<=1.01,'never closer than the following gap')
  const hard=drive({x:0,z:-80},fast,30,0,1)
  assert.equal(hard.step,charge)
  assert.deepEqual([hard.x,hard.z],[0,0],'from three stars it drives at the player')
})

test('the officers get out gently only once the player has stopped',()=>{
  assert.equal(alight(5,2,fast,10),false)
  assert.equal(alight(5,2,still,10),true)
  assert.equal(alight(5,2,fast,30),true)
  assert.equal(alight(50,11,fast,10),true)
})

test('a crash at the first stars is not an arrest at once',()=>{
  assert.equal(mayPin(10,0),false)
  assert.equal(mayPin(10,getUp-.1),false)
  assert.equal(mayPin(10,getUp),true)
  assert.equal(mayPin(10,Infinity),true)
  assert.equal(mayPin(30,0),true)
})
