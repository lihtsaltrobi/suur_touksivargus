// B2009: cars, posts and stops keep out of the houses, those that reach in from the next tile too.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mergeBlocks,dropped} from '../public/city.js'
import {nextDoor,join,part} from '../public/next-door.js'
import {openHouse,openSolids,postsOf,OPEN} from '../public/parking-house-rules.js'
import {stopSpot,clearStop,ownShelter} from '../public/stop-spots.js'
import {inside} from '../public/shapes.js'
import {level} from '../public/car-bodies.js'

const square=(x,z,w,d=w)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const tile=more=>({x:3000,z:3000,ways:[],reach:[],stops:[],fuel:[],marks:[],solids:[],height:()=>5,sources:{},...more})
const about=(l,x,z,r=0)=>l.some(b=>inside(b,x,z,r))

test('a house of the next tile is a solid only while the cars and things are placed',()=>{
  const t=tile({solids:[{line:square(2990,2990,5),h:9}],sources:{over:[{line:square(3140,3000,40),h:8}]}}),list=nextDoor(t,mergeBlocks,dropped)
  assert.equal(list.length,1);assert.equal(list[0].h,13);assert.ok(list[0].beyond)
  const own=t.solids;join(t,list)
  assert.ok(about(t.solids,3148,3010))
  part(t);assert.equal(t.solids,own);assert.equal(t.solids.length,1);assert.ok(!about(t.solids,3148,3010))
})
test('the Land Board house takes the place of the mapped one, and brings its height',()=>{
  const line=square(3140,3000,40),t=tile({sources:{over:[{line,h:8}],houses:[{line:square(3141,3000,40),h:0,beyond:true,top:21},{line:square(3000,3000,9),h:7}]}})
  const list=nextDoor(t,mergeBlocks,dropped)
  assert.equal(list.length,1);assert.equal(list[0].h,26)
})
test('a mapped car park stands open, with room for a car under it and posts to hit',()=>{
  const line=square(3000,3000,60,30),t=tile({parking:{h:[[100,100,5]]}}),b={line,h:16}
  const open=openHouse(t,b);assert.ok(open&&open.storeys===5&&open.clear>=OPEN.clear)
  assert.equal(openHouse(t,{...b,step:1}),null);assert.equal(openHouse(t,{...b,h:60}),null)
  assert.equal(openHouse(t,{line:square(3000,3000,15),h:16}),null)
  assert.equal(openHouse(tile({}),b),null)
  assert.match(dropped(t,b,[]),/B2009/);assert.equal(dropped(t,b,[],true),'')
  const [over,...posts]=openSolids(line,5,16,open)
  assert.ok(!level(over,5),'a car drives in under the storeys');assert.ok(level(posts[0],5),'and hits a post')
  const p=postsOf(line);assert.ok(p.length>20)
  for(const [x,z] of p)assert.ok(p.every(q=>q[0]===x&&q[1]===z||Math.hypot(q[0]-x,q[1]-z)>4),'a car fits between them')
})
test('a stop in a house moves out along the kerb, or loses its shelter, or goes',()=>{
  const way={line:[[2900,3000],[3100,3000]],width:7},t=tile({ways:[way]}),q=stopSpot(t,[3000,3006])
  assert.deepEqual([q.x,q.z],[3000,3006])
  const same=clearStop(t,q,true);assert.deepEqual([same.x,same.z,same.shelter],[3000,3006,true])
  const at=(line,h=9)=>{const X=line.map(p=>p[0]),Z=line.map(p=>p[1]);t.solids=[{line,h,minX:Math.min(...X),maxX:Math.max(...X),minZ:Math.min(...Z),maxZ:Math.max(...Z)}]}
  at(square(2997,3003.8,6,20));const on=clearStop(t,q,true)
  assert.ok(on.shelter&&Math.abs(on.x-3000)>=3&&!about(t.solids,on.x,on.z,.3))
  at(square(2900,3005.2,200,20));const bare=clearStop(t,q,true);assert.equal(bare.shelter,false);assert.ok(bare.z<3005)
  at(square(2900,3003,200,20));assert.equal(clearStop(t,q,true),null)
})
test('the small house mapped round a shelter is that shelter',()=>{
  const t=tile({ways:[{line:[[2900,3000],[3100,3000]],width:7}],stops:[[3000,3006,'Mari',1,true]]})
  assert.ok(ownShelter(t,{line:square(2998,3006,4,3)}))
  assert.ok(!ownShelter(t,{line:square(2990,3006,30,20)}),'a real house stays')
  assert.ok(!ownShelter(tile({...t,stops:[[3000,3006,'Mari',1,false]]}),{line:square(2998,3006,4,3)}),'no shelter mapped, the house stays')
})
