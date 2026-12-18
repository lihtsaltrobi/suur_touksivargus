// B1502: train tickets by the distance, 2nd and 1st class, and clearing a seat in a full 2nd class car.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fare,between,classes,clear,cleared} from '../public/train-fare-rules.js'
import {stops} from '../public/rail-stops.js'

test('a fare grows with the distance and 1st class costs more, at least €2',()=>{
  assert.equal(fare(0),1)
  assert.ok(fare(190000)>fare(50000))
  for(const m of [0,5000,50000,190000])assert.ok(fare(m,1)>=fare(m,2)+2)
  assert.deepEqual(classes.map(c=>c[0]),[2,1])
})
test('Tallinn to Tartu costs about what Elron asks',()=>{
  const t=stops.find(s=>s.name==='Tallinn'),u=stops.find(s=>s.name==='Tartu')
  const price=fare(between(t,u))
  assert.ok(price>=9&&price<=14,String(price))
})
test('a seat is cleared by a punch (not in peaceful mode) or by beer after a while; standing clears nothing',()=>{
  assert.deepEqual(clear.map(c=>c[1]),['punch','beer','stand'])
  assert.equal(cleared('punch').ok,true);assert.equal(cleared('punch').crime,true)
  assert.equal(cleared('punch',true).ok,false)
  assert.ok(cleared('beer').after>0)
  assert.equal(cleared('stand').ok,false)
})
