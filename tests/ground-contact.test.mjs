// B1142 (M069): a vehicle on four wheels stands on the ground under them, pitched along it and rolled across it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {maxRoll,track,roadRoll,lie,settle} from '../public/ground-contact-rules.js'
import {vehicles} from '../public/motion.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
// A point of the body (local, the vehicle faces -z) in the world for rotation order YXZ: roll, then pitch, then yaw.
function world([x,y,z],{pitch,roll},yaw){
  ;[x,y]=[x*Math.cos(roll)-y*Math.sin(roll),x*Math.sin(roll)+y*Math.cos(roll)]
  ;[y,z]=[y*Math.cos(pitch)-z*Math.sin(pitch),y*Math.sin(pitch)+z*Math.cos(pitch)]
  return [x*Math.cos(yaw)+z*Math.sin(yaw),y,-x*Math.sin(yaw)+z*Math.cos(yaw)]
}

test('B1142 four wheels have a track to roll on, one-track vehicles none', () => {
  assert.ok(Math.abs(track('Car')-1.65)<1e-9);assert.ok(track('Truck')>2);assert.ok(track('Quad')>0)
  for(const t of ['Moto','Bike','Bolt','Skate','Cargo','Nope'])assert.equal(track(t),0,t)
})

test('B1142 on a sloping plane all four wheels touch it, whichever way the car faces', () => {
  const plane=(x,z)=>.12*x+.07*z,type='Car',L=vehicles[type].wheelbase/2,W=track(type)/2
  for(const yaw of [0,.6,Math.PI/2,2.5,-1.9]){
    const g=lie(type,10,-4,yaw,plane)
    for(const [u,v] of [[-W,-L],[W,-L],[-W,L],[W,L]]){
      const [dx,dy,dz]=world([u,0,v],g,yaw),under=plane(10+dx,-4+dz)-plane(10,-4)
      assert.ok(Math.abs(dy-under)<.02,`${yaw} ${u} ${v}: ${dy} vs ${under}`)
    }
    const flat=Math.max(...[[-W,-L],[W,-L],[-W,L],[W,L]].map(([u,v])=>{const [dx,,dz]=world([u,0,v],{pitch:0,roll:0},yaw);return Math.abs(plane(10+dx,-4+dz)-plane(10,-4))}))
    assert.ok(flat>.1,'level it would miss')
  }
})

test('B1142 a wall or a seam is cut at the most roll, nothing is no roll, a kerb tips over a moment', () => {
  assert.equal(roadRoll('Car',0,0,0,(x)=>x>0?5:0),maxRoll);assert.equal(roadRoll('Car',0,0,0,()=>NaN),0);assert.equal(roadRoll('Moto',0,0,0,x=>x),0)
  assert.ok(roadRoll('Car',0,0,0,x=>x>0?.12:0)>.05,'one side up on a kerb')
  assert.equal(settle(undefined,.2,.016),.2);const s=settle(0,.2,.016);assert.ok(s>0&&s<.2);assert.ok(Math.abs(settle(0,.2,1)-.2)<1e-4) // B1052: exact decay, there after a long frame
})

test('B1142 the players\', the parked and the traffic\'s vehicles are rolled, and the figure lean leaves a vehicle\'s roll alone', () => {
  assert.ok(read('sync.js').includes("o.roll=tiltTo(o.roll,roadRoll(q.ride,o.position.x,o.position.z,a,floor),dt)\n      o.rotation.set(pitch,a,o.roll,'YXZ')".replace(/\n/g,read('sync.js').includes('\r\n')?'\r\n':'\n')))
  assert.ok(read('rides.js').includes("v.a,depth?o.rotation.z:roadRoll(v.type,v.x,v.z,v.a,floor)+(v.wear===3?.103:0),'YXZ')"))
  const pc=read('parked-cars.js');assert.ok(pc.includes('q.roll=roadRoll(q.type,q.x,q.z,q.a,height)')&&pc.includes('lean.set(q.tilt||0,q.a,q.roll||0)'))
  assert.ok(read('road-art.js').includes("const g=groundLie(type,X,Z,actor.rotation.y,(x,z)=>heightAt(x,z,up+1.5));actor.rotation.order='YXZ'"))
  assert.ok(read('body-lean.js').includes('if(o.rotation.z&&!q?.ride)o.rotation.z=0'))
})
