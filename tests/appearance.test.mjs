import test from 'node:test'
import assert from 'node:assert/strict'
import {appearance,wear,cuts,dyes,clothes,dressed,fitOf,presets,presetOf,slots,tops,bottoms,shoes,shades,GOLDCAP,CAP,shapeOfGear,wonGear} from '../public/appearance.js'

test('B2082: the golden cap is won, not chosen: after the common gears, the shape of the cap',()=>{
  assert.equal(GOLDCAP,7);assert.equal(appearance({gear:GOLDCAP}).gear,GOLDCAP);assert.equal(appearance({gear:8}).gear,0);assert.equal(wear.gear[CAP],'Nokamüts');assert.deepEqual([shapeOfGear(GOLDCAP),shapeOfGear(5)],[CAP,5]);assert.ok(!wear.gear.includes(wonGear[0]))
})
test('a full profile within range passes through unchanged',()=>{
  const p={model:1,skin:2,hair:5,gear:6,hairColor:7,fit:[5,3,4,9,3,2],bag:2,jewel:3}
  assert.deepEqual(appearance(p),p)
})

test('every listed outfit, accessory, bag and jewel is accepted',()=>{
  for(const [field,names] of Object.entries(wear))if(field!=='outfit')for(let i=0;i<names.length;i++)assert.equal(appearance({[field]:i})[field],i,field+i)
  assert.equal(wear.outfit.length,presets.length);assert.equal(wear.gear.length,7);assert.equal(wear.bag.length,4);assert.equal(wear.jewel.length,4)
})

test('out of range, fractional and non-numeric values fall back to defaults',()=>{
  for(const bad of [-1,99,1.5,'2',null,NaN,Infinity,{},[1]]){
    const q=appearance({model:1,outfit:bad,gear:bad,bag:bad,jewel:bad,hair:bad,hairColor:bad,skin:bad},2)
    assert.deepEqual(q,{model:1,skin:2,hair:0,gear:2,hairColor:2,fit:presets[0],bag:0,jewel:1},String(bad))
  }
  assert.deepEqual(appearance({outfit:wear.outfit.length}).fit,presets[0])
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
  assert.deepEqual(Object.keys(q).sort(),['bag','fit','gear','hair','hairColor','jewel','model','skin'])
})

test('the wardrobe swaps clothes and the gym kit but keeps the hair and the workouts',()=>{
  const before={model:1,skin:2,hair:3,hairColor:4,fit:presets[0],gear:0,bag:1,jewel:1,gym:7}
  const after=dressed(before,{fit:[8,6,4,2,3,9],gear:5,kit:1})
  assert.notEqual(after,before)
  assert.deepEqual(after,{...before,fit:[8,6,4,2,3,9],gear:5,kit:1})
  assert.deepEqual(before.fit,presets[0])
  assert.deepEqual(dressed(after,{kit:0}),{...before,fit:[8,6,4,2,3,9],gear:5})
  assert.deepEqual(dressed(after,{fit:[99,0,0,0,0,0]}).fit,[8,6,4,2,3,9])
  // An old profile in the wardrobe moves to slots, so the dropped outfit cannot override them.
  assert.deepEqual(dressed({outfit:3,gear:1},{gear:2}),{fit:presets[3],gear:2})
  assert.deepEqual(dressed(after,{bag:'x'}),after)
  for(const k of clothes)assert.ok(k==='fit'||wear[k])
})

test('B857: old outfit values migrate to the same clothes as slot values',()=>{
  // Pusa ja teksad, Kleit, Seelik ja topp, Pikk mantel, Kombinesoon.
  const want=[['Pusa','Teksad','Tossud'],['Kleit','Seelik','Kingad'],['Topp','Seelik','Kingad'],['Pikk mantel','Teksad','Tossud'],['Kombinesoon','Püksid','Tossud']]
  want.forEach(([t,b,s],i)=>{
    const f=appearance({model:i%2,outfit:i}).fit
    assert.deepEqual([tops[f[0]],bottoms[f[2]],shoes[f[4]]],[t,b,s],'outfit '+i)
    assert.equal(f[1],0,'the top keeps the jacket colour');assert.equal(presetOf(f),i)
  })
  assert.equal(shades[presets[0][5]][0],'Punane');assert.equal(shades[presets[1][5]][0],'Must')
  assert.equal(presets.length,wear.outfit.length);assert.equal(new Set(presets.map(String)).size,presets.length)
  for(const p of presets)assert.deepEqual(fitOf({fit:p}),p)
  // A saved fit wins over a leftover outfit; a copy, so the profile cannot be changed through it.
  const prof={outfit:1,fit:[3,4,2,5,4,6]}
  assert.deepEqual(appearance(prof).fit,[3,4,2,5,4,6]);assert.notEqual(appearance(prof).fit,prof.fit)
  assert.equal(presetOf([3,4,2,5,4,6]),-1)
})

test('B857: any slot combination passes for both bodies, anything else falls back to the outfit',()=>{
  for(const model of [0,1])for(let t=0;t<tops.length;t++)for(let b=0;b<bottoms.length;b++)for(let s=0;s<shoes.length;s++){
    const fit=[t,(t+b)%shades.length,b,s,s,(t*s)%shades.length]
    assert.deepEqual(appearance({model,fit}).fit,fit)
  }
  for(const bad of [[0,0,0,0,0],[0,0,0,0,0,0,0],[tops.length,0,0,0,0,0],[0,shades.length,0,0,0,0],[0,0,bottoms.length,0,0,0],
    [0,0,0,0,shoes.length,0],[0,0,0,0,0,-1],[0,0,0,0,0,1.5],['1',0,0,0,0,0],[null,0,0,0,0,0],'000000',{0:1,length:6},null,7])
    assert.deepEqual(appearance({outfit:2,fit:bad}).fit,presets[2],JSON.stringify(bad))
  assert.equal(slots.length,6)
  assert.ok(JSON.stringify(appearance({fit:[10,11,4,11,4,11]})).length<120,'the synced look stays small')
})
