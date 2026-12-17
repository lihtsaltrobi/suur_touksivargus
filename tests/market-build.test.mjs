import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../public/art.js'
import {market} from '../public/market.js'
import {square,stalls} from '../public/market-rules.js'

const tile=()=>({x:600,z:0,g:new T.Group(),height:()=>0,keep:[],solids:[]})
const winter=Date.parse('2026-12-17T10:00Z')
const solid=(x,z)=>[x,z]

test('a tile can pause before each seller and still finish all stalls and lights',t=>{
  // Only the canvas for the signs needs a browser.
  globalThis.document={createElement:()=>({getContext:()=>({beginPath(){},roundRect(){},fill(){},fillText(){}})})}
  t.after(()=>{delete globalThis.document})
  const area=tile(),steps=market(area,solid,winter)
  for(const s of stalls){
    assert.equal(steps.next().done,false)
    assert.equal(area.solids.length,s.i+1)
  }
  assert.equal(steps.next().done,true)
  assert.deepEqual(area.solids,[square,...stalls].map(({x,z})=>[x,z]))
  assert.equal(area.g.getObjectByName('Jõulutuled').count,36+11*stalls.length)
})

test('closed markets and other tiles add no work to the build queue',()=>{
  for(const [area,time] of [[tile(),Date.parse('2026-07-01')],[{...tile(),x:0},winter]]){
    assert.equal(market(area,solid,time).next().done,true)
    assert.equal(area.g.children.length,0)
    assert.equal(area.solids.length,0)
  }
})
