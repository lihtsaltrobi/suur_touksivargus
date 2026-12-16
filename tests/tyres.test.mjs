import test from 'node:test'
import assert from 'node:assert/strict'
import {wheelAt,wheelHit,tyreEffect,validTyres,flatCount} from '../public/tyres.js'
import {drive} from '../public/physics.js'
import {T,vehicle} from '../public/art.js'
import {applyCheat} from '../public/cheat.js'
import {validState,validShots} from '../server/state.mjs'

// A car facing -z at the origin: its left side is -x, the front is -z.
const car={type:'Car',x:0,y:0,z:0,a:0}
test('a shot through a wheel names that tyre, the nearer one first',()=>{
  const fl=wheelAt(car,0),rr=wheelAt(car,3)
  assert.ok(fl.x<0&&fl.z<0&&rr.x>0&&rr.z>0)
  // From the left, level with the hubs: the near left tyre, not the far right one.
  assert.equal(wheelHit(car,[-8,fl.y,fl.z,8,fl.y,fl.z]).wheel,0)
  assert.equal(wheelHit(car,[8,rr.y,rr.z,-8,rr.y,rr.z]).wheel,3)
  // Down at the right rear tyre from a standing shooter behind and to the side.
  assert.equal(wheelHit(car,[4,1.25,6,rr.x,rr.y,rr.z]).wheel,3)
  // Down over the near front tyre through the doors: the body stops it before the far one.
  assert.equal(wheelHit(car,[3,2.2,-1.35,fl.x,fl.y,fl.z]),null)
  assert.equal(wheelHit(car,[3,1.25,-1.35,-fl.x,fl.y,fl.z]).wheel,1)
  // Over the bonnet, or stopping short, misses.
  assert.equal(wheelHit(car,[-8,1.2,-1.35,8,1.2,-1.35]),null)
  assert.equal(wheelHit(car,[-8,fl.y,fl.z,-3,fl.y,fl.z]),null)
  // Turned a quarter to the left, the front left tyre sits at +z.
  const turned=wheelAt({...car,a:Math.PI/2},0)
  assert.ok(Math.abs(turned.x+1.35)<1e-9&&Math.abs(turned.z-.921)<1e-9)
  assert.equal(wheelHit({type:'Bolt',x:0,z:0,a:0},[-8,.2,0,8,.2,0]),null)
  assert.equal(wheelHit({type:'Bus',x:0,y:0,z:0,a:0},[-8,.48,-4.6,8,.48,-4.6]).wheel,0)
})
test('each flat costs speed and power, and pulls towards its side',()=>{
  const none=tyreEffect(0),one=tyreEffect(1),all=tyreEffect(15)
  assert.deepEqual([none.speed,none.power,none.pull,none.n],[1,1,0,0])
  assert.ok(one.speed<1&&one.power<1&&one.grip[0]<1&&one.grip[1]===1)
  assert.ok(one.pull>0&&tyreEffect(2).pull<0&&tyreEffect(4).pull>0&&tyreEffect(4).pull<one.pull)
  assert.equal(tyreEffect(3).pull,0)
  assert.ok(all.speed<=.2&&all.n===4&&flatCount(15)===4)
  assert.ok(validTyres(0)&&validTyres(15)&&!validTyres(16)&&!validTyres(-1)&&!validTyres(1.5))
})
// Full throttle, hands off the wheel, for five seconds.
function straight(tyres,ride='Car'){
  const p={ride,x:0,y:0,z:0,a:0,tyres}
  for(let i=0;i<300;i++)drive(p,1,1/60,[],[])
  return p
}
test('with a flat front left tyre the car runs off to the left and slower',()=>{
  const good=straight(0),fl=straight(1),fr=straight(2),four=straight(15)
  assert.ok(Math.abs(good.x)<.01&&Math.abs(good.a)<1e-6)
  assert.ok(fl.x< -1&&fl.a>.1,'drifts left: x '+fl.x+' heading '+fl.a)
  assert.ok(fr.x>1&&fr.a< -.1)
  assert.ok(Math.hypot(fl.x,fl.z)<Math.hypot(good.x,good.z)*.95)
  assert.ok(Math.abs(four.speed)<6&&Math.abs(four.speed)<Math.abs(good.speed)/2,'crawls at '+four.speed)
  // Two flats on the rear axle slow the van without pulling it to one side.
  const van=straight(12,'Van')
  assert.ok(Math.abs(van.x)<.3&&van.speed<straight(0,'Van').speed)
})
test('flat tyres are drawn, travel through the room state and the cheat pumps them up',()=>{
  // The body leans down onto the flat front left corner, which gets a squashed tyre.
  const {tilt,flat}=vehicle(new T.Group(),'Car',undefined,0,1).userData
  assert.ok(tilt.rotation.z>0&&tilt.rotation.x<0&&tilt.position.y<0&&flat.children.length===2)
  assert.equal(vehicle(new T.Group(),'Car').userData.flat,undefined)
  vehicle(new T.Group(),'Van',undefined,3,15)
  const ride={id:'a',type:'Car',x:0,z:0,a:0}
  assert.ok(validState('city',{'ride:a':{...ride,tyres:5}}))
  assert.equal(validState('city',{'ride:a':{...ride,tyres:16}}),false)
  assert.ok(validShots({tyre:{to:3,wheel:2}}))
  assert.equal(validShots({tyre:{to:3,wheel:4}}),false)
  assert.equal(validShots({tyre:{to:'x',wheel:1}}),false)
  const p={ride:'Car',wear:2,tyres:9},stats={health:10,money:0}
  applyCheat(stats,p)
  assert.equal(p.tyres,0)
})
