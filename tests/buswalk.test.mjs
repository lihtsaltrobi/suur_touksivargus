import test from 'node:test'
import assert from 'node:assert/strict'
import {cabin,clamp,toWorld,step,freeSeat,doorway,eye,validStand,section} from '../public/buswalk-rules.js'
import {standOf} from '../server/state.mjs'

const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<e,a+' ≉ '+b)
const bus=cabin(1),tram=cabin(4),coach=cabin(8)
const free=(c,x,z)=>Math.abs(x)<=c.half-c.r+1e-9&&z>=c.front-1e-9&&z<=c.back+1e-9&&!c.blocks.some(b=>Math.abs(x-b.x)<b.hx+c.r-1e-9&&Math.abs(z-b.z)<b.hz+c.r-1e-9)

test('a cabin spot follows the vehicle through turns: local to world with the section yaw',()=>{
  // Facing -z at yaw 0: +x is the right, +z the back.
  const at=toWorld(bus,[{x:10,y:2,z:20,a:0}],.5,3)
  near(at.x,10.5);near(at.z,23);near(at.y,2+bus.floor)
  // Turned a quarter left (facing -x): the right side is now -z, the back +x.
  const t=toWorld(bus,[{x:0,y:0,z:0,a:Math.PI/2}],1,2)
  near(t.x,2);near(t.z,-1);near(t.a,Math.PI/2)
  // The same cabin spot moves with the bus: shifted and turned box, same offset from the centre.
  for(const a of [0,.7,-2.4]){
    const b={x:-5,y:1,z:8,a},q=toWorld(bus,[b],.3,-4)
    near(Math.hypot(q.x-b.x,q.z-b.z),Math.hypot(.3,4))
  }
})
test('a tram rider in a later section is placed on that section',()=>{
  const boxes=[{x:0,y:0,z:0,a:0},{x:1,y:0,z:10,a:.3},{x:3,y:0,z:20,a:.6}]
  assert.deepEqual([section(tram,0),section(tram,10),section(tram,22),section(tram,99),section(tram,-9)],[0,1,2,2,0])
  const q=toWorld(tram,boxes,0,20)
  near(q.x,3);near(q.z,20);near(q.a,.6)
})
test('walking steps in the look direction and the clamp keeps you in the aisle',()=>{
  // Looking to the back (a = π), W walks to +z.
  const s=step(bus,{x:0,z:0,a:Math.PI},1,0,1.5,1)
  near(s.x,0,1e-9);near(s.z,1.5)
  // Walking on and on ends at the back bench, not through it and never out of the cabin.
  let w={x:0,z:0,a:Math.PI}
  for(let i=0;i<100;i++)w=step(bus,w,1,0,2,.1)
  assert.ok(free(bus,w.x,w.z)&&w.z>4.8&&w.z<5.1,JSON.stringify(w))
  for(const c of [bus,tram,coach])for(const [x,z] of [[9,9],[-9,-90],[0,99],[c.seats[3].x,c.seats[3].z],[.7,-2.5],[NaN,1]]){
    const q=clamp(c,x,z)
    assert.ok(free(c,q.x,q.z),JSON.stringify([x,z,q]))
  }
})
test('a free seat within reach; one where another stands is taken',()=>{
  const back=freeSeat(bus,0,5.05)
  assert.ok(back&&Math.abs(back.z-5.5)<1e-9)
  assert.equal(freeSeat(bus,0,5.05,[{x:back.x,z:back.z}])?.x===back.x,false)
  assert.equal(freeSeat(bus,0,-5.5),null)
})
test('you step out by the nearest door on the right and the camera stays inside',()=>{
  assert.deepEqual(doorway(bus,.3),{x:bus.half+1.1,z:0})
  near(doorway(tram,20.2).z,20+2.45);near(doorway(cabin('long'),9).z,9.2-2.3)
  for(const c of [bus,tram,coach])for(const a of [0,1,Math.PI,-2]){
    const e=eye(c,{x:0,z:c.back,a},.6)
    assert.ok(Math.abs(e.x)<c.walls.x&&e.z<=c.walls.back+1e-9&&e.z>=c.walls.front-1e-9&&e.y+c.floor<=c.ceil,JSON.stringify(e))
  }
})
test('the server clamps a standing spot to that kind of cabin',()=>{
  assert.equal(validStand({x:0,z:0},99),undefined)
  assert.equal(validStand({x:'a',z:0},1),undefined)
  const s=validStand({x:50,z:-50,a:7},1)
  assert.ok(free(bus,s.x,s.z)&&Math.abs(s.a-(7-2*Math.PI))<1e-3)
  assert.deepEqual(standOf('3:100',{x:0,z:1,a:0},[2,1,4,1].map((mode,index)=>({mode,index,ref:'5'}))),{x:0,z:1,a:0})
  assert.equal(standOf(undefined,{x:0,z:1},[{mode:1}]),undefined)
  // B1821: the tram of three sections is longer than the old one of two, which every other departure is.
  const lines=[1,1,4].map((mode,index)=>({mode,index,ref:index?'67':'5'})),z=id=>standOf(id,{x:0,z:99},lines).z
  assert.ok(z('2:4')>20&&z('2:5')<14&&z('2:5')>12);assert.ok(z('0:4')<6&&z('1:4')>12,'and the long bus than the short')
})
// B1408: the counter with the coffee machine half way along the coach.
test('in a coach the counter takes the place of two rows on the right and you can walk past and up to it',()=>{
  const {bar}=coach
  assert.ok(!coach.seats.some(s=>Math.abs(s.x-bar.x)<s.hx+bar.hx&&Math.abs(s.z-bar.z)<s.hz+bar.hz),'a seat in the counter')
  assert.ok(coach.seats.length>=44)
  // From the back to the front along the aisle without a stop.
  let w={x:0,z:coach.back,a:0}
  for(let i=0;i<200;i++)w=step(coach,w,1,0,1.5,.1)
  assert.ok(w.z<coach.front+.1,JSON.stringify(w))
  const at=clamp(coach,bar.x,bar.z);assert.ok(Math.abs(at.x)<.2&&free(coach,at.x,at.z))
})
test('in a coach the camera stays below the lockers over the seats and looks past your shoulder to the side',()=>{
  for(const z of [coach.front,0,coach.back])for(let a=-3;a<3.1;a+=.3){
    const e=eye(coach,{x:0,z,a},.3)
    assert.ok(e.z<=coach.walls.back+1e-9&&e.z>=coach.walls.front-1e-9)
    if(Math.abs(e.x)>.6)assert.ok(e.y<=coach.shelf+1e-9,'in the locker '+e.y)
  }
  assert.ok(eye(coach,{x:0,z:1,a:-Math.PI/2}).z>1.3)
})
