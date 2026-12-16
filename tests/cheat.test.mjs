import test from 'node:test'
import assert from 'node:assert/strict'
import {watchCheats,applyCheat,applyMotherlode,HESOYAM,MOTHERLODE} from '../public/cheat.js'

function setup(){
  let pending=null
  const hits=[],opened=[],take=watchCheats({[HESOYAM]:()=>hits.push(HESOYAM),[MOTHERLODE]:()=>hits.push(MOTHERLODE)},f=>pending=f,()=>{pending=null})
  return {opened,hits,type:word=>[...word].map(c=>take(c,()=>opened.push(c))),wait(){const f=pending;pending=null;f?.()}}
}
test('typing either code fires it once and keeps every letter from the game',()=>{
  const t=setup()
  assert.ok(t.type(HESOYAM).every(Boolean));assert.deepEqual(t.hits,[HESOYAM])
  assert.ok(t.type(MOTHERLODE).every(Boolean));assert.deepEqual(t.hits,[HESOYAM,MOTHERLODE])
  t.wait();assert.deepEqual(t.opened,[])
  t.type(HESOYAM);assert.equal(t.hits.length,3)
})
test('a lone H or M still reaches the game after the pause',()=>{
  const t=setup()
  t.type('h');assert.deepEqual(t.opened,[]);t.wait();assert.deepEqual(t.opened,['h'])
  t.type('m');t.wait();assert.deepEqual(t.opened,['h','m'])
})
test('another key after a first letter reaches the game, and so does that letter',()=>{
  const t=setup()
  assert.deepEqual(t.type('hw'),[true,false]);assert.deepEqual(t.opened,['h'])
  assert.deepEqual(t.type('mw'),[true,false]);assert.deepEqual(t.opened,['h','m'])
  assert.deepEqual(t.type('esm'),[false,false,true])
})
test('switching from one code to the other mid-word starts the new one',()=>{
  const t=setup()
  t.type('hm');assert.deepEqual(t.opened,['h'])
  t.type('otherlode');assert.deepEqual(t.hits,[MOTHERLODE])
  t.type('motheh'+'esoyam');assert.deepEqual(t.hits,[MOTHERLODE,HESOYAM]);assert.deepEqual(t.opened,['h'])
})
test('a typo or a long pause starts the code over',()=>{
  const t=setup()
  t.type('hesx');t.type('oyam');t.type('mothx');t.type('erlode');assert.deepEqual(t.hits,[])
  t.type('mother');t.wait();t.type('lode');assert.deepEqual(t.hits,[])
  t.type('hes');t.wait();t.type('oyam');assert.deepEqual(t.hits,[])
  t.type('he'+HESOYAM);t.type('mo'+MOTHERLODE);assert.deepEqual(t.hits,[HESOYAM,MOTHERLODE])
})
test('HESOYAM heals, pays and repairs only a vehicle in use; MOTHERLODE only pays',()=>{
  const stats={health:20,money:250,ammo:3},p={ride:'Car',wear:3}
  applyCheat(stats,p)
  assert.deepEqual(stats,{health:100,money:250250,ammo:3});assert.equal(p.wear,0)
  const walker={ride:''};applyCheat(stats,walker);assert.deepEqual(walker,{ride:''})
  const poor={health:20,money:5,ammo:3};applyMotherlode(poor);assert.deepEqual(poor,{health:20,money:100005,ammo:3})
})
