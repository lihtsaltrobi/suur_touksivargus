// A tile that is gone must be freed: its cars hold the whole tile (their tick), so nobody may keep one of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {lights} from '../public/signals.js'

setFlagsFromString('--expose-gc');const gc=runInNewContext('gc')
const tile=()=>{
  const t={x:0,z:0,walkers:[],signals:[{x:0,z:0,box:12,axis:0,offset:0,lead:0,cross:0,arms:[],walks:[]}],heavy:new Float64Array(1e5)}
  t.cars=[0,1,2].map(k=>({speed:3,tick:()=>t,actor:{parent:{},position:{x:k,y:0,z:k},rotation:{y:0}}}))
  return t
}
test('the traffic lights let go of the cars of a tile that is gone, also of one that was turning',async()=>{
  const tiles=new Map([['0,0',tile()]]),refs=tiles.get('0,0').cars.map(c=>new WeakRef(c))
  for(let k=0;k<3;k++)lights(tiles,100+k/60,[],[],()=>720,false)
  tiles.delete('0,0')
  for(let k=3;k<6;k++)lights(tiles,100+k/60,[],[],()=>720,false)
  await new Promise(r=>setTimeout(r,20));gc()
  assert.deepEqual(refs.map(r=>r.deref()===undefined),[true,true,true])
})
