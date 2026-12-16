import test from 'node:test'
import assert from 'node:assert/strict'
import {caught,popPoint} from '../public/pop-rules.js'

test('confetti only tumbles nearby city players on foot outside peaceful mode',()=>{
  const p={room:'city',x:10,y:2,z:5,a:0}
  const at=popPoint(p),other={...p,z:-1}
  assert.ok(caught(other,at))
  for(const change of [{room:'home'},{chill:true},{ride:'Bolt'},{y:10},{z:8}])assert.ok(!caught({...other,...change},at))
})