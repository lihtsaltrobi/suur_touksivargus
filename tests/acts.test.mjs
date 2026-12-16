import test from 'node:test'
import assert from 'node:assert/strict'
import {transition,toLocal,toWorld,boarding,seatOf,lengths} from '../public/acts.js'

const at=(x,z,more={})=>({x,y:0,z,a:0,ride:'',carry:false,room:'city',...more})

test('a change between two snapshots names the scene to play',()=>{
  assert.equal(transition(at(0,0),at(1,1,{ride:'Car'})),'enter')
  assert.equal(transition(at(0,0),at(1,1,{ride:'Car'}),true),'steal')
  assert.equal(transition(at(0,0),at(1,1,{ride:'Bolt'}),true),'mount')
  assert.equal(transition(at(0,0,{ride:'Van'}),at(1.5,0)),'exit')
  assert.equal(transition(at(0,0,{ride:'Moto'}),at(1.5,0)),'dismount')
  assert.equal(transition(at(0,0),at(0,0,{carry:true})),'lift')
  assert.equal(transition(at(0,0,{carry:true}),at(0,0)),'drop')
})

test('nothing is played for newcomers, long jumps, crashes or rooms',()=>{
  assert.equal(transition(undefined,at(0,0,{ride:'Car'})),null)
  assert.equal(transition(at(0,0),at(0,0,{look:2})),null)
  // Waking up at the station or the hospital also ends the ride.
  assert.equal(transition(at(0,0,{ride:'Car'}),at(90,0)),null)
  assert.equal(transition(at(0,0,{ride:'Moto'}),at(1,0,{fall:5})),null)
  // A vehicle that sinks leaves its driver swimming, without opening a door.
  assert.equal(transition(at(0,0,{ride:'Car'}),at(1,0,{swimming:true})),null)
  assert.equal(transition(at(0,0,{room:'skate'}),at(0,0,{carry:true})),null)
  assert.equal(transition(at(0,0),at(0,0,{carry:true,room:'horse'})),null)
})

test('points convert to the car frame and back, with the left door at negative x',()=>{
  const car={x:10,z:-4,a:.7},q={x:8.3,z:-2.1}
  const back=toWorld(car,toLocal(car,q))
  assert.ok(Math.hypot(back.x-q.x,back.z-q.z)<1e-9)
  // Facing -z, west is on the left.
  assert.ok(toLocal({x:0,z:0,a:0},{x:-2,z:0}).x<0)
  // Facing -x, the left side is +z.
  assert.ok(toLocal({x:0,z:0,a:Math.PI/2},{x:0,z:2}).x<0)
})

test('getting in starts where the player stood and ends inside with the door shut',()=>{
  for(const kind of ['enter','steal'])for(const side of [-1,1]){
    const start={x:side*2.4,z:1.8},seat=seatOf('Car')
    const first=boarding(kind,0,start,side,seat),last=boarding(kind,lengths[kind],start,side,seat)
    assert.deepEqual([first.x,first.z,first.door,first.visible],[start.x,start.z,0,true])
    assert.ok(Math.abs(last.x)<.5&&last.door<1e-9&&!last.visible&&last.turn===0)
    let opened=0
    for(let t=0;t<lengths[kind];t+=.02){
      const b=boarding(kind,t,start,side,seat)
      opened=Math.max(opened,b.door)
      // Nobody passes through the bodywork before the door is open.
      if(Math.abs(b.x)<1.2)assert.ok(opened>.9)
      assert.ok(b.x*side>0)
    }
  }
  // Only a theft has somebody to pull out.
  assert.equal(boarding('enter',.7,{x:-2,z:0},-1,0).pull,0)
  assert.ok(boarding('steal',.8,{x:-2,z:0},-1,0).pull>.9)
})
