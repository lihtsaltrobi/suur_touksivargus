import test from 'node:test'
import assert from 'node:assert/strict'
import {menuFor,atCounter,meal,label,order} from '../public/eatery.js'
import {foodOf} from '../public/foods.js'
import {bitesIn,takeBite,validFood} from '../public/bite-rules.js'
import {priceOf} from '../public/shop-rules.js'
import {looks} from '../public/food-art.js'

const menu=(type,name='')=>menuFor({type,name,kind:'toitlustus'})
const types=['kohvik','restoran','baar ja pubi','tänavatoit','elamustoitlustus','taluturg ja väiketootja']

test('B1434 each venue type has its own three choices within reach of the counter',()=>{
  const menus=types.map(t=>menu(t))
  assert.equal(new Set(menus.map(m=>m.join())).size,types.length)
  for(const m of menus){
    assert.equal(new Set(m).size,3)
    assert.deepEqual([-2.6,0,2.6].map(x=>atCounter(m,x,-3.35)),m)
    assert.equal(atCounter(m,0,0),null)
    assert.equal(atCounter(m,5,-3.35),null)
  }
  assert.equal(menu('restoran')[1],'praad')
  assert.ok(!menu('kohvik').includes('praad')&&!menu('baar ja pubi').includes('praad'))
  assert.deepEqual(menu('Söögikoht','Jaama kohvik'),menu('kohvik'))
  assert.deepEqual(menu('Söögikoht','Jaama pubi'),menu('baar ja pubi'))
  assert.deepEqual(menu('Söögikoht','Kebab'),menu('tänavatoit'))
  assert.deepEqual(menu('Söögikoht'),menu('restoran'))
  assert.equal(menuFor({kind:'pood',type:'kohvik'}),null)
})

test('B1434 displayed meal, purchase, network hand and total effect agree',()=>{
  for(const key of new Set(types.flatMap(t=>menu(t)))){
    const item=meal(key),food=foodOf(key)
    assert.ok(item&&food,key)
    assert.equal(typeof looks[item.look],'function',key)
    assert.equal(item.name,food.name)
    const cost=key==='praad'?9:priceOf(item)
    const stats={money:cost,health:10}
    assert.ok(label(key).startsWith(food.name+' · €'+cost+' · '))
    assert.equal(order(stats,key).ok,true)
    assert.deepEqual(stats,{money:0,health:10})
    stats.snack=validFood({k:key,left:bitesIn(food)})
    assert.equal(stats.snack.k,key)
    let boost=0
    for(let i=1;i<=bitesIn(food);i++)boost+=takeBite(stats,food,i*1000).boost
    assert.equal(stats.snack,null)
    assert.equal(stats.health,10+(item.heal||0))
    assert.equal(boost,item.boost||0)
  }
})

test('B1434 refuses a second order, insufficient funds or an unrelated shop item without charging',()=>{
  for(const key of ['praad',...menu('kohvik')]){
    for(const stats of [{money:0},{money:50,snack:{k:'praad',left:2,b:0}}]){
      const before=structuredClone(stats)
      assert.equal(order(stats,key).ok,false)
      assert.deepEqual(stats,before)
    }
  }
  const wallet={money:900}
  for(const key of ['alma:automaat','rita:piim','praad:1','toString']){
    assert.equal(meal(key),null)
    assert.equal(order(wallet,key).ok,false)
  }
  assert.equal(wallet.money,900)
})
