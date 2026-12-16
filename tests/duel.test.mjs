import test from 'node:test'
import assert from 'node:assert/strict'
import {next,knock,rivals,out,corner,GATE,AFTER,PAUSE} from '../public/plugins/duel/rules.js'
import {ring,manifest} from '../public/plugins/duel/index.js'
import {spot} from '../public/venues.js'
import {data} from '../server/geo.mjs'
import {inside,distance} from '../public/city.js'

test('a match starts once two players wait and takes exactly those two',()=>{
  assert.equal(next(null,[4],0),null)
  const {duel}=next(null,[4,7,9],100)
  assert.deepEqual(duel,{pair:[4,7],wins:{},round:0,start:100+PAUSE,winner:null,done:0})
  assert.equal(next(duel,[4,7,9],200),null)
  assert.ok(!rivals(duel,4,7,100)&&rivals(duel,4,7,duel.start)&&!rivals(duel,4,9,duel.start)&&!rivals(duel,9,4,duel.start))
})
test('two knockouts win the match, and a leaver forfeits',()=>{
  let d=next(null,[1,2],0).duel
  d=knock(d,2,5000).duel
  assert.deepEqual([d.wins,d.round,d.winner],[{1:1},1,null])
  assert.equal(knock(d,3,5000),null)
  d=knock(d,1,6000).duel;d=knock(d,2,7000).duel
  assert.deepEqual([d.wins,d.winner,d.done],[{1:2,2:1},1,7000+AFTER])
  assert.equal(knock(d,1,7100),null)
  // A finished match stays until both have stepped out, then the next pair can start.
  assert.equal(next(d,[1,2],7000+AFTER),null)
  assert.equal(next(d,[2,3],7000+2*AFTER+1).duel.pair.join(),'2,3')
  const fresh=next(null,[1,2],0).duel
  assert.equal(next(fresh,[2],10,500),null)
  const left=next(fresh,[2],10).duel
  assert.deepEqual([left.winner,left.forfeit],[2,true])
})
test('both fighters come back out at the marker, apart from each other',()=>{
  const m=spot(manifest.at),[a,b]=[0,1].map(i=>ring.world(out(i).x,out(i).z))
  for(const q of [a,b])assert.ok(Math.hypot(q.x-m.x,q.z-m.z)<2)
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1.5)
  // Corners are inside the ropes, the gate outside them.
  for(const i of [0,1])assert.ok(Math.max(Math.abs(corner(i).x),Math.abs(corner(i).z))<3)
  assert.ok(GATE.z>4.5)
})
test('the Kopli ring stands clear of buildings, roads and rails',async()=>{
  const t=await data('tile',Math.round(ring.x/300),Math.round(ring.z/300))
  for(const b of t.blocks||[])assert.ok(!inside({line:b.line,minX:-Infinity,maxX:Infinity,minZ:-Infinity,maxZ:Infinity},ring.x,ring.z,6))
  for(const w of t.ways)assert.ok(distance(w.line,ring.x,ring.z)>w.width/2+4,w.name)
  for(const l of [...t.trams||[],...t.rails||[]])assert.ok(distance(l,ring.x,ring.z)>10)
})
