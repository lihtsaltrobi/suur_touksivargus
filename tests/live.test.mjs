import test from 'node:test'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {parseLive,parsePath,pathLength,wrap} from '../dev/live-rules.mjs'

test('B1831: a command, its place and the flags it shares with dev/shots.mjs',()=>{
  const o=parseLive(['open','--url','http://127.0.0.1:8252','--time','20:30','--size','1280x720'])
  assert.equal(o.cmd,'open');assert.equal(o.url,'http://127.0.0.1:8252');assert.deepEqual(o.size,[1280,720]);assert.equal(o.idle,20)
  const s=parseLive(['shot','night','--spots','bridge,bus-stop','--time=21:00'])
  assert.equal(s.word,'night');assert.deepEqual(s.spots,['bridge','bus-stop']);assert.equal(s.place,true);assert.deepEqual(s.given,['spots','time'])
  // Negative coordinates are values, not flags; a picture of what is on the screen has no place.
  assert.deepEqual(parseLive(['go','--at','-691,1206,140']).at,[-691,1206,140])
  assert.deepEqual(parseLive(['go','--player','-5,7,90']).player,[-5,7,90])
  assert.equal(parseLive(['shot']).place,false)
  assert.equal(parseLive(['shot','--hud']).hud,true)
})
test('B1831: mistakes are said, not ignored',()=>{
  for(const bad of [[],['fly'],['open'],['go'],['go','x','--at','1,2'],['shot','a','b'],['shot','a/b'],['shot','--bogus','1'],['eval'],['eval','1','--file','a.js'],['drive'],
    ['drive','--path','1,2'],['drive','--path','1,2 3,4','--speed','0'],['shot','--at','1,2','--spots','bridge'],['go','--player','1'],['eval','1','--side','left'],['status','--timeout','999']])
    assert.throws(()=>parseLive(bad),undefined,bad.join(' '))
})
test('B1831: a path and its length',()=>{
  assert.deepEqual(parsePath('0,0 3,4; 3,10'),[[0,0],[3,4],[3,10]])
  assert.equal(pathLength(parsePath('0,0 3,4 3,10')),11)
})
test('B1831: page code gives its value whether it is an expression or a body',async()=>{
  const parses=s=>{try{new Script(s);return true}catch{return false}},run=c=>new Script(wrap(c,parses)).runInThisContext()
  assert.equal(await run('1+2'),3);assert.equal(await run('1+2;'),3)
  assert.deepEqual(await run('({a:1})'),{a:1})
  assert.equal(await run('const a=2;return a*2'),4)
  assert.equal(await run('await Promise.resolve(5)'),5)
  assert.equal(await run('return 7 // the end'),7);assert.equal(await run('8 // the end'),8)
})
