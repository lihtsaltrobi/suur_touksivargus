// B873: a set of clothes for each season, by choice; the game wears the set of its season.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {keys,all,clothesOf,validSets,active,wornIn,keep,drop} from '../public/season-wear-rules.js'

const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const base={model:0,skin:1,hair:2,hairColor:1,fit:[0,0,0,1,0,6],gear:0,bag:3,jewel:0}
const summer={fit:[3,6,2,1,4,4],gear:6,bag:3,jewel:0}

test('B873 with no sets the clothes are the same all year', () => {
  for(const s of keys){assert.equal(active({},s),all);assert.deepEqual(wornIn(base,{},s),base)}
})

test('B873 a season with its own set wears it, keeping the hair and the rest of the everyday look', () => {
  const w=wornIn(base,{summer},'summer');assert.deepEqual(w.fit,summer.fit);assert.equal(w.gear,6);assert.equal(w.hair,2);assert.equal(w.skin,1)
  assert.deepEqual(wornIn(base,{summer},'winter'),base);assert.equal(active({summer},'summer'),'summer')
})

test('B873 saving into a season keeps its clothes there and the everyday clothes as they were', () => {
  const worn={...base,hair:5,fit:[9,2,2,1,2,2],gear:1},k=keep(worn,base,{summer},'winter')
  assert.deepEqual(k.sets.winter,{fit:[9,2,2,1,2,2],gear:1,bag:3,jewel:0});assert.deepEqual(k.sets.summer,summer)
  assert.deepEqual(k.base.fit,base.fit);assert.equal(k.base.gear,0);assert.equal(k.base.hair,5,'the hair is not a season\'s')
  const e=keep(worn,base,{summer},all);assert.equal(e.base,worn);assert.deepEqual(e.sets,{summer})
})

test('B873 a set taken away leaves the season to the everyday clothes; broken saves are ignored', () => {
  assert.deepEqual(drop({summer,winter:summer},'summer'),{winter:summer});assert.deepEqual(drop(null,'summer'),{})
  assert.deepEqual(validSets({summer,fall:summer,winter:[1],spring:null,autumn:'x'}),{summer});assert.deepEqual(validSets(null),{})
  assert.deepEqual(clothesOf({...base,kit:2}),{fit:base.fit,gear:0,bag:3,jewel:0})
})

test('B873 the join screen, the salon, the C panel and the wardrobe save through season-wear.js', () => {
  const join=read('join.js');assert.ok(join.includes('profile=appearance(wearing(profile),p.look)'));assert.ok(join.includes('keepLook(p.profile) // B873'))
  assert.ok(read('hud.js').includes('keepLook(p.profile) // B873'));assert.ok(read('outfit.js').includes('const worn=keepLook(plain,key)'))
  const robe=read('plugins/home/wardrobe.js');assert.ok(robe.includes('<select name=season>'));assert.ok(robe.includes('p.profile=saveOutfit(p,chosen)'))
  assert.ok(!/saveProfile\(/.test(join+read('hud.js')+read('outfit.js')),'nothing saves the look past the sets')
})
