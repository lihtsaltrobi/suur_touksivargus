import test from 'node:test'
import assert from 'node:assert/strict'
import {arm,drone,buyDrone,buyBomb,confiscate} from '../public/weapons.js'
import {stepBomb,landing} from '../public/grenade.js'
import {validShots,allowGrenade,droneOf} from '../server/state.mjs'
import {keyCode} from '../public/touch.js'

// The flight model draws with three.js, which needs no browser to import.
const {stepDrone,close}=await import('../public/drone.js')
const home={x:0,y:0,z:0},flat=()=>0,open=()=>false
const fresh=()=>({x:0,y:5,z:0,a:0,vx:0,vy:0,vz:0})
const fly=(d,input,seconds,ground=flat,blocked=open)=>{for(let i=0;i<seconds*60;i++)stepDrone(d,input,1/60,home,ground,blocked);return d}

test('a drone is bought once with three bombs, more bombs need a drone, and an arrest takes the bombs',()=>{
  const s=arm({health:100,money:1000,ammo:90})
  assert.equal(buyBomb(s),false)
  assert.ok(buyDrone(s));assert.equal(buyDrone(s),false)
  assert.deepEqual([s.money,s.drone,s.bombs],[1000-drone.price,true,drone.bombs])
  for(let i=0;i<9;i++)buyBomb(s)
  assert.equal(s.bombs,drone.max)
  confiscate(s);assert.deepEqual([s.drone,s.bombs],[true,0])
  assert.equal(buyDrone(arm({money:10})),false)
})
test('W flies where the drone faces and D to its right, and it coasts to a stop',()=>{
  const d=fly(fresh(),{forward:1},2)
  assert.ok(d.z<-15&&Math.abs(d.x)<.01,JSON.stringify(d))
  const right=fly({...fresh(),a:Math.PI/2},{side:1},2)
  assert.ok(right.z<-15&&Math.abs(right.x)<.1,JSON.stringify(right))
  fly(d,{},3);assert.ok(Math.hypot(d.vx,d.vz)<.01)
})
test('the drone keeps within radio range, under the ceiling, above the ground and out of buildings',()=>{
  const far=fly(fresh(),{forward:1,rise:1},30)
  assert.ok(Math.hypot(far.x,far.z)<=drone.range+1e-6&&Math.hypot(far.x,far.z)>drone.range-1)
  assert.equal(far.y,drone.ceiling)
  assert.equal(fly(fresh(),{rise:-1},9,()=>3).y,3.5)
  const wall=(x,y,z)=>z<-10&&y<20
  assert.ok(fly(fresh(),{forward:1},9,flat,wall).z>=-10)
  assert.ok(fly({...fresh(),y:25},{forward:1},9,flat,wall).z<-100)
})
test('a bomb falls with the speed of the drone and bursts on the ground or on a roof',()=>{
  const g={x:0,y:20,z:0,vx:0,vy:0,vz:-10}
  let t=0;while(!stepBomb(g,1/60,flat,open)&&t<9)t+=1/60
  assert.ok(t>1.5&&t<1.9,String(t));assert.ok(Math.abs(g.y-.1)<1e-9);assert.ok(g.z<-15&&g.z>-19)
  const spot=landing([0,20,0,0,0,-10],flat,open)
  assert.ok(Math.abs(spot.z-g.z)<.8,spot.z+' '+g.z)
  const roof=landing([0,20,0,0,0,0],flat,(x,y)=>y<8)
  assert.ok(roof.y>=8&&roof.y<10)
})
test('only buildings near the drone are asked about a bomb',()=>{
  const house={x:30,z:0,w:6,d:6},line={line:[[90,0],[99,9]],minX:90,maxX:99,minZ:0,maxZ:9}
  assert.deepEqual([close(house,0,0,40),close(house,90,0,40),close(line,60,0,40),close(line,0,0,40)],[true,false,true,false])
})
test('the server takes a drone only from a pilot on foot in the city and within range',()=>{
  const pos={room:'city',x:0,y:0,z:0,drone:{x:50,y:20,z:0,a:1,extra:'x'}}
  assert.deepEqual(droneOf(pos),{x:50,y:20,z:0,a:1})
  for(const bad of [{room:'arena'},{ride:'Car'},{seat:{with:2}},{x:500},{drone:null},{drone:{x:1}},{drone:{x:1,y:2,z:3,a:'1'}},{drone:{x:1,y:900,z:3,a:1}}])
    assert.equal(droneOf({...pos,...bad}),undefined,JSON.stringify(bad))
})
test('a bomb counts only from the own drone, and then blasts once near its drop',()=>{
  const me={x:0,z:0,drone:{x:50,y:20,z:0,a:0}},list=[],bomb={bomb:[50,19.6,0,0,0,-14]},boom={boom:[50,.1,-24]}
  assert.equal(validShots(bomb),true);assert.equal(validShots({bomb:[1,2]}),false)
  assert.equal(allowGrenade(list,bomb,{x:0,z:0},0),false)
  assert.equal(allowGrenade(list,{bomb:[0,19.6,0,0,0,0]},me,0),false)
  assert.equal(allowGrenade(list,boom,me,0),false)
  assert.ok(allowGrenade(list,bomb,me,1000))
  assert.equal(allowGrenade(list,bomb,me,1300),false)
  assert.equal(allowGrenade(list,{boom:[50,.1,-60]},me,2000),false)
  assert.ok(allowGrenade(list,boom,me,2600));assert.equal(allowGrenade(list,boom,me,2700),false)
})
test('the touch button for the drone presses the digit key',()=>{
  assert.deepEqual([keyCode('6'),keyCode('E'),keyCode('Space')],['Digit6','KeyE','Space'])
})
