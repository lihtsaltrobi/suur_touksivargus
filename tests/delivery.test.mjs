import test from 'node:test'
import assert from 'node:assert/strict'
import {brands,brandIds,hex} from '../public/delivery-brands.js'
import {dishes,keyOf,dishOf,cuisineOf,carries,menuOf,prepOf,feeFor,eateries,order,etaOf,refundOf,reach} from '../public/delivery-rules.js'
import {foodOf} from '../public/foods.js'
import {looks} from '../public/food-art.js'
import {bitesIn,validFood} from '../public/bite-rules.js'
import {makePurse,wallet} from '../public/purse.js'

const pizzeria={id:'p2',kind:'toitlustus',type:'restoran',name:'Pizzeria Napoli',x:100,z:0}
const kohvik={id:'kl',kind:'toitlustus',type:'kohvik',name:'Kohvik Lumi',x:0,z:300}

test('B1615: the brands live in one module with their names and colours, Bolt in its own green',()=>{
  assert.deepEqual(brandIds,['bolt','wolt'])
  assert.equal(brands.bolt.color,'#34d186')
  assert.equal(brands.wolt.color,'#009de0')
  for(const b of Object.values(brands))assert.ok(b.name&&b.food&&/^#[0-9a-f]{6}$/.test(b.dark))
  assert.equal(hex('#34d186'),0x34d186)
})

test('B1615: every delivered dish is food in the hand: a drawing, bites and a key the server accepts',()=>{
  dishes.forEach((d,i)=>{
    const key=keyOf(i),food=foodOf(key)
    assert.ok(food,key);assert.equal(dishOf(key),d)
    assert.ok(looks[food.look],d.name+' has no drawing')
    assert.ok(validFood({k:key,left:bitesIn(food)}),key)
    assert.ok(d.heal>0||d.boost>0,d.name)
    assert.ok(Number.isInteger(d.price)&&d.price>0)
  })
  assert.equal(foodOf('kuller:999'),null)
  assert.equal(dishOf('kuller:x'),null)
})

test('B1615: a place\'s kitchen comes from its name and type, its menu and prices stay the same',()=>{
  assert.equal(cuisineOf(pizzeria),'pizza')
  assert.equal(cuisineOf(kohvik),'cafe')
  assert.equal(cuisineOf({name:'Sushi Bar Kala',type:'restoran'}),'sushi')
  assert.equal(cuisineOf({name:'Vana Kõrts',type:'restoran'}),'pub')
  assert.equal(cuisineOf({name:'Kalamaja söögituba',type:'restoran'}),'home')
  const menu=menuOf(pizzeria)
  assert.deepEqual(menu,menuOf({...pizzeria}))
  assert.ok(menu.filter(m=>dishes[m.i].kind==='pizza').length===4)
  for(const m of menu)assert.ok(Math.abs(m.price-dishes[m.i].price)<=1&&m.price>=2)
  for(const s of ['a','b','c','d','e','f','g','h'])assert.ok(carries({id:s},'bolt')||carries({id:s},'wolt'),'on one app at least')
  assert.ok(prepOf(pizzeria)>=20&&prepOf(pizzeria)<=45)
})

test('B1615: the apps list the open eateries nearby first, with the brand\'s fee',()=>{
  assert.equal(feeFor('bolt',100),2);assert.equal(feeFor('bolt',1400),4);assert.equal(feeFor('wolt',100),3);assert.equal(feeFor('wolt',99999),6)
  const far={...pizzeria,id:'far',x:reach+10},shop={id:'s',kind:'pood',name:'Pood',x:5,z:5}
  const id=brandIds.find(b=>carries(pizzeria,b)&&carries(kohvik,b))
  const list=eateries([kohvik,pizzeria,far,shop,{...pizzeria}],0,0,id,{minutes:13*60,day:3})
  assert.deepEqual(list.map(q=>q.name),['Pizzeria Napoli','Kohvik Lumi'])
  assert.equal(list[0].fee,feeFor(id,100))
  // At 10 the restaurant is not open yet, the café is: the open one first.
  const morning=eateries([pizzeria,kohvik],0,0,id,{minutes:10*60,day:3})
  assert.deepEqual(morning.map(q=>[q.name,q.open]),[['Kohvik Lumi',true],['Pizzeria Napoli',false]])
})

test('B1615: an order costs the menu price and the fee; a forged price is refused; cancelling gives back',()=>{
  const m=menuOf(pizzeria)[0]
  const o=order('wolt',pizzeria,m,0,0,1000)
  assert.equal(o.total,m.price+feeFor('wolt',100))
  assert.equal(o.ready,1000+prepOf(pizzeria)*1000)
  assert.equal(order('wolt',pizzeria,{...m,price:1},0,0,1000),null)
  assert.equal(order('wolt',pizzeria,{i:9999,price:1},0,0,1000),null)
  assert.equal(order('uber',pizzeria,m,0,0,1000),null)
  // The time left: the kitchen, then the way.
  assert.ok(etaOf(o,1000,850)>etaOf(o,o.ready,850))
  assert.ok(etaOf(o,o.ready,100,true)<etaOf(o,o.ready,1000,true))
  // While cooking all of it back, on the way half the dish, a courier that gave up all of it; never more than paid.
  assert.equal(refundOf(o),o.total)
  const riding={...o,phase:'ride'}
  assert.equal(refundOf(riding),Math.floor(o.price/2))
  assert.equal(refundOf(riding,'timeout'),o.total)
  assert.equal(refundOf(null),0)
})

test('B1615: the purse pays an order only once the server has taken the money',async()=>{
  const sent=[]
  const p=makePurse({tab:'tab-food0001',later:f=>f(),wait:()=>{}}),stats=wallet({},p)
  p.bind({send:o=>sent.push(o),online:()=>true})
  p.hello();sent.shift()
  p.receive({cash:20,rev:1,ack:0,hello:true})
  assert.deepEqual(await p.pay(30,'food-order'),{ok:false,text:'Raha ei jätku · makse jäi tegemata'})
  assert.equal(sent.length,0)
  const ok=p.pay(14,'food-order')
  assert.deepEqual(sent.shift(),{money:{seq:1,d:-14,why:'food-order',clamp:undefined}})
  assert.equal(stats.money,6)
  p.receive({cash:6,rev:2,ack:1,result:{seq:1,ok:true,d:-14}})
  assert.equal((await ok).ok,true)
  // Another tab spent it first: refused, and the cash is back.
  const no=p.pay(5,'food-order')
  p.receive({cash:2,rev:3,ack:2,result:{seq:2,ok:false,why:'short'}})
  assert.equal((await no).ok,false)
  assert.equal(stats.money,2)
})
