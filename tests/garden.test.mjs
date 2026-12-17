import test from 'node:test'
import assert from 'node:assert/strict'
import {minute,plants,wetFor,away,fresh,revive,step,stageOf,ripe,dry,buy,plant,water,feed,harvest,clear,bedAt,bedNear,stand,beds} from '../public/garden-rules.js'
import {ingredients,recipes} from '../public/bake-rules.js'

const M=n=>n*minute
const sown=(k='maasikas',t=0)=>{const s=fresh();s.seeds[k]=1;assert.ok(plant(s,0,k,t));return s}
test('every crop is a pantry ingredient and a recipe uses each new one',()=>{
  for(const v of Object.values(plants))assert.ok(ingredients[v.crop],v.crop)
  for(const c of ['rabarber','maasikad','sõstrad','viinamarjad'])
    assert.ok(Object.values(recipes).some(r=>r.need[c]),c)
  assert.ok(recipes.rabarberikook.need.rabarber)
})
test('a watered plant goes through the four stages in game time',()=>{
  const s=sown(),q=s.plots[0],{grow}=plants.maasikas
  assert.equal(stageOf(q),0)
  step(q,M(grow/3));assert.equal(stageOf(q),1)
  water(s,0,M(grow/3))
  step(q,M(grow*2/3));assert.equal(stageOf(q),2)
  water(s,0,M(grow*2/3))
  step(q,M(grow));assert.ok(ripe(q))
})
test('a dry plant stops growing until watered again',()=>{
  const s=sown('õunapuu'),q=s.plots[0]
  step(q,M(wetFor));const g=q.g;assert.equal(g,wetFor)
  assert.ok(dry(q,M(wetFor)))
  step(q,M(wetFor*3));assert.equal(q.g,g)
  assert.ok(water(s,0,M(wetFor*3)));assert.ok(!dry(q,M(wetFor*3)))
  step(q,M(wetFor*3+10));assert.ok(Math.abs(q.g-g-10)<1e-9)
})
test('fertiliser doubles one stage once and offline catch-up is capped',()=>{
  const s=sown('rabarber'),q=s.plots[0];s.feed=2
  assert.ok(feed(s,0,0));assert.equal(feed(s,0,0),false);assert.equal(s.feed,1)
  step(q,M(20));assert.equal(q.g,40) // stage edge is at 40 for a 120 min plant
  step(q,M(30));assert.ok(Math.abs(q.g-50)<1e-9) // next stage at normal speed
  assert.ok(feed(s,0,M(30)));assert.equal(s.feed,0)
  const r=sown('õunapuu',0).plots[0];r.wet=1e15
  step(r,M(away*10));assert.equal(r.g,Math.min(away,plants.õunapuu.grow))
})
test('harvest gives the crop once and the plant grows again',()=>{
  const s=sown('õunapuu'),q=s.plots[0]
  assert.equal(harvest(s,0,M(10)),null)
  q.g=plants.õunapuu.grow;assert.deepEqual(harvest(s,0,M(10)),{crop:'õunad',n:3})
  assert.equal(harvest(s,0,M(10)),null);assert.equal(stageOf(q),1);assert.equal(water(s,0,M(10)),true)
  assert.ok(clear(s,0));assert.equal(s.plots[0],null);assert.equal(water(s,0,M(10)),false)
})
test('seedlings cost money and are needed to plant',()=>{
  const s=fresh(),stats={money:9}
  assert.equal(plant(s,0,'õunapuu',0),false)
  assert.ok(buy(s,stats,'õunapuu'));assert.equal(stats.money,1);assert.equal(buy(s,stats,'maasikas'),false)
  assert.ok(buy(s,stats,'väetis'));assert.deepEqual([s.seeds,s.feed,stats.money],[{õunapuu:1},1,0])
  assert.equal(buy(s,{money:99},'x'),false)
  assert.ok(plant(s,2,'õunapuu',5));assert.equal(plant(s,2,'õunapuu',5),false);assert.deepEqual(s.seeds,{})
})
test('a saved garden comes back clean',()=>{
  const s=revive({seeds:{maasikas:2,x:1,rabarber:-1},feed:3,plots:[{k:'rabarber',g:500,at:1,wet:2,fed:1},{k:'x',g:1,at:1,wet:1},'bad',null,null,null,{k:'maasikas',g:1,at:1,wet:1}]})
  assert.deepEqual(s.seeds,{maasikas:2});assert.equal(s.feed,3);assert.equal(s.plots.length,beds)
  assert.deepEqual(s.plots[0],{k:'rabarber',g:120,at:1,wet:2,fed:1});assert.deepEqual(s.plots.slice(1),[null,null,null,null,null])
  assert.deepEqual(revive(null),fresh())
})
test('beds and the stand do not overlap',()=>{
  for(let i=0;i<beds;i++){assert.equal(bedNear(bedAt(i)),i);assert.ok(Math.hypot(bedAt(i).x-stand.x,bedAt(i).z-stand.z)>3)}
  assert.equal(bedNear(stand),-1)
})
