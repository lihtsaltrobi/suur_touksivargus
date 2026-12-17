import test from 'node:test'
import assert from 'node:assert/strict'
import {shops,shopOf,buy,effect,boostUntil} from '../public/shop-rules.js'
import {ingredients} from '../public/bake-rules.js'
import * as names from '../public/parody-names.js'
import {banks} from '../public/bank-rules.js'
import {stops} from '../public/rail.js'
import {jetty} from '../public/fish-rules.js'

test('three made-up businesses with menus that make sense',()=>{
  assert.deepEqual(shops.map(s=>s.id),['kribu','purks','part'])
  for(const s of shops){
    assert.ok(s.menu.length>=3&&new Set(s.menu.map(i=>i.id)).size===s.menu.length,s.name)
    for(const i of s.menu){
      assert.ok(Number.isInteger(i.price)&&i.price>0,i.name)
      assert.ok(i.heal>0||i.boost>0||i.stock,i.name+' does something')
      for(const k of Object.keys(i.stock||{}))assert.ok(ingredients[k]?.price,k+' is a pantry ingredient')
    }
  }
  // The corner shop's groceries are not dearer than at the baking stand.
  for(const i of shopOf('kribu').menu.filter(i=>i.stock)){
    const list=Object.entries(i.stock).reduce((n,[k,c])=>n+ingredients[k].price*c,0)
    assert.ok(i.price<=list,i.name)
  }
})
test('the shops stand where the row asks for them',()=>{
  const balti=stops.find(s=>s.name==='Tallinn')
  assert.ok(Math.hypot(shopOf('purks').x-balti.x,shopOf('purks').z-balti.z)<160,'Purksikunn by Balti jaam')
  assert.ok(Math.hypot(shopOf('part').x-jetty.x,shopOf('part').z-jetty.z)<15,'Pardiburger at Šnelli tiik')
  assert.ok(shopOf('kribu').z<-380,'Kribu-Krabu north of the railway, in Kalamaja')
})
test('buying pays once, heals up to 100 and reports boost and stock',()=>{
  const s=shopOf('purks'),stats={money:10,health:80}
  let r=buy(stats,s,'purks')
  assert.equal(r.ok,true);assert.deepEqual(stats,{money:3,health:100});assert.equal(r.healed,20)
  r=buy(stats,s,'purks')
  assert.equal(r.ok,false);assert.deepEqual(stats,{money:3,health:100})
  r=buy(stats,s,'limps');assert.equal(r.boost,20);assert.equal(stats.money,1)
  r=buy(stats,shopOf('kribu'),'pannkook');assert.equal(r.ok,false)
  stats.money=6;r=buy(stats,shopOf('kribu'),'pannkook')
  assert.deepEqual(r.stock,{jahu:1,piim:2,munad:1});assert.equal(stats.money,0)
  assert.equal(buy(stats,s,'nope').ok,false)
  assert.equal(buy({money:NaN,health:50},s,'friikad').ok,false)
  assert.match(effect(shopOf('part').menu[2]),/\+5 elu · 25 s kiirem/)
})
test('sprint boosts stack to at most 90 s',()=>{
  assert.equal(boostUntil(0,1000,20),21000)
  assert.equal(boostUntil(21000,1000,20),41000)
  assert.equal(boostUntil(85000,1000,30),91000)
})
test('one list of parody names; Bolt keeps its own',()=>{
  assert.deepEqual(names.keep,['Bolt'])
  assert.equal(names.cars.Bolt,undefined)
  assert.deepEqual(banks.map(b=>b.name),Object.values(names.banks))
  assert.deepEqual(shops.map(s=>s.name),Object.values(names.shops))
  const all=[...Object.values(names.banks),...Object.values(names.cars),...Object.values(names.shops),...names.spare]
  assert.equal(new Set(all).size,all.length)
})
