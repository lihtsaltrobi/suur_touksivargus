import test from 'node:test'
import assert from 'node:assert/strict'
import {helipad,heli,craft,stepHeli,touchdown,canLeave,tilt,validHeli,validCraft} from '../public/heli-rules.js'
import {validState} from '../server/state.mjs'

const flat=()=>0,open=()=>false
// Steps at 60 Hz; returns every event seen.
const fly=(h,input,seconds,ground=flat,blocked=open)=>{const seen=[];for(let i=0;i<seconds*60;i++){const e=stepHeli(h,input,1/60,ground,blocked);if(e)seen.push(e);if(e==='crash')break}return seen}

test('the rotor spins up on the pad before the craft lifts off, then it climbs',()=>{
  const h=craft({x:0,z:0,a:0})
  fly(h,{rise:1},1)
  assert.ok(h.landed&&h.y===0&&h.spin<1)
  fly(h,{rise:1},5)
  assert.ok(!h.landed&&h.y>15,'climbed '+h.y)
})

test('W flies along the heading, A turns left and the nose dips',()=>{
  const h=Object.assign(craft({x:0,z:0,a:0}),{y:40,landed:false,spin:1})
  fly(h,{forward:1},5)
  assert.ok(h.z< -60&&Math.abs(h.x)<1&&Math.abs(h.y-40)<1,'moved to '+h.z)
  assert.ok(tilt(h).p<0)
  const a=h.a;fly(h,{turn:1},1)
  assert.ok(h.a>a)
})

test('holding Shift sets the craft down softly; a fast drop bounces and a dive wrecks it',()=>{
  const h=Object.assign(craft({x:0,z:0,a:0}),{y:30,landed:false,spin:1})
  const seen=fly(h,{rise:-1},20)
  assert.ok(h.landed&&canLeave(h)&&h.y===0&&seen.includes('land')&&!seen.includes('bump'),seen.join())
  const fast={...craft({x:0,z:0}),landed:false,vy:-6,y:0}
  assert.equal(touchdown(fast,0),'bump');assert.ok(fast.vy>0&&!fast.landed)
  assert.equal(touchdown({...craft({x:0,z:0}),landed:false,vy:-heli.bump-1},0),'crash')
  assert.equal(touchdown({...craft({x:0,z:0}),landed:false,vy:-1,vx:9},0),'bump')
  assert.ok(!canLeave({...h,landed:false}))
})

test('a roof counts as ground and a wall bounces a slow craft but wrecks a fast one',()=>{
  const wall=(x,y,z)=>z< -20&&y<30
  const slow=Object.assign(craft({x:0,z:-19,a:0}),{y:10,landed:false,spin:1,vz:-5})
  assert.ok(fly(slow,{},1,flat,wall).includes('bump')&&slow.z>-20)
  const fast=Object.assign(craft({x:0,z:-15,a:0}),{y:10,landed:false,spin:1,vz:-20})
  assert.ok(fly(fast,{forward:1},2,flat,wall).includes('crash'))
  const roof=Object.assign(craft({x:0,z:0}),{y:14,landed:false,spin:1})
  fly(roof,{rise:-1},10,()=>12)
  assert.ok(roof.landed&&roof.y===12)
})

test('the server keeps only a bounded rotor snapshot and a well-formed parked craft',()=>{
  assert.deepEqual(validHeli({s:3,p:-2,r:.1}),{s:1,p:-.5,r:.1})
  assert.equal(validHeli({s:'1',p:0,r:0}),undefined)
  assert.equal(validHeli(null),undefined)
  const parked={x:helipad.x,y:0,z:helipad.z,a:0}
  assert.ok(validCraft(parked)&&validCraft({...parked,owner:7}))
  assert.ok(!validCraft({...parked,owner:'7'})&&!validCraft({...parked,y:NaN})&&!validCraft({...parked,extra:1}))
  assert.ok(validState('city',{heli:{...parked,owner:3}}))
  assert.ok(!validState('city',{heli:{...parked,a:'x'}}))
})
