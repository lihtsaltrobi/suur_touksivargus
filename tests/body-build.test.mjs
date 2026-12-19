// B1074, B1078: height, weight and body shape for a man or a woman alike; a woman's default no longer taller than a man.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {appearance,statures,masses,shapes,body,bodyOf,bodyFields,bodyDefaults,frameOf,baseScale,shapeAt,limbsOf} from '../public/appearance.js'

test('B1074 the defaults are a man of 180 cm and 80 kg and a woman of 170 cm and 65 kg; a profile carries only what differs',()=>{
  assert.equal(statures[bodyDefaults[0].tall],180);assert.equal(masses[bodyDefaults[0].mass],80)
  assert.equal(statures[bodyDefaults[1].tall],170);assert.equal(masses[bodyDefaults[1].mass],65)
  assert.deepEqual(bodyFields({}),{});assert.deepEqual(bodyFields({model:1,tall:3,mass:4,shape:0}),{})
  assert.deepEqual(bodyFields({model:0,tall:3}),{tall:3},'170 cm is a man\'s own choice');assert.deepEqual(bodyFields({model:1,tall:5}),{tall:5})
  for(const bad of [-1,1.5,'3',99,NaN,null,{}])assert.deepEqual(bodyFields({tall:bad,mass:bad,shape:bad}),{},String(bad))
  assert.deepEqual(appearance({model:1,tall:0,mass:19,shape:1}),{...appearance({model:1}),tall:0,mass:19,shape:1})
  assert.deepEqual(bodyOf({model:1}),{tall:3,mass:4,shape:0})
  assert.deepEqual(Object.keys(body),['tall','mass','shape']);assert.equal(body.tall[0],'155 cm');assert.equal(body.mass.at(-1),'140 kg');assert.equal(shapes[1],'Kurvikas')
})

test('B1074 height scales the whole figure, weight its girth by the body mass index; a woman is drawn shorter than a man',()=>{
  assert.deepEqual(frameOf({}),{h:1,girth:1,shape:0});assert.deepEqual(frameOf({model:1}),{h:1,girth:1,shape:0})
  assert.ok(Math.abs(frameOf({tall:9}).h-200/180)<1e-9);assert.ok(frameOf({tall:9}).girth<1,'taller at the same weight is slimmer')
  assert.ok(frameOf({mass:19}).girth>1.3);assert.ok(frameOf({mass:0}).girth>=.8);assert.ok(frameOf({mass:19,tall:0}).girth<=1.45)
  assert.ok(Math.abs(baseScale[1][1]/baseScale[0][1]-170/180)<.01,'heights in the ratio of the defaults');assert.ok(baseScale[1][0]<baseScale[0][0],'and a little narrower')
})

test('B1078 the shapes: curvy fuller at the hips and narrower at the waist, athletic broader at the shoulders',()=>{
  assert.deepEqual(shapeAt(0,.9),[1,1]);assert.ok(shapeAt(1,.9)[0]>1&&shapeAt(1,.9)[1]>1);assert.ok(shapeAt(1,1.1)[0]<1);assert.deepEqual(shapeAt(1,1.45),[1,1])
  assert.ok(shapeAt(2,1.45)[0]>1);assert.ok(shapeAt(2,1.1)[0]<1);assert.deepEqual(shapeAt(2,.9),[1,1])
  assert.deepEqual(limbsOf({girth:1,shape:0}),{legs:1,shins:1,arms:1,forearms:1})
  assert.ok(limbsOf({girth:1,shape:1}).legs>1);assert.ok(limbsOf({girth:1,shape:2}).arms>1)
})

test('B1074 B1078 the join screen offers height, weight and shape, the salon the shape; the figure uses them',()=>{
  const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
  const html=src('index.html');for(const k of ['tall','mass','shape'])assert.ok(html.includes(`<select name="${k}"></select>`),k)
  assert.ok(src('join.js').includes('wear[field.name]||body[field.name]||[]'));assert.ok(src('join.js').includes('profile[field.name]??bodyOf(profile)[field.name]'))
  assert.ok(src('hud.js').includes('<label>Kehakuju<select name="shape"></select></label>'));assert.ok(src('hud.js').includes('style[k]!==was[k]'))
  const art=src('person-art.js');assert.ok(art.includes('o.scale.set(sx*frame.h,sy*frame.h,sz*frame.h)'));assert.ok(!art.includes('o.scale.set(.93,.95,.97)'))
})
