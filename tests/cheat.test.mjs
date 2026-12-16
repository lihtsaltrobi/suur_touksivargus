import test from 'node:test'
import assert from 'node:assert/strict'
import {watchCheats,applyCheat,applyMotherlode,HESOYAM,MOTHERLODE} from '../public/cheat.js'

// type(word,gap) presses the letters gap ms apart: 60 is typing, 400 is one hotkey after another.
function setup(){
  let pending=null,clock=0
  const hits=[],opened=[],take=watchCheats({[HESOYAM]:()=>hits.push(HESOYAM),[MOTHERLODE]:()=>hits.push(MOTHERLODE)},f=>pending=f,()=>{pending=null})
  return {opened,hits,
    type:(word,gap=60)=>[...word].map(c=>take(c,()=>opened.push(c),clock+=gap)),
    wait(){clock+=1000;const f=pending;pending=null;f?.()}}
}
test('typing either code fires it once and keeps every letter from the game',()=>{
  const t=setup()
  assert.ok(t.type(HESOYAM).every(Boolean));assert.deepEqual(t.hits,[HESOYAM])
  assert.ok(t.type(MOTHERLODE).every(Boolean));assert.deepEqual(t.hits,[HESOYAM,MOTHERLODE])
  t.wait();assert.deepEqual(t.opened,[])
  t.type(HESOYAM,150);assert.equal(t.hits.length,3)
})
test('a lone H or M still reaches the game after the pause',()=>{
  const t=setup()
  t.type('h');assert.deepEqual(t.opened,[]);t.wait();assert.deepEqual(t.opened,['h'])
  t.type('m');t.wait();assert.deepEqual(t.opened,['h','m'])
})
test('a movement key after a first letter reaches the game, and so does that letter',()=>{
  const t=setup()
  assert.deepEqual(t.type('hw'),[true,false]);assert.deepEqual(t.opened,['h'])
  t.wait();assert.deepEqual(t.type('md'),[true,false]);assert.deepEqual(t.opened,['h','m'])
})
test('B930: HESBURGER and other words start nothing, codes still work after them',()=>{
  const t=setup()
  assert.ok(t.type('hesburger').every(Boolean));t.wait()
  assert.deepEqual(t.opened,[]);assert.deepEqual(t.hits,[])
  // An unknown word: only its first letter can be a hotkey, the rest is typing.
  t.wait();assert.deepEqual(t.type('kjeltom'),[false,true,true,true,true,true,true]);t.wait()
  assert.deepEqual(t.opened,[])
  t.wait();t.type('hesburger'+HESOYAM);t.wait();t.type('tere'+MOTHERLODE)
  assert.deepEqual(t.hits,[HESOYAM,MOTHERLODE]);t.wait();assert.deepEqual(t.opened,[])
})
test('B930: hotkeys pressed one at a time all reach the game',()=>{
  const t=setup()
  assert.deepEqual(t.type('ejlxe',400),[false,false,false,false,false])
  t.type('e',400);t.type('m',400);t.wait();assert.deepEqual(t.opened,['m'])
  // H then J slower than typing but before the pause: both are hotkeys.
  assert.deepEqual(t.type('hj',350),[true,false]);assert.deepEqual(t.opened,['m','h'])
})
test('B930: WASD always moves, mid-word or right before a hotkey',()=>{
  const t=setup()
  assert.deepEqual(t.type('wasdwasd',30),Array(8).fill(false))
  t.wait();t.type('tor');assert.deepEqual(t.type('wasd'),[false,false,false,false])
  t.wait();assert.deepEqual(t.type('w',400).concat(t.type('e',30)),[false,false])
  assert.deepEqual(t.type('d',400).concat(t.type('h',30)),[false,true]);t.wait();assert.deepEqual(t.opened,['h'])
})
test('switching from one code to the other mid-word starts the new one',()=>{
  const t=setup()
  t.type('hm');t.type('otherlode');assert.deepEqual(t.hits,[MOTHERLODE])
  t.type('motheh'+'esoyam');assert.deepEqual(t.hits,[MOTHERLODE,HESOYAM]);t.wait();assert.deepEqual(t.opened,[])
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
