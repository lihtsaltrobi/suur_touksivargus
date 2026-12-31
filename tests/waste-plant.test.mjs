// B2111: the sorting plant in the city: where its machines, its walls and its people's way are (waste-plant-rules.js, waste-plant.js)
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hall,belt,slots,desk,plantSolids} from '../public/waste-plant-rules.js'
import {machines} from '../public/waste-clean-rules.js'
import {sites,solids,at} from '../public/waste-story-places.js'
const hits=(u,v,r=.35)=>plantSolids.some(([x,z,w,d])=>Math.abs(u-x)<w/2+r&&Math.abs(v-z)<d/2+r)
test('a place for each machine on the belt, none in another',()=>{
  assert.equal(slots.length,Object.keys(machines).length)
  slots.forEach((u,i)=>{assert.ok(u-2>belt.from&&u+2<belt.to);if(i)assert.ok(u-slots[i-1]>4)})
})
test('one walks in by the gate, to every machine, to the desk and to nobody through a wall',()=>{
  const free=new Set(),key=(i,j)=>i+','+j,todo=[[0,30]]
  while(todo.length){const [i,j]=todo.pop(),k=key(i,j);if(free.has(k)||Math.abs(i)>60||Math.abs(j)>40||hits(i/2,j/2))continue;free.add(k);todo.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
  const comes=(u,v)=>free.has(key(Math.round(u*2),Math.round(v*2)))
  for(const u of slots)assert.ok(comes(u,belt.v+2.6),'machine at '+u)
  assert.ok(comes(desk.u,desk.v+1));assert.ok(!comes(0,belt.v))
  assert.ok(hits(hall.w/2,0)&&hits(0,-hall.d/2)&&hits(hall.w/2-3,hall.d/2)&&!hits(0,hall.d/2))
})
test('it is a place of the story like the others, with solids of its own',()=>{
  assert.equal(solids.jaam,plantSolids);const q=at('jaam',0,hall.d/2);assert.ok(q.z>sites.jaam.z,'open to the street')
  for(const [id,s] of Object.entries(sites))if(id!=='jaam')assert.ok(Math.hypot(s.x-sites.jaam.x,s.z-sites.jaam.z)>s.r+sites.jaam.r)
})
