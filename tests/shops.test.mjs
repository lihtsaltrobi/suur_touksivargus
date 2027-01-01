import test from 'node:test'
import assert from 'node:assert/strict'
import {shops,shopOf,buy,offer,effect,boostUntil} from '../public/shop-rules.js'
import {weapons,arm} from '../public/weapons.js'
import {project} from '../public/projection.js'
import {ingredients} from '../public/bake-rules.js'
import * as names from '../public/parody-names.js'
import {banks} from '../public/bank-rules.js'
import {stops} from '../public/rail.js'
import {jetty} from '../public/fish-rules.js'
import {frames,local} from '../public/balta.js'
import {spot} from '../public/busker-rules.js'
import {stands} from '../public/shop-looks.js'

test('businesses with menus that make sense',()=>{
  assert.deepEqual(shops.map(s=>s.id),['kribu','purks','part','alma','kunn','putka','kringel','raim','soorik','rita','puhvet','ootepaus','raeapteek','saun','kolde','kolu','lau','saaremesi','saaresuits','saaretalu','saarepaju','kardlalest','kardlaleib','kardlamoos'])
  for(const s of shops){
    assert.ok(s.menu.length>=3&&new Set(s.menu.map(i=>i.id)).size===s.menu.length,s.name)
    for(const i of s.menu){
      assert.ok(Number.isInteger(i.price)&&i.price>0,i.name)
      assert.ok(i.heal>0||i.boost>0||i.stock||i.armour>0||i.grenade||weapons[i.gun]||i.curio||i.hide||i.mask,i.name+' does something')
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
test('B1067: a burger restaurant and a pasty hut at Balti jaam, off the ways people walk',()=>{
  const [kunn,putka]=['kunn','putka'].map(shopOf),at=s=>local(frames.jaam,s.x,s.z)
  // The restaurant's front is on the long wall of the station's wing, the hut in the yard before it.
  const [u,v]=at(kunn);assert.ok(u>39&&u<57&&v>-.8&&v<1,'on the wing');assert.ok(kunn.hung)
  assert.ok(Math.hypot(kunn.x-putka.x,kunn.z-putka.z)>9,'two separate places')
  for(const s of [kunn,putka])assert.ok(Math.hypot(s.x-spot.x,s.z-spot.z)>20,s.name+' leaves the accordion player alone')
  assert.ok(stands[putka.stand]);assert.notEqual(kunn.wall,putka.wall)
  // No dish is sold in two places under one name.
  const dishes=shops.flatMap(s=>s.menu.map(i=>i.name));assert.equal(new Set(dishes).size,dishes.length)
})
test('B1068: three different eateries in Telliskivi, each by its own thing',()=>{
  const three=['kringel','raim','soorik'].map(shopOf)
  for(const s of three)assert.ok(s.x>-370&&s.x<-190&&s.z>-270&&s.z<-60,s.name+' is in Telliskivi')
  for(const s of three)for(const o of three)if(o!==s)assert.ok(Math.hypot(s.x-o.x,s.z-o.z)>20,s.name+' is not beside '+o.name)
  assert.equal(new Set(three.map(s=>s.stand||'room')).size,3);assert.equal(new Set(shops.map(s=>s.wall)).size,shops.length)
  // Each sells something to drink, and the rest are its own kind of dish.
  for(const s of three){assert.ok(s.menu.some(i=>i.boost),s.name);assert.ok(s.menu.filter(i=>i.heal).length>=3)}
  for(const s of shops)if(s.stand)assert.ok(stands[s.stand]&&s.board,s.name)
})
test('buying pays once and names the food for the hand or the stock for the pantry',()=>{
  const s=shopOf('purks'),stats={money:10,health:80}
  let r=buy(stats,s,'purks')
  assert.equal(r.ok,true);assert.deepEqual(stats,{money:3,health:80});assert.equal(r.food,'purks:purks')
  r=buy(stats,s,'purks')
  assert.equal(r.ok,false);assert.deepEqual(stats,{money:3,health:80})
  r=buy(stats,s,'limps');assert.equal(r.food,'purks:limps');assert.equal(stats.money,1)
  r=buy(stats,shopOf('kribu'),'pannkook');assert.equal(r.ok,false)
  stats.money=6;r=buy(stats,shopOf('kribu'),'pannkook')
  assert.deepEqual(r.stock,{jahu:1,piim:2,munad:1});assert.equal(stats.money,0);assert.equal(r.food,null)
  assert.equal(buy(stats,s,'nope').ok,false)
  assert.equal(buy({money:NaN,health:50},s,'friikad').ok,false)
  assert.match(effect(shopOf('part').menu[2]),/\+5 elu · 25 s kiirem/)
})
test('B1014: Alma äri at the start of Vana-Kalamaja sells weapons and a bulletproof vest for game money',()=>{
  const s=shopOf('alma'),[x,z]=project([24.7383871,59.441413])
  assert.ok(Math.hypot(s.x-x,s.z-z)<12,'at the place on the map');assert.equal(s.name,'Alma äri')
  const stats=arm({money:1000,health:60,ammo:30,armour:0})
  assert.equal(buy(stats,s,'vest').ok,true);assert.deepEqual([stats.money,stats.armour,stats.health],[940,50,60])
  assert.equal(buy(stats,s,'raske').ok,true);assert.deepEqual([stats.money,stats.armour],[830,100])
  assert.match(buy(stats,s,'vest').text,/juba terve/);assert.equal(stats.money,830)
  // A new gun comes with rounds; the next purchase of the same gun is rounds at their own price.
  const r=buy(stats,s,'automaat');assert.equal(r.gun,1);assert.deepEqual([stats.money,stats.owned,stats.rounds[1]],[550,[0,1],60])
  assert.match(offer(stats,s.menu.find(i=>i.id==='automaat')).name,/60 padrunit/)
  buy(stats,s,'automaat');assert.deepEqual([stats.money,stats.rounds[1]],[530,120])
  buy(stats,s,'püstol');assert.deepEqual([stats.money,stats.ammo],[520,60])
  for(let k=0;k<6;k++)buy(stats,s,'granaat')
  assert.deepEqual([stats.money,stats.grenades],[320,5])
  assert.equal(buy(stats,s,'haavlipüss').ok,false);assert.deepEqual([stats.money,stats.owned],[320,[0,1]])
})
test('sprint boosts stack to at most 90 s',()=>{
  assert.equal(boostUntil(0,1000,20),21000)
  assert.equal(boostUntil(21000,1000,20),41000)
  assert.equal(boostUntil(85000,1000,30),91000)
})
test('one list of parody names; Bolt keeps its own',()=>{
  assert.deepEqual(names.keep,['Bolt','Meie Toidukaubad','Puhvet 24h','Kristiine keskus','Viru keskus','Raeapteek','Kolu kõrts','Lau külapood'])
  assert.equal(names.cars.Bolt,undefined)
  assert.deepEqual(banks.map(b=>b.name),Object.values(names.banks))
  assert.deepEqual(shops.map(s=>s.name),Object.values(names.shops))
  const all=[...Object.values(names.banks),...Object.values(names.cars),...Object.values(names.shops),...names.spare]
  assert.equal(new Set(all).size,all.length)
})
