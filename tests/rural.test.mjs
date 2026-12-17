// B1400: villages come from server/rural.bin, so they have houses and roads with Overpass down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {encode,decode} from '../server/rural-tiles.mjs'

process.env.OFFLINE='1'
const {data,tileOrigin,fuelStations}=await import('../server/geo.mjs')
const tileOf=(x,z)=>[Math.round(x/300),Math.round(z/300)]

test('the compact rural tile gives back the city archive shape',()=>{
  const tile={ways:[{line:[[-310.4,601.2],[-250,640.7]],width:5.5,name:'Küla tee',bridge:true,surface:'gravel',passage:false},
    {line:[[-300,600],[-299.9,580]],width:2,name:''}],blocks:[{line:[[-290,610],[-280,610],[-280,620],[-290,610]],h:6.4}]}
  const names=new Map(),packed=encode(-1,2,tile,names)
  assert.deepEqual(decode(-1,2,JSON.parse(JSON.stringify(packed)),[...names.keys()]),tile)
})
test('an archived village tile has houses and roads with Overpass off',async()=>{
  for(const [x,z] of [[-15718.9,43935.7],[-16970,59742],[1625,30259]]){ // Varbola, Märjamaa, Kohila
    const [i,j]=tileOf(x,z),tile=await data('tile',i,j)
    assert.match(tileOrigin(i,j),/rural/)
    assert.ok(tile.blocks.length>=5&&tile.blocks.every(b=>b.h>=2&&b.h<=70&&b.line.length>=4),i+','+j)
    assert.ok(tile.ways.length>=3&&tile.ways.every(w=>w.line.length>=2&&w.width>0))
  }
  // The city and belt archives still serve their own tiles.
  assert.match(tileOrigin(0,0),/cities/)
})
test('petrol stations reach beyond Tallinn with made-up chains only',async()=>{
  const far=fuelStations.filter(([x,z])=>Math.hypot(x,z)>40000)
  assert.ok(far.length>200,far.length)
  const tartu=fuelStations.find(([x,z])=>Math.hypot(x-117571,z-115120)<4000)
  assert.ok(tartu)
  const tile=await data('tile',...tileOf(tartu[0],tartu[1]))
  assert.ok(tile.fuel.some(r=>r[0]===tartu[0]&&r[1]===tartu[1]))
  assert.doesNotMatch(JSON.stringify(far),/neste|circle\s?k|alexela|olerex|krooning|terminal|jetoil|premium|elenger|hepa|saare kütus|kool|сургут/i)
})
