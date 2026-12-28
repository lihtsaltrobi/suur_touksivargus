// B1982: the middle of the box round an outline (house-middle.js), which tells the hand-built places' own houses.
import test from 'node:test'
import assert from 'node:assert/strict'
import {middleOf} from '../public/house-middle.js'
import {replaced} from '../public/busstation-rules.js'
import * as bus from '../public/busstation-rules.js'

test('the middle is that of the smallest and the greatest of each side, to the last number', () => {
  let s=5;const r=()=>(s=(s*9301+49297)%233280)/233280
  for(let i=0;i<2000;i++){
    const line=Array.from({length:3+i%9},()=>[(r()-.5)*2e5,(r()-.5)*2e5]),xs=line.map(p=>p[0]),zs=line.map(p=>p[1]),{x,z}=middleOf(line)
    assert.equal(x,(Math.min(...xs)+Math.max(...xs))/2);assert.equal(z,(Math.min(...zs)+Math.max(...zs))/2)
  }
})
test('a house on the bus station\'s ground gives way, one 400 m off does not', () => {
  const xs=bus.ground.map(p=>p[0]),zs=bus.ground.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
  const at=(u,v)=>[[u-3,v-3],[u+3,v-3],[u+3,v+3],[u-3,v+3]]
  assert.equal(replaced(at(x,z)),bus.within(bus.ground,x,z));assert.equal(replaced(at(x,z)),true);assert.equal(replaced(at(x+400,z)),false)
})
