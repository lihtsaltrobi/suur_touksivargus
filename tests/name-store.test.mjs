import test from 'node:test'
import assert from 'node:assert/strict'
import {load,save} from '../public/name-store.js'
import {browser,memoryStorage} from './helpers/browser.mjs'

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
// B1379: loads the real modules (tests/helpers/browser.mjs) and drives their load and save,
// instead of matching their source: same store keys, one entry per name, nothing else touched.
test('the eight modules still keep progress per name under their old store keys',async()=>{
  browser()
  const {share,testObject}=await import('../public/game.js')
  const {jobs}=await import('../public/work-rules.js')
  for(const f of ['canvass','cider','cotton','garden','kutse','secret','smuggle','work'])await import(`../public/${f}.js`)
  const job=jobs[0].id
  // [testApi name, store key, Mari's saved entry, what loading it must give]
  const cases=[['canvass','libe-angerjas',{n:2},s=>s.n===2],['cider','siider',{on:true},s=>s.on],
    ['cotton','varud',{ready:[5]},s=>s.ready[0]===5],['garden','aed',{feed:2},s=>s.feed===2],
    ['kutse','kutse',{letter:true},s=>s.letter],['secret','saladus',{talks:2},s=>s.talks===2],
    ['smuggle','salavedu',{trips:2},s=>s.trips===2],['tood','tood',{until:{[job]:5}},s=>s.until[job]===5]]
  for(const [api,key,entry,loaded] of cases){
    const m=testObject()[api]
    globalThis.localStorage=memoryStorage({[key]:JSON.stringify({Mari:entry,Jüri:{other:1}})})
    share({p:{name:'Mari'}});m.load()
    assert.ok(loaded(m.state),api+' reads Mari\'s entry')
    m.save()
    const saved=JSON.parse(localStorage.data[key])
    assert.deepEqual(saved.Jüri,{other:1},api+' keeps the other names')
    assert.deepEqual(saved.Mari,JSON.parse(JSON.stringify(m.state)),api)
    share({p:{name:'Kati'}});m.load()
    assert.ok(!loaded(m.state),api+' gives a new name a fresh state')
    assert.deepEqual(new Set(localStorage.calls.map(c=>c[1])),new Set([key]),api+' uses only its own key')
  }
  share({p:undefined})
})
