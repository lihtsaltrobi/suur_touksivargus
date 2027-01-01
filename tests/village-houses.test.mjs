// B2276: village houses whose height the building model took from the trees over them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {believable,around} from '../server/village-houses.mjs'
import {countryType} from '../public/country-house-rules.js'
import {plan} from '../public/housing-rules.js'
import {OPEN,VILLAGE,SMALL,TOWN} from '../public/place-rules.js'

const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d],[x,z]]
const at=place=>()=>place
test('B2276 a small flat house of 14 metres in a village becomes a low home with eaves; what the model saw a roof on stays',()=>{
  const odd={line:rect(0,0,8,11),h:14,etak:1},seen={line:rect(40,0,8,14),h:7.9,eaves:3.3,etak:1},shed={line:rect(80,0,6,9),h:11,etak:2},list=[odd,seen,shed]
  for(const place of [OPEN,VILLAGE,SMALL]){
    const [a,b,c]=believable(list,at(place))
    assert.ok(a.h>5&&a.h<7&&a.eaves===2.7&&a.etak===1&&a.line===odd.line,JSON.stringify(a));assert.equal(b,seen);assert.ok(c.h<4.5&&c.eaves===2.2&&c.etak===2)
  }
  assert.equal(believable(list,at(TOWN)),list,'a town keeps its houses');assert.equal(believable(list,()=>null),list,'so does a city')
})
test('B2276 a believable height is kept under the new roof, a flat shed, a block of flats and a water tower are left alone',()=>{
  const two={line:rect(0,0,9,12),h:7,etak:1};assert.deepEqual(believable([two],at(VILLAGE))[0],{line:two.line,h:7,eaves:4.2,etak:1})
  const list=[{line:rect(0,0,12,36),h:9,etak:1},{line:rect(50,0,6,6),h:3,etak:2},{line:rect(90,0,7,7),h:21,etak:2},{line:rect(120,0,20,30),h:13,etak:1,holes:[rect(125,5,5,5)]}]
  assert.equal(believable(list,at(VILLAGE)).every((b,i)=>b===list[i]),true)
})
test('B2276 a small house in steps, one of them a tower, is one house again; a large one keeps its steps',()=>{
  const a={line:[[0,0],[6,0],[6,8],[0,8],[0,0]],h:12.2,cover:[1,1,4.5],step:1,etak:1},b={line:[[6,0],[14,0],[14,8],[6,8],[6,0]],h:4.5,cover:[3,1,12.2],step:1,etak:1}
  const out=believable([a,b],at(VILLAGE));assert.equal(out.length,1)
  assert.ok(Math.abs(plan(out[0].line).area-112)<.1);assert.ok(out[0].h===4.5&&out[0].eaves>=2&&!out[0].cover&&!out[0].step)
  const big=[a,b].map(q=>({...q,line:q.line.map(([x,z])=>[x*2,z*2])}));assert.deepEqual(believable(big,at(VILLAGE)),big)
  assert.equal(around([rect(0,0,4,4),rect(9,0,4,4)]),null,'two that do not touch are no ring')
  assert.equal(around([a.line,[...b.line].reverse()]).length,7,'whichever way round they are')
})
test('B2276 a tower outside the cities is masonry',()=>{
  const q={line:rect(0,0,7,8)};assert.equal(countryType({h:20,...plan(q.line),etak:2,place:TOWN}),'kivikuur');assert.equal(countryType({h:20,...plan(q.line),etak:1,place:VILLAGE}),'krohvmaja')
})
