// B1188 (M121): the traffic goes by joined lanes from street to street. A car followed over many junctions never jumps,
// keeps to its side of every street and is at the same place for every player. (Queues: jams.test.mjs.)
import test from 'node:test'
import assert from 'node:assert/strict'
import {network,edgeBetween,drive} from '../public/traffic.js'

// Four by four streets 120 m apart, each a line with a point at every crossing.
const at=[0,120,240,360],ways=()=>[...at.map(z=>({line:at.map(x=>[x,z]),width:7})),...at.map(x=>({line:at.map(z=>[x,z]),width:7}))]
const speed=9,dt=.05
function trip(seed){const nodes=network(ways());return drive(nodes,edgeBetween(nodes,[0,120],[120,120]),[0,120],seed,5,900,speed)}

test('B1188 a car over many junctions: no jump, always on the right side of the street',()=>{
  let crossed=0
  for(let seed=0;seed<12;seed++){
    const path=trip(seed);let last=null,streets=new Set(),side=0,mid=0
    for(let t=0;t<path.seconds-dt;t+=dt){
      const q=path.at(t);if(q.gone){last=null;continue}
      if(last){
        const d=Math.hypot(q.x-last.x,q.z-last.z);assert.ok(d<speed*dt*2+.05,'seed '+seed+' jumps '+d.toFixed(2)+' m at '+t.toFixed(1))
        // Well between two crossings: along x at some z, or along z at some x.
        const u=((q.x%120)+120)%120,v=((q.z%120)+120)%120,dx=q.x-last.x,dz=q.z-last.z,near=w=>Math.min(w,120-w)
        if(near(u)>25&&near(v)<4&&Math.abs(dx)>Math.abs(dz)*5){
          streets.add('h'+Math.round(q.z/120)+Math.floor(q.x/120));const off=(v>60?v-120:v)*Math.sign(dx);mid++;if(off>.5)side++
        }else if(near(v)>25&&near(u)<4&&Math.abs(dz)>Math.abs(dx)*5){
          streets.add('v'+Math.round(q.x/120)+Math.floor(q.z/120));const off=-(u>60?u-120:u)*Math.sign(dz);mid++;if(off>.5)side++
        }
      }
      last=q
    }
    assert.ok(mid>50);assert.equal(side,mid,'seed '+seed+' on the wrong side for '+(mid-side)+' of '+mid)
    crossed=Math.max(crossed,streets.size)
  }
  assert.ok(crossed>=4,'over several junctions: '+crossed)
})
test('B1188 two players see the same car at the same place at any time',()=>{
  for(const seed of [1,5,9]){const a=trip(seed),b=trip(seed);for(const t of [3,47.3,212,9000.5]){const p=a.at(t),q=b.at(t);assert.deepEqual([p.x,p.z,p.a],[q.x,q.z,q.a])}}
})
