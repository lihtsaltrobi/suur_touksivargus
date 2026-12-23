// B1697: waking up after a knockout never pays out; below the starting sum it costs nothing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {afterKnockout,wakeNote,knockoutFee,freeBelow} from '../public/knockout-rules.js'

test('B1697 dying is no way to money: the cash never grows, the fee comes off only from €250 up',()=>{
  for(const c of [0,1,100,249,250,251,1000])assert.ok(afterKnockout(c)<=c,String(c))
  assert.deepEqual([afterKnockout(0),afterKnockout(120),afterKnockout(249)],[0,120,249])
  assert.deepEqual([afterKnockout(freeBelow),afterKnockout(900)],[freeBelow-knockoutFee,900-knockoutFee])
  assert.deepEqual([wakeNote(100),wakeNote(400)],['kiirabi tasuta, sest raha on alla €250, ravikindlustus puudub','kiirabi €15, ravikindlustus puudub'])
})
