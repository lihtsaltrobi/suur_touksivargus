// B1767: where the poles of the traffic lights stand (signal-places-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {settle,TWIN} from '../public/signal-places-rules.js'
import {stopLines} from '../public/jams-rules.js'
import {network} from '../public/traffic.js'
import {asphalt} from '../public/streets.js'

// Pärnu mnt as two one-way carriageways 14 m apart, crossed by a street 9 m wide.
const down={line:[[0,-200],[0,0],[0,200]],width:11,lanes:3,oneway:true,name:'Pärnu mnt',noise:72}
const up={line:[[14,200],[14,0],[14,-200]],width:11,lanes:3,oneway:true,name:'Pärnu mnt',noise:72}
const cross={line:[[-150,0],[0,0],[14,0],[150,0]],width:9,name:'Liivalaia',noise:70}
const make=()=>{const ways=[down,up,cross];return {lights:stopLines(network(ways)),under:asphalt(ways)}}
const poles=l=>l.flatMap(s=>s.arms.filter(a=>!a.off).map(a=>a.pole))
// Crossings on both carriageways north of the junction (crossings-rules.js walkOf).
const crossings=[{x:0,z:-8,dx:0,dz:1,hw:5.5,half:2},{x:14,z:-8,dx:0,dz:1,hw:5.5,half:2}]

test('no pole stands on a carriageway and every way in keeps one light',()=>{
  const {lights,under}=make()
  assert.ok(lights.length>=2)
  settle(lights,under,crossings)
  for(const p of [...poles(lights),...lights.flatMap(s=>s.walks)])assert.ok(!under(p.x,p.z,{bridge:false},0),JSON.stringify(p))
  for(const s of lights)for(const a of s.arms)
    assert.ok(poles(lights).some(p=>Math.cos(p.a-a.pole.a)>.6&&Math.hypot(p.x-a.line.x,p.z-a.line.z)<25))
})
test('one pole for each light, and the heads only where there is a crossing',()=>{
  const {lights,under}=make();settle(lights,under,crossings)
  const l=poles(lights)
  for(const p of l)for(const q of l)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>=TWIN||Math.cos(p.a-q.a)<=.7)
  const heads=lights.flatMap(s=>s.walks)
  assert.ok(heads.length>0&&heads.length<=4)
  for(const h of heads){
    // By the end of a crossing, looking back across it.
    const c=crossings.reduce((b,o)=>Math.hypot(o.x-h.x,o.z-h.z)<Math.hypot(b.x-h.x,b.z-h.z)?o:b)
    assert.ok(Math.hypot(c.x-h.x,c.z-h.z)<11)
    assert.ok(Math.sin(h.a)*(c.x-h.x)>0,'faces the road')
  }
  const bare=make();settle(bare.lights,bare.under,[]);assert.equal(bare.lights.flatMap(s=>s.walks).length,0)
})
test('the order the junctions come in does not matter',()=>{
  const a=make(),b=make();settle(a.lights,a.under,crossings);settle([...b.lights].reverse(),b.under,crossings)
  assert.deepEqual(poles(a.lights),poles(b.lights))
})
