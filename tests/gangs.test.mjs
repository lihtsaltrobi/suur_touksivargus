// B1494: the Põlva–Võru gang war.
import test from 'node:test'
import assert from 'node:assert/strict'
import {project} from '../public/projection.js'
import {inSoutheast,reasons,reasonOf,answers,outcome,estate,carRow} from '../public/gang-rules.js'

test('the war is in Põlva and Võru counties, not in Tallinn or Tartu',()=>{
  for(const p of [[27.07,58.06],[27.0,57.83],[27.27,57.72]])assert.ok(inSoutheast(...project(p)),String(p))
  for(const p of [[24.75,59.44],[26.72,58.38],[24.5,58.38]])assert.equal(inSoutheast(...project(p)),false,String(p))
})
test('every clash has a silly reason and four answers, one of them walking on',()=>{
  assert.ok(reasons.length>=6)
  assert.ok(reasons.includes(reasonOf(12345)))
  assert.deepEqual(answers.map(a=>a[1]),['polva','voru','peace','walk'])
})
test('backing a side pays and hurts a little; peace is a coin toss; walking on changes nothing',()=>{
  for(const side of ['polva','voru']){const r=outcome(side);assert.deepEqual([r.money,r.health,r.winner],[15,10,side])}
  assert.equal(outcome('peace',.2).winner,'peace')
  assert.equal(outcome('peace',.2).health,0)
  assert.equal(outcome('peace',.8).health,20)
  assert.deepEqual([outcome('walk').money,outcome('walk').health],[0,0])
})
test('the estate starts a row about the car',()=>{
  assert.ok(carRow.every(l=>l.includes(estate)))
})
