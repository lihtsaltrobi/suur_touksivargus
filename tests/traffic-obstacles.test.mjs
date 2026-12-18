import test from 'node:test'
import assert from 'node:assert/strict'
import {trafficObstacles,clearance,sidestep} from '../public/spacing.js'

const car=(x,y,z,a)=>({actor:{position:{x,y,z},rotation:{y:a}}})

test('traffic sees a snapshot until the next frame, including heading and road level',()=>{
  const pool=[],out=[],origin={x:0,y:0,z:0},v=car(0,0,-8,Math.PI)
  const tiles=[{walkers:[],cars:[v]}]
  trafficObstacles(out,pool,[],tiles)
  const first=out[0]
  Object.assign(v.actor.position,{x:1,y:3,z:-6})
  v.actor.rotation.y=.5
  assert.deepEqual(first,{x:0,y:0,z:-8,a:Math.PI,ride:true,flow:true,v:0,queued:false})
  assert.equal(clearance(origin,0,false,out),8-2.22-2.4-.65)
  assert.equal(sidestep(origin,0,out),2.15)
  trafficObstacles(out,pool,[],tiles)
  assert.equal(out[0],first)
  assert.deepEqual(first,{x:1,y:3,z:-6,a:.5,ride:true,flow:true,v:0,queued:false})
  assert.equal(clearance(origin,0,false,out),Infinity)
  assert.equal(sidestep(origin,0,out),0)
})

test('traffic preserves ordering and reuses slots as tiles and stolen cars change',()=>{
  const out=[],pool=[],p={},w=car(1,2,3,0),v=car(4,5,6,0),other=car(7,8,9,1)
  const tiles=[{walkers:[w],cars:[v]},{walkers:[],cars:[other]}]
  trafficObstacles(out,pool,[p],tiles)
  assert.deepEqual(out,[p,w.actor.position,pool[0],pool[1]])
  assert.notEqual(pool[0],pool[1])
  out.push({hard:true})
  v.stolen=true
  trafficObstacles(out,pool,[],tiles)
  assert.deepEqual(out,[w.actor.position,{x:7,y:8,z:9,a:1,ride:true,flow:true,v:0,queued:false}]) // B1192: v and queued for the car behind
  assert.equal(out[1],pool[0])
  trafficObstacles(out,pool,[],[])
  assert.deepEqual(out,[])
  v.stolen=false
  trafficObstacles(out,pool,[],tiles)
  assert.equal(pool.length,2)
  assert.equal(out[2],pool[1])
})
