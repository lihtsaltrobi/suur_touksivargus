import test from 'node:test'
import assert from 'node:assert/strict'
import {ingredients,recipes,fresh,revive,rows,canBake,buy,bake,collect,progress,eat,stand,standSpot} from '../public/bake-rules.js'
import {shop,shelves,spotAt,tillSpot} from '../public/errand-rules.js'

const stock=(p,need)=>{for(const [k,n] of Object.entries(need))p.have[k]=(p.have[k]||0)+n;return p}
test('every recipe uses known ingredients and heals',()=>{
  assert.ok(Object.keys(recipes).length>=4)
  for(const r of Object.values(recipes)){
    assert.ok(r.heal>0&&r.ms>=3000&&r.ms<=5000)
    for(const [k,n] of Object.entries(r.need))assert.ok(ingredients[k]&&n>0,k)
  }
})
test('the recipe rows tell what is there and what is missing',()=>{
  const p=fresh();p.have={jahu:1,piim:2}
  assert.deepEqual(rows(p,'pannkoogid').map(r=>[r.k,r.have,r.need,r.ok]),[['jahu',1,1,true],['piim',2,2,true],['munad',0,1,false]])
  assert.equal(canBake(p,'pannkoogid'),false);p.have.munad=1;assert.ok(canBake(p,'pannkoogid'))
  assert.equal(canBake(p,'nope'),false)
})
test('baking takes the ingredients exactly once and gives the bake once',()=>{
  const p=stock(stock(fresh(),recipes.õunakook.need),{jahu:1,õunad:3}),t=1000
  assert.ok(bake(p,'õunakook',t));assert.equal(bake(p,'õunakook',t),false)
  assert.deepEqual(p.have,{jahu:1,õunad:3})
  assert.equal(collect(p,t+100),null);assert.ok(progress(p,t+recipes.õunakook.ms/2)>.4)
  assert.equal(collect(p,t+recipes.õunakook.ms),'õunakook');assert.equal(collect(p,t+1e6),null)
  assert.deepEqual(p.bakes,{õunakook:1});assert.equal(p.oven,null)
})
test('buying costs money, eating restores health once',()=>{
  const p=fresh(),stats={money:3,health:50}
  assert.ok(buy(p,stats,'jahu'));assert.equal(stats.money,1);assert.equal(buy(p,stats,'jahu'),false);assert.equal(buy(p,stats,'x'),false)
  assert.equal(eat(p,'pannkoogid',stats),0);p.bakes.pannkoogid=1
  assert.equal(eat(p,'pannkoogid',stats),20);assert.equal(stats.health,70);assert.equal(eat(p,'pannkoogid',stats),0)
  p.bakes.õunakook=1;stats.health=90;eat(p,'õunakook',stats);assert.equal(stats.health,100)
})
test('a saved pantry comes back clean',()=>{
  const p=revive({have:{jahu:3,bad:2,piim:-1,munad:1.5},bakes:{piparkoogid:2,x:1},oven:{k:'pannkoogid',done:5}})
  assert.deepEqual(p,{have:{jahu:3},bakes:{piparkoogid:2},oven:{k:'pannkoogid',done:5}})
  assert.deepEqual(revive(null),fresh());assert.equal(revive({oven:{k:'x',done:1}}).oven,null)
})
test('the baking stand has its own place in the shop',()=>{
  assert.ok(Math.abs(stand.x)<shop.w/2-1.2&&Math.abs(stand.z)<shop.d/2)
  for(const q of [...shelves.map(spotAt),tillSpot])assert.ok(Math.hypot(q.x-standSpot.x,q.z-standSpot.z)>1.5)
})
