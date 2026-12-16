import test from 'node:test'
import assert from 'node:assert/strict'
import {watchCheat,applyCheat,WORD} from '../public/cheat.js'

function setup(){
  let pending=null,hits=0
  const opened=[],take=watchCheat(()=>hits++,f=>pending=f,()=>{pending=null})
  return {opened,hits:()=>hits,type:word=>[...word].map(c=>take(c,()=>opened.push(c))),wait(){const f=pending;pending=null;f?.()}}
}
test('typing the code fires once and keeps every letter from the game',()=>{
  const t=setup()
  assert.ok(t.type(WORD).every(Boolean))
  assert.equal(t.hits(),1);t.wait();assert.deepEqual(t.opened,[])
  t.type(WORD);assert.equal(t.hits(),2)
})
test('a lone H still opens the controls after the pause',()=>{
  const t=setup()
  t.type('h');assert.deepEqual(t.opened,[]);t.wait();assert.deepEqual(t.opened,['h'])
})
test('another key after H reaches the game, and so does the H',()=>{
  const t=setup()
  assert.deepEqual(t.type('hw'),[true,false]);assert.deepEqual(t.opened,['h'])
  assert.deepEqual(t.type('esm'),[false,false,false])
})
test('a typo or a long pause starts the code over',()=>{
  const t=setup()
  t.type('hesx');t.type('oyam');assert.equal(t.hits(),0)
  t.type('hes');t.wait();t.type('oyam');assert.equal(t.hits(),0)
  t.type('he'+WORD);assert.equal(t.hits(),1)
})
test('the code heals, pays and repairs only a vehicle in use',()=>{
  const stats={health:20,money:250,ammo:3},p={ride:'Car',wear:3}
  applyCheat(stats,p)
  assert.deepEqual(stats,{health:100,money:250250,ammo:3});assert.equal(p.wear,0)
  const walker={ride:''};applyCheat(stats,walker);assert.deepEqual(walker,{ride:''})
})
