// B1670: the tile worker's street work (tile-prep-rules.js) gives what city.js made of the same tile itself, also
// after the copy to the page (structured clone), and the pool falls back to a plain fetch without workers.
import test from 'node:test'
import assert from 'node:assert/strict'
import {joinStreets,prepLayer} from '../public/tile-prep-rules.js'
import {smoothWays} from '../public/smooth-rules.js'
import {pushApart,streetEdges} from '../public/road-joins.js'
import {unpack as unpackStreet} from '../public/rounds.js'
import {layer} from '../public/tile-pool.js'
import {data,bundled} from '../server/geo.mjs'

// What city.js assemble() did before B1670, step by step.
function before(ways,n,beyond,at){
  const j=pushApart(smoothWays(ways)),medians=streetEdges(j.ways,j.forks,at)
  return {ways:j.ways.slice(0,n),reach:j.ways.slice(n),beyond,forks:j.forks,medians}
}
test('B1670 the joined streets of bundled tiles are the same from the worker as from the page',async()=>{
  const sample=[[-1,-1],[0,-1],[1,-1],[2,2],[-3,2],[0,2],[4,1]].filter(([i,j])=>bundled(i,j))
  assert.ok(sample.length>=4,'tiles bundled: '+sample.length)
  for(const [i,j] of sample){
    const tile=await data('tile',i,j),copy=structuredClone(tile)
    const want=before([...tile.ways,...tile.reach||[]],tile.ways.length,(tile.beyond||[]).map(unpackStreet),[i*300,j*300])
    const got=structuredClone(prepLayer('tile',copy,i,j)).joined
    assert.deepEqual(got,want,i+','+j)
  }
})
test('B1670 live OSM streets keep every way their own, and other layers pass untouched',()=>{
  const ways=[{line:[[0,0],[50,0],[100,10]],width:7},{line:[[50,0],[50,60]],width:5}]
  const d=prepLayer('streets',{ways:structuredClone(ways)},0,0)
  assert.deepEqual(d.joined,before(structuredClone(ways),Infinity,undefined,[0,0]))
  assert.equal(d.joined.reach.length,0)
  assert.deepEqual(prepLayer('streets',{ways:[]}),{ways:[]})
  assert.deepEqual(prepLayer('houses',[1,2]),[1,2])
  assert.equal(joinStreets([],0,[]).ways.length,0)
})
test('B1670 without module workers the pool fetches and parses on the page',async t=>{
  t.mock.method(globalThis,'fetch',async path=>path==='/tile/1/2?v=10'?{ok:true,status:200,json:async()=>({ways:[]})}:{ok:false,status:404})
  assert.deepEqual(await layer('tile',1,2),{ok:true,status:200,data:{ways:[]}})
  assert.deepEqual(await layer('terrain',1,2),{ok:false,status:404,data:undefined})
})
