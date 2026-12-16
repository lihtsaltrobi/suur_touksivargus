import test from 'node:test'
import assert from 'node:assert/strict'
import {appearance,wear,cuts,dyes,clothes,dressed} from '../public/appearance.js'

test('a full profile within range passes through unchanged',()=>{
  const p={model:1,skin:2,hair:5,gear:6,hairColor:7,outfit:4,bag:2,jewel:3}
  assert.deepEqual(appearance(p),p)
})

test('every listed outfit, accessory, bag and jewel is accepted',()=>{
  for(const [field,names] of Object.entries(wear))for(let i=0;i<names.length;i++)assert.equal(appearance({[field]:i})[field],i,field+i)
  assert.equal(wear.outfit.length,5);assert.equal(wear.gear.length,7);assert.equal(wear.bag.length,4);assert.equal(wear.jewel.length,4)
})

test('out of range, fractional and non-numeric values fall back to defaults',()=>{
  for(const bad of [-1,99,1.5,'2',null,NaN,Infinity,{},[1]]){
    const q=appearance({model:1,outfit:bad,gear:bad,bag:bad,jewel:bad,hair:bad,hairColor:bad,skin:bad},2)
    assert.deepEqual(q,{model:1,skin:2,hair:0,gear:2,hairColor:2,outfit:0,bag:0,jewel:1},String(bad))
  }
  assert.equal(appearance({outfit:wear.outfit.length}).outfit,0)
  assert.equal(appearance({hair:cuts.length,hairColor:dyes.length}).hair,0)
})

test('women default to earrings, men to none, and either can change it',()=>{
  assert.equal(appearance({model:1}).jewel,1)
  assert.equal(appearance({model:0}).jewel,0)
  assert.equal(appearance({}).jewel,0)
  assert.equal(appearance({model:1,jewel:0}).jewel,0)
  assert.equal(appearance({model:0,jewel:2}).jewel,2)
})

test('unknown fields are dropped so only the whitelist reaches other players',()=>{
  const q=appearance({model:0,outfit:1,evil:'<script>',__proto__:{x:1},name:'x'.repeat(999)})
  assert.deepEqual(Object.keys(q).sort(),['bag','gear','hair','hairColor','jewel','model','outfit','skin'])
})

test('the wardrobe swaps clothes and the gym kit but keeps the hair and the workouts',()=>{
  const before={model:1,skin:2,hair:3,hairColor:4,outfit:0,gear:0,bag:1,jewel:1,gym:7}
  const after=dressed(before,{outfit:2,gear:5,kit:1})
  assert.notEqual(after,before)
  assert.deepEqual(after,{...before,outfit:2,gear:5,kit:1})
  assert.deepEqual(before.outfit,0)
  assert.deepEqual(dressed(after,{kit:0}),{...before,outfit:2,gear:5})
  assert.deepEqual(dressed(after,{bag:'x'}),after)
  for(const k of clothes)assert.ok(wear[k])
})
