import test from 'node:test'
import assert from 'node:assert/strict'
import {data} from '../server/geo.mjs'
import {inBay} from '../public/sea.js'
import {validState} from '../server/state.mjs'

test('Tallinn Bay follows the same spans on adjacent tiles and excludes dry land and bridges',async()=>{
  const sea={x:0,z:-2400,...await data('tile',0,-8)}
  const east={x:300,z:-2400,...await data('tile',1,-8)}
  const city={x:0,z:0,...await data('tile',0,0)}
  assert.equal(inBay(city,0,0),false)
  assert.equal(inBay(sea,0,-2400),true)
  assert.equal(inBay(sea,149.99,-2400),true)
  assert.equal(inBay(east,150,-2400),true)
  sea.ways=[{bridge:true,width:3,line:[[-10,-2400],[10,-2400]]}]
  assert.equal(inBay(sea,0,-2400),false)
  assert.equal(inBay(sea,0,-2405),true)
})

test('only numeric sink times can enter shared vehicle state',()=>{
  const ride={id:'a',type:'Car',x:0,z:-2400,a:0}
  const valid=sank=>validState('city',{'ride:a':{...ride,sank}})
  assert.equal(valid(1000),true)
  assert.equal(valid('1000'),false)
  assert.equal(valid(Infinity),false)
})