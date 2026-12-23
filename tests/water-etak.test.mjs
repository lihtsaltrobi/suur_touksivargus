import test from 'node:test'
import assert from 'node:assert/strict'
import {waterOf,validWater,cut,band,clip} from '../server/water.mjs'
import {elevationCache} from '../server/elevation.mjs'
import {data} from '../server/geo.mjs'
import {inPond} from '../public/sea.js'

// A stubbed WFS: answers each ETAK layer from features in L-EST97, records what it was asked.
const E=500000,N=6500000
const wfs=(byLayer,asked=[])=>async url=>{
  asked.push(url)
  const layer=/typeNames=etak:(\w+)/.exec(url)[1]
  return {json:async()=>({type:'FeatureCollection',features:byLayer[layer]||[]})}
}
const sq=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]
const opts=(get,overpass=async()=>null)=>({E,N,get,inverse:(x,z)=>[24+x/1e5,59-z/1e5],project:([lon,lat])=>[(lon-24)*1e5,(59-lat)*1e5],overpass})

test('B1491: an ETAK lake comes in world metres, clipped to its tile, its island kept and a ditch left out',async()=>{
  const asked=[]
  // Tile 2,-3 spans x 450..750, z -1050..-750, i.e. L-EST97 E 500450..500750, N 6500750..6501050.
  const lake={geometry:{type:'Polygon',coordinates:[sq(E+500,N+800,E+900,N+900),sq(E+520,N+820,E+540,N+840)]}}
  const river={geometry:{type:'LineString',coordinates:[[E+460,N+1000],[E+700,N+1000]]},properties:{tyyp:10,telje_tyyp:10,laius:30}}
  const ditch={geometry:{type:'LineString',coordinates:[[E+460,N+960],[E+700,N+960]]},properties:{tyyp:50,telje_tyyp:10,laius:20}}
  const culvert={geometry:{type:'LineString',coordinates:[[E+460,N+940],[E+700,N+940]]},properties:{tyyp:10,telje_tyyp:20,laius:30}}
  const w=await waterOf(2,-3,opts(wfs({e_202_seisuveekogu_a:[lake],e_203_vooluveekogu_j:[river,ditch,culvert]},asked)))
  assert.equal(w.src,'etak')
  assert.ok(asked.every(u=>u.includes('bbox=500330,6500630,500870,6501170,EPSG:3301')),asked[0]) // the tile's box and 120 m round it (B1743)
  assert.equal(asked.length,3)
  assert.ok(validWater(w))
  const t={x:600,z:-900,ways:[],ponds:w.ponds}
  assert.equal(w.ponds.length,2)
  assert.equal(inPond(t,600,-850),true) // lake: N+850 is z -850
  assert.equal(inPond(t,530,-830),false) // its island
  assert.equal(inPond(t,600,-950),false) // between lake and river
  assert.equal(inPond(t,600,-1001.5),true) // the 5 m river
  assert.equal(inPond(t,600,-1004),false)
  assert.equal(inPond(t,600,-960),false) // a ditch is dry land
  assert.equal(inPond(t,600,-940),false) // and a culvert under the road
  // Clipped at the tile's east edge plus 2 m, not at the lake's 900.
  assert.ok(Math.max(...w.ponds[0][0].filter((v,k)=>k%2===0))<=752)
})
test('B1491: clipping, river bands and the cache check',()=>{
  assert.equal(clip([[0,0],[10,0],[10,10]],20,20,30,30),null)
  assert.deepEqual(clip([[0,0],[10,0],[10,10],[0,10]],5,-5,20,20).length,4)
  assert.deepEqual(cut([[sq(0,0,3,3)]],0,0),[]) // under 30 m² is a puddle
  const b=band([[0,0],[10,0],[10,10]],4)[0]
  assert.equal(b.length,6)
  assert.deepEqual(b[0].map(Math.round),[0,2])
  assert.ok(validWater({ponds:[]})) // a dry tile is cached too
  assert.ok(!validWater({ponds:[[[0,0,1]]]}))
  assert.ok(!validWater(null))
  assert.ok(!validWater({ponds:[[[0,0,1,1,NaN,2]]]}))
})
test('B1491: OSM water when the WFS fails, nothing at all offline',async()=>{
  const broken=async()=>{throw Error('upstream 503')}
  const geom=[[0,0],[100,0],[100,100],[0,100],[0,0]].map(([x,z])=>({lon:24+x/1e5,lat:59-z/1e5}))
  const overpass=async q=>(assert.match(q,/natural=water/),{elements:[{type:'way',tags:{natural:'water'},geometry:geom},{type:'way',tags:{natural:'water',water:'fountain'},geometry:geom}]})
  const w=await waterOf(0,0,opts(broken,overpass))
  assert.equal(w.src,'osm')
  assert.equal(w.ponds.length,1)
  assert.equal(inPond({x:0,z:0,ways:[],ponds:w.ponds},50,50),true)
  await assert.rejects(waterOf(0,0,opts(broken)),/overpass/)
  await assert.rejects(waterOf(0,0,opts(async()=>{throw Error('offline')},overpass)),/offline/)
})
test('B1491: a tile asks upstream once, then the cache answers; a city tile keeps its bundled water',async()=>{
  const cache=elevationCache(':memory:',{table:'water_v1',valid:validWater,what:'water'})
  let calls=0
  const fetch=async()=>(calls++,{ponds:[],src:'etak'})
  await cache.get('5,5',fetch);await cache.get('5,5',fetch)
  assert.equal(calls,1)
  await assert.rejects(cache.get('6,6',async()=>({ponds:'x'})),/Invalid water/)
  cache.close()
  const {ponds,src}=await data('water',0,0) // B1743: the shore levels (bed) come with it
  assert.deepEqual({ponds,src},{ponds:[],src:'bundled'})
})
