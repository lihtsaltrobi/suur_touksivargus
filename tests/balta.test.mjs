import test from 'node:test'
import assert from 'node:assert/strict'
import {frames,world,local,covered,excluded,owns,speakerSpots,buffers} from '../public/balta.js'
import {T} from '../public/art.js'
import {inside} from '../public/city.js'
import {stops} from '../public/rail.js'
import {project} from '../public/projection.js'

test('site frames convert both ways',()=>{
  for(const f of Object.values(frames))for(const [u,v] of [[0,0],[12.5,-3],[-40,22]]){
    const [x,z]=world(f,u,v),[a,b]=local(f,x,z)
    assert.ok(Math.abs(a-u)<1e-9&&Math.abs(b-v)<1e-9)
  }
  // The station's long axis follows the tracks towards the buffers (northeast).
  const [x,z]=world(frames.jaam,10,0)
  assert.ok(x>frames.jaam.x&&z<frames.jaam.z)
})

test('both waiting passengers belong to their actual deck slab only',()=>{
  const spots=speakerSpots(15,40,-37.6,-31)
  assert.equal(spots.length,2)
  assert.deepEqual(speakerSpots(-10,15,-37.6,-31),[])
  assert.deepEqual(speakerSpots(15,40,-27.5,-21.1),[])
  for(const p of spots){
    assert.deepEqual(world(frames.jaam,27.5+p.x,-34.3+p.z),p.at)
    assert.ok(Math.abs(p.x)<12.5&&Math.abs(p.z)<3.3)
  }
})

test('B1072: all six buffer stops block both faces and the rubber pads but leave the platform gaps open',()=>{
  const t={solids:[]},g=new T.Group()
  g.position.y=3.5
  buffers(t,g)
  assert.equal(t.solids.length,6)
  for(const [i,b] of t.solids.entries()){
    const u=g.children[i].position.x+56,v=g.children[i].position.z-48.5
    assert.equal(b.h,4.7)
    for(const d of [-1,1]){
      assert.ok(inside(b,...world(frames.jaam,u-.54,v+d*.75),0))
      assert.ok(inside(b,...world(frames.jaam,u+.39,v+d*1.19),0))
      const path=world(frames.jaam,u,v+d*2)
      assert.ok(!t.solids.some(w=>inside(w,...path)))
    }
  }
})

test('the station and market footprints replace generic blocks there only',()=>{
  // OpenStreetMap: Toompuiestee 37 and Balti jaama turg (Kopli 1).
  assert.ok(covered(...project([24.73721,59.43996])))
  assert.ok(covered(...project([24.73508,59.44118])))
  const station=[[140,-139],[126,-160],[180,-196],[202,-206],[210,-202],[186,-187],[196,-171],[142,-135],[140,-139]]
  const market=[[-59,-347],[25,-356],[139,-288],[67,-239],[-24,-290],[-59,-347]]
  const hotel=[[123,-125],[121,-121],[125,-115],[92,-94],[84,-107],[120,-130],[123,-125]]
  assert.ok(excluded(station))
  assert.ok(excluded(market))
  assert.equal(excluded(hotel),false)
  // Boarding at Balti jaam, the office and the tram stop stay open.
  assert.equal(covered(stops[0].x,stops[0].z,2),false)
  assert.equal(covered(0,0,30),false)
  assert.equal(covered(frames.tram.x,frames.tram.z,3),false)
})

test('tile ownership matches the 300 m streaming grid',()=>{
  assert.ok(owns({x:0,z:-300},-149,-160))
  assert.ok(owns({x:300,z:-300},157,-166))
  assert.equal(owns({x:0,z:-300},157,-166),false)
})
