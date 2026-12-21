import test from 'node:test'
import assert from 'node:assert/strict'
import {fallDamage,GRAVITY} from '../public/fall-rules.js'

const speed=h=>-Math.sqrt(2*GRAVITY*h)

test('small drops and jumps do no harm (B1009)',()=>{
  assert.equal(fallDamage(0),0)
  assert.equal(fallDamage(-7.6),0) // landing from a normal jump
  assert.equal(fallDamage(speed(3.9)),0)
})
test('harm grows with the height of the drop',()=>{
  const six=fallDamage(speed(6)),ten=fallDamage(speed(10))
  assert.ok(six>0&&six<40,'6 m hurts a little: '+six)
  assert.ok(ten>six&&ten<100,'10 m hurts more: '+ten)
})
test('a drop of 15 m or more takes all health',()=>{
  assert.equal(fallDamage(speed(15)),100)
  assert.equal(fallDamage(speed(40)),100)
})
test('snow softens the landing and water takes no health',()=>{
  assert.ok(fallDamage(speed(10),'snow')<fallDamage(speed(10)))
  assert.ok(fallDamage(speed(15),'snow')<100)
  assert.equal(fallDamage(speed(30),'water'),0)
})
test('settling just after a spawn, wake-up or resume does no harm, a later fall does (B1725)',async()=>{
  const {settling,GRACE}=await import('../public/fall-rules.js')
  assert.equal(settling(0),true)
  assert.equal(settling(GRACE-1),true)
  assert.equal(settling(GRACE),false)
  assert.equal(settling(Infinity),false) // never placed: a fall from a roof hurts as always
})
