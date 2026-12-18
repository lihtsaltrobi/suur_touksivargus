// B1321: how loud and how bright a sound arrives over a distance (distance-rules.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import {fall,air,carries,loudness} from '../public/distance-rules.js'

const db=x=>20*Math.log10(x)

test('within near the sound keeps its loudness, beyond it loses about 6 dB a doubling, and fades out at its reach', () => {
  assert.equal(fall(0,5,500),1);assert.ok(fall(5,5,500)>.999&&fall(-3,5,500)>.999)
  for(const d of [10,20,40]){const step=db(fall(d*2,5,500))-db(fall(d,5,500));assert.ok(step<-6&&step>-7.5,d+': '+step)}
  assert.equal(fall(500,5,500),0);assert.equal(fall(800,5,500),0);assert.equal(fall(NaN,5,500),0)
  // Smooth at the edge: no step down to silence.
  assert.ok(fall(490,5,500)<fall(480,5,500)&&fall(499,5,500)<1e-4)
  for(let d=0;d<500;d+=7)assert.ok(fall(d+7,5,500)<=fall(d,5,500))
})

test('the air takes the highs with distance', () => {
  assert.equal(air(0),20000)
  assert.ok(air(100)<air(25)&&air(25)<air(5))
  assert.ok(air(100)<5000&&air(100)>2000)
  assert.equal(air(1e5),900)
  assert.equal(air(NaN),20000)
})

test('an explosion carries furthest, a clang or a bark least; every kind is near at hand and silent past its reach', () => {
  assert.ok(carries.boom.reach>carries.shot.reach&&carries.shot.reach>carries.bark.reach&&carries.clang.reach<carries.shot.reach)
  for(const k of Object.keys(carries)){
    assert.equal(loudness(k,0),1,k)
    assert.equal(loudness(k,carries[k].reach),0,k)
    assert.ok(loudness(k,carries[k].reach/2)>0&&loudness(k,carries[k].reach/2)<.5,k)
  }
  assert.equal(loudness('ping',3),0)
})
