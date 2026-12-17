import test from 'node:test'
import assert from 'node:assert/strict'
import {bitesIn,portion,lift,biteTime,takeBite,validFood} from '../public/bite-rules.js'
import {foodOf,edible} from '../public/foods.js'
import {looks} from '../public/food-art.js'
import {shops,buy,offer,shopOf,itemOf} from '../public/shop-rules.js'
import {goods,buy as buyGoods,take} from '../public/market-rules.js'

const all=[...shops.flatMap(s=>s.menu.filter(edible).map(i=>s.id+':'+i.id)),...goods.map((_,i)=>'turg:'+i),'praad']
test('B1069: everything that is sold to eat has a drawing, a few bites and a key the server accepts',()=>{
  assert.ok(all.length>20)
  for(const k of all){
    const f=foodOf(k);assert.ok(f&&looks[f.look],k+' can be drawn');const n=bitesIn(f);assert.ok(n>=2&&n<=6,k)
    assert.deepEqual(validFood({k,left:n,b:5}),{k,left:n,b:5})
  }
  for(const k of ['kribu:jahu','alma:vest','turg:99','nope:x','praad:x',''])assert.equal(foodOf(k),null,k)
})
test('B1069: the bites together give exactly what the menu promises, and no bite comes too soon',()=>{
  for(const k of all){
    const f=foodOf(k),of=bitesIn(f);let heal=0,boost=0
    for(let left=of;left>0;left--){heal+=portion(f.heal||0,of,left);boost+=portion(f.boost||0,of,left)}
    assert.deepEqual([heal,boost],[f.heal||0,f.boost||0],k)
  }
  const burger=foodOf('purks:purks'),of=bitesIn(burger),stats={health:40,snack:{k:'purks:purks',left:of,b:0}}
  let now=1e6,n=0
  while(stats.snack){const r=takeBite(stats,burger,now);assert.ok(r);assert.equal(r.last,++n===of);assert.equal(stats.snack&&takeBite(stats,burger,now+100),null);now+=biteTime*1000}
  assert.deepEqual([n,stats.health],[of,40+burger.heal]);assert.equal(takeBite(stats,burger,now),null)
  stats.health=98;stats.snack={k:'purks:purks',left:2,b:0};takeBite(stats,burger,now);assert.equal(stats.health,100)
})
test('B1069: with food in the hand nothing more to eat is sold, groceries still are',()=>{
  const stats={money:50,health:50,snack:{k:'praad',left:2,b:0}},kribu=shopOf('kribu')
  assert.ok(offer(stats,itemOf(kribu,'kilusai')).why);assert.equal(buy(stats,kribu,'kilusai').ok,false);assert.equal(buy(stats,kribu,'jahu').ok,true)
  for(const deal of [buyGoods,take])assert.equal(deal(stats,goods[1]).ok,false)
  assert.equal(stats.money,48);assert.ok(!stats.debt)
})
test('B1069: the arm goes up once a bite, and odd food from a client is dropped',()=>{
  assert.deepEqual([lift(-1),lift(0),lift(biteTime)],[0,0,0]);assert.ok(lift(biteTime/2)>.99)
  for(const bad of [null,{},{k:'purks:purks',left:0},{k:'purks:purks',left:7},{k:'<b>',left:1},{k:'a'.repeat(40),left:1},{k:1,left:1}])assert.equal(validFood(bad),undefined)
})
