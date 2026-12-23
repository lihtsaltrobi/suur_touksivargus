import test from 'node:test'
import assert from 'node:assert/strict'
import {light,source} from '../server/lit.mjs'
import {pathLamps,pathLit,pathLampEvery} from '../public/markings-rules.js'

const line=[[0,0],[60,0],[60,80]],way=(o={})=>({line,width:2,...o})
test('B1736: a path along a lit way of the map is lit, a street or a path elsewhere is not',()=>{
  const at=()=>[[[-10,.6],[60.4,.6]],[[60.4,-5],[60.4,60]]],mark=(w,f=at)=>!!light([w],f)[0].lit
  assert.ok(mark(way()));assert.ok(mark(way({width:4})))
  assert.ok(!mark(way({width:7})));assert.ok(!mark(way(),()=>[]))
  assert.ok(!mark(way({line:line.map(([x,z])=>[x,z+5])}),()=>[[[-10,.6],[60.4,.6]]]))
  assert.ok(!mark(way(),()=>[[[0,0],[30,0]]]),'less than half of it')
  assert.match(source,/OpenStreetMap/)
})
test('B1736: its lamps stand on one side at its edge, one every pathLampEvery metres, the same for every tile',()=>{
  const lamps=pathLamps(way({lit:true}))
  assert.ok(lamps.length>=4&&lamps.length<=6,lamps.length+' lamps')
  assert.equal(new Set(lamps.map(l=>l.side)).size,1)
  for(const [k,l] of lamps.entries()){
    assert.ok(l.along>=5&&l.along<=135);if(k)assert.ok(Math.abs(l.along-lamps[k-1].along-pathLampEvery)<1e-9)
  }
  assert.deepEqual(lamps,pathLamps(way({lit:true})))
  for(const o of [{},{lit:true,width:7},{lit:true,bridge:true},{lit:true,passage:true},{lit:true,off:true}])assert.ok(!pathLit(way(o))&&!pathLamps(way(o)).length)
})
