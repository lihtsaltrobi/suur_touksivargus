// B1888: no house of the map stands under a ski lift's cable or in its stations.
import test from 'node:test'
import assert from 'node:assert/strict'
process.env.OFFLINE='1'
const {data}=await import('../server/geo.mjs')
const {withoutStations}=await import('../server/ski-stations.mjs')
const {areas}=await import('../public/ski.js')

test('a house on a lift goes, the one beside it and a tile far away stay',()=>{
  const [x,z]=areas[2].lifts[0].line[0],i=Math.round(x/300),j=Math.round(z/300),house=(u,v)=>({h:5,line:[[u-3,v-3],[u+3,v-3],[u+3,v+3],[u-3,v+3]]})
  assert.deepEqual(withoutStations(i,j,[house(x,z),house(x,z+40)]).map(b=>b.line[0][1]),[z+37])
  const far=[house(0,0)];assert.equal(withoutStations(0,0,far),far)
  assert.equal(withoutStations(i,j,null),null)
})
test('the bundled tiles have none at any lift end',async()=>{
  for(const a of areas)for(const q of a.lifts)for(const [x,z] of [q.line[0],q.line.at(-1)]){
    const i=Math.round(x/300),j=Math.round(z/300),{blocks=[]}=await data('tile',i,j)
    assert.equal(withoutStations(i,j,blocks).length,blocks.length,a.name)
  }
})
