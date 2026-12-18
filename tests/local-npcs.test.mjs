// B1504: shady types join the targets of shots, blows and cars through local-npcs.js until they are down.
import test from 'node:test'
import assert from 'node:assert/strict'
import {locals,standing} from '../public/local-npcs.js'

test('a local person stands among the targets until hit, hidden or down',()=>{
  const o={actor:{visible:true,position:{x:0,y:0,z:0}},name:'Tõnu',hit(){o.down=true}}
  locals.add(o)
  assert.deepEqual(standing(),[o])
  o.hit('shot');assert.deepEqual(standing(),[])
  o.down=false;o.actor.visible=false;assert.deepEqual(standing(),[])
  locals.delete(o)
})
