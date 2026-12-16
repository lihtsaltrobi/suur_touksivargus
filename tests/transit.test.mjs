import test from 'node:test'
import assert from 'node:assert/strict'
import {route,point,pose,nearest,advance,nextStop,unpack} from '../public/transit.js'
import {data,transit} from '../server/geo.mjs'
import {gunzipSync} from 'node:zlib'

// An L-shaped route: 100 m east, then 50 m south, stops at 40 and 120 m.
const r=route([1,'17','Kopli',[0,0,100,0,0,50],[40,120]])
test('routes unpack from deltas and measure their length',()=>{
  assert.deepEqual(unpack([5,6,1,1,-2,0]),[[5,6],[6,7],[4,7]])
  assert.equal(r.length,150)
  assert.deepEqual(r.line,[[0,0],[100,0],[100,50]])
})
test('a point along the route keeps to the right-hand side of travel',()=>{
  const a=point(r,30,1.5)
  assert.deepEqual([a.x,a.z],[30,1.5])
  const b=point(r,120,1.5)
  assert.deepEqual([b.x,b.z],[98.5,20])
  assert.deepEqual(point(r,-5),{...point(r,0)})
  assert.equal(point(r,999).z,50)
})
test('a body faces from its rear to its front and cuts the corner',()=>{
  const straight=pose(r,50,10)
  assert.deepEqual([straight.x,straight.z],[45,0])
  // Facing +x means a yaw of -90 degrees in the game's -z forward convention.
  assert.ok(Math.abs(straight.a+Math.PI/2)<1e-9)
  const corner=pose(r,105,10)
  assert.ok(corner.x>95&&corner.x<100&&corner.z>0&&corner.z<5)
})
test('the nearest point is found along the route',()=>{
  const n=nearest(r,60,-8)
  assert.equal(n.d,60);assert.equal(n.off,8)
  assert.equal(nearest(r,110,30).d,130)
  assert.equal(nextStop(r,0),0)
  assert.equal(nextStop(r,40),1)
  assert.equal(nextStop(r,130),2)
})
test('a vehicle brakes into each stop, dwells there and pulls away',()=>{
  const v={d:0,speed:0,wait:0,next:0}
  let state,t=0
  while((state=advance(v,r,.05))==='drive'&&t<60)t+=.05
  assert.equal(state,'stop');assert.equal(v.d,40);assert.equal(v.speed,0)
  assert.ok(t>5&&t<20)
  assert.equal(v.next,1);assert.equal(v.wait,7)
  for(let i=0;i<20;i++)advance(v,r,.3)
  assert.equal(v.d,40)
  for(let i=0;i<40;i++)advance(v,r,.05)
  assert.ok(v.d>40&&v.speed>0)
  while((state=advance(v,r,.05))!=='end'&&t<200)t+=.05
  assert.equal(v.d,150)
})
test('a vehicle never closes a short gap ahead and never exceeds its top speed',()=>{
  const v={d:0,speed:8,wait:0,next:0}
  advance(v,r,.1,0)
  assert.equal(v.speed,0);assert.equal(v.d,0)
  const w={d:45,speed:0,wait:0,next:1}
  for(let i=0;i<100;i++)advance(w,r,.05,Infinity,6)
  assert.ok(w.speed<=6)
})
test('bundled network has city buses, trolleybuses and trams with stops and tram tracks',async()=>{
  const {stops,routes}=JSON.parse(gunzipSync(transit))
  for(const mode of [1,2,4])assert.ok(routes.filter(r=>r[0]===mode).length>=4,'mode '+mode)
  for(const raw of routes){
    const r=route(raw)
    assert.ok(r.length>=300&&r.stops.every((d,i)=>d>=0&&d<=r.length+1&&(!i||d>r.stops[i-1])))
  }
  assert.ok(stops.length>500&&stops.every(([x,z,name,mode])=>Number.isFinite(x+z)&&name&&mode>0))
  const tile=await data('tile',1,-1)
  assert.ok(tile.stops.length>0&&tile.trams.length>0)
})
