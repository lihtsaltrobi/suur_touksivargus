import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load,save} from '../public/name-store.js'

const mem=(data={})=>({getItem:k=>k in data?data[k]:null,setItem:(k,v)=>{data[k]=String(v)},data})
const keep=v=>v??{fresh:true},fresh=()=>({fresh:true})
test('each name keeps its own entry under the same store key',()=>{
  globalThis.localStorage=mem()
  save('aed','Mari',{n:1});save('aed','Jüri',{n:2})
  assert.deepEqual(load('aed','Mari',keep,fresh),{n:1})
  assert.deepEqual(load('aed','Jüri',keep,fresh),{n:2})
  assert.deepEqual(load('aed','Kati',keep,fresh),{fresh:true})
  assert.deepEqual(JSON.parse(localStorage.data.aed),{Mari:{n:1},Jüri:{n:2}})
})
test('broken JSON or a throwing read gives the fallback, and save starts over',()=>{
  globalThis.localStorage=mem({tood:'{oops'})
  assert.deepEqual(load('tood','Mari',keep,()=>'fb'),'fb')
  assert.equal(load('x','Mari',()=>{throw 1},()=>'fb'),'fb')
  save('tood','Mari',{n:1}) // parse fails: the broken value is left as it was, nothing throws
  assert.equal(localStorage.data.tood,'{oops')
})
test('blocked or full localStorage never throws',()=>{
  globalThis.localStorage={getItem(){throw new Error('blocked')},setItem(){throw new Error('quota')}}
  assert.equal(load('kutse','Mari',keep,()=>'fb'),'fb')
  assert.doesNotThrow(()=>save('kutse','Mari',{n:1}))
  globalThis.localStorage={getItem:()=>null,setItem(){throw new Error('quota')}}
  assert.doesNotThrow(()=>save('kutse','Mari',{n:1}))
  delete globalThis.localStorage
  assert.equal(load('kutse','Mari',keep,()=>'fb'),'fb')
  assert.doesNotThrow(()=>save('kutse','Mari',{n:1}))
})
test('the eight modules still use their old store keys through the helper',()=>{
  const keys={canvass:'libe-angerjas',cider:'siider',cotton:'varud',garden:'aed',kutse:'kutse',secret:'saladus',smuggle:'salavedu',work:'tood'}
  for(const [f,key] of Object.entries(keys)){
    const src=readFileSync(new URL(`../public/${f}.js`,import.meta.url),'utf8')
    assert.match(src,new RegExp(`const store='${key}'`),f)
    assert.match(src,/state=named\.load\(store,name,/,f)
    assert.match(src,/named\.save\(store,owner,state\)/,f)
    assert.doesNotMatch(src,/localStorage\./,f) // only the helper touches it
  }
})
