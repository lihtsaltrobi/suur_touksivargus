import test from 'node:test'
import assert from 'node:assert/strict'
import {frames,world,local,burger,burgerSolids} from '../public/balta.js'
import {inside} from '../public/city.js'
import {spot,hatAt,board} from '../public/busker-rules.js'

const uv=q=>local(frames.jaam,q.x,q.z)

test('B1464: the burger front is on the pavilion wall right behind the accordion player',()=>{
  const [u,v]=uv(spot)
  assert.ok(v>burger.v0+1&&v<burger.v1,'he stands before the front');assert.ok(u<burger.u-1,'with a step to the wall')
  // On the pavilion's front wall (v -47.15 … -1.65), clear of the OOTEPAVILJON sign (v -28.4 … -20.4).
  assert.ok(burger.v0>-20.4&&burger.v1<-1.65&&Math.abs(burger.u-71.86)<.05)
  // The door is not behind him or his board.
  const [,bv]=uv(board)
  assert.ok(Math.abs(burger.door-v)>4&&Math.abs(burger.door-bv)>3)
})
test('B1464: only a thin front blocks the way; he, his hat, his board and the walk along the pavilion stay free',()=>{
  const t={solids:[],covers:[]}
  burgerSolids(t,2)
  assert.equal(t.solids.length,1);assert.equal(t.covers.length,1)
  const [wall]=t.solids,[roof]=t.covers
  assert.ok(inside(wall,...world(frames.jaam,burger.u-.1,-14),0),'the front itself is solid')
  assert.ok(wall.w<=.4,'it stands out at most 40 cm');assert.ok(roof.h>=2+2.6,'one walks under the door canopy')
  for(const q of [spot,hatAt])assert.ok(!inside(wall,q.x,q.z,.32),JSON.stringify(q))
  assert.ok(!inside(wall,board.x,board.z,.1),'the board stands free before the front')
  // The paved way before the pavilion: walking along it past the front.
  for(let v=-30;v<=-2;v+=.5)for(const u of [68,69.5])assert.ok(!inside(wall,...world(frames.jaam,u,v),.32),u+','+v)
  // And up to the door under the canopy.
  assert.ok(!inside(wall,...world(frames.jaam,burger.u-.75,burger.door),.32))
})
