import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {T} from '../public/art.js'
import {mergeBlocks} from '../public/city.js'
import {gap,solid} from '../public/roadway.js'
import {inside} from '../public/shapes.js'
import {datum} from '../public/streets.js'
import {covered,walled} from '../public/shelter-rules.js'
import {splitSkybridge} from '../public/skybridge-rules.js'
import {skybridge} from '../public/skybridge.js'

// B1662: the street end of the actual LoD2 outline is part of No. 10, courtyard included.
const ten={h:7.68,line:[[-2536.24,2120],[-2536.24,2120],[-2546.59,2142.59],[-2549.87,2141],
  [-2539.59,2118.4],[-2566.61,2105.5],[-2550.87,2072.53],[-2509.71,2092.18],[-2525.46,2125.15],[-2536.24,2120],[-2536.24,2120]],
  holes:[[[-2533.44,2114.14],[-2523.45,2093.22],[-2537.17,2086.68],[-2547.16,2107.59],[-2533.44,2114.14]]]}

test('Forelli stays open before and after the joined LoD2 outline arrives',async()=>{
  const tile=await data('tile',-8,7)
  const road=tile.ways.filter(w=>w.name==='Forelli')
  assert.equal(road.length,3)
  for(const source of [tile.blocks,mergeBlocks(tile.blocks,[ten])]){
    assert.ok(source.some(b=>solid(b,-2544.8,2134.9)))
    const {blocks,span}=splitSkybridge(source,-2400,2100)
    for(const w of road)for(const b of blocks)assert.ok(gap(b,w)>w.width/2)
    const t={x:-2400,z:2100,grid:Array(289).fill(7.53),skybridge:span,g:new T.Group(),solids:[]}
    skybridge(t)
    assert.equal(t.solids.length,1)
    const ground=7.53-datum
    assert.ok(inside(t.solids[0],-2548.23,2141.8,0))
    assert.ok(inside(t.solids[0],-2537.91,2119.2,0))
    if(!source.includes(ten))assert.ok(inside(t.solids[0],-2535.35,2115.35,0))
    for(const side of [-1,1]){
      const x=-2544.8+.77*side,z=2134.9-1.57*side
      assert.ok(covered(t.solids,x,ground,z,inside))
      assert.ok(!walled(t.solids,x,ground+4.5,z,inside))
      assert.ok(walled(t.solids,x,ground+5,z,inside))
    }
    if(source.includes(ten)){
      const wall=blocks.find(b=>b.holes===ten.holes)
      assert.ok(solid(wall,-2548,2111))
      assert.ok(!solid(wall,-2535,2100))
      assert.equal(ten.line.length,11)
    }
  }
})

test('cutting the Parkali link keeps the shared walls on the same edges',()=>{
  const house={line:[[92393.3,7922.9],[92385.3,7923.4],[92382.8,7931.9],[92380.8,7931.4],
    [92383.3,7923.9],[92359.8,7926.4],[92359.8,7900],[92393.3,7900],[92393.3,7922.9]],cover:[0,1,3.6,5,2,15.45]}
  const {blocks:[part]}=splitSkybridge([house],92400,7800)
  assert.deepEqual(part.cover,[0,1,3.6,3,2,15.45])
  assert.deepEqual(part.line[3],house.line[5])
  assert.ok(!solid(part,92383,7928.6))
})

test('only the separate links over the other streets leave the bundled footprints',async()=>{
  for(const [i,j,x,z] of [[-2,3,-741,913.25],[12,6,3719.88,1706.66],[19,5,5709.45,1461.85],[308,26,92383,7928.6]]){
    const source=(await data('tile',i,j)).blocks
    const {blocks,span}=splitSkybridge(source,i*300,j*300)
    assert.ok(span)
    assert.equal(blocks.length,source.length-1)
    assert.ok(!blocks.some(b=>solid(b,x,z)))
    assert.equal(splitSkybridge(blocks,i*300,j*300).blocks,blocks)
  }
})
