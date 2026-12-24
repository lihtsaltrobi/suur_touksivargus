// B1984: from joining to the first picture: a tile that waits for a model holds up no other, the first picture's programs
// are made once, and the numbers of dev/first-load.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {begun,choose,HELD} from '../public/tile-build-rules.js'
import {lacks} from '../public/market.js'
import {fetchModels} from '../public/market-art.js'
import {square} from '../public/market-rules.js'
import {phases,frames,median,table} from '../dev/first-load-rules.mjs'

const src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
const tile=(x,z,o={})=>({x,z,dirty:true,...o})

test('a tile whose model is on its way is passed over for the next nearest, then begun when the model is in',()=>{
  const own=tile(0,0),beside=tile(300,0),far=tile(300,300);let here=false
  const next=now=>choose([own,beside,far].filter(t=>begun(t,t=>t===own&&!here,now)),undefined,10,0).next
  assert.equal(next(1000),beside)
  beside.dirty=false
  assert.equal(next(2000),far)
  here=true
  assert.equal(next(3000),own)
})
test('a model that never comes keeps its tile back for a while only',()=>{
  const t=tile(0,0)
  assert.equal(begun(t,()=>true,500),false)
  assert.equal(begun(t,()=>true,499+HELD),false)
  assert.equal(begun(t,()=>true,500+HELD),true)
  assert.equal(begun(tile(0,0),()=>false,0),true)
})
test('only the market\'s own tile waits for the market\'s file, and only while the market stands',async()=>{
  const x=Math.round(square.x/300)*300,z=Math.round(square.z/300)*300,winter=Date.UTC(2026,11,15,12),summer=Date.UTC(2026,6,15,12)
  assert.equal(lacks({x,z},summer),false)
  assert.equal(lacks({x:x+300,z},winter),false)
  assert.equal(lacks({x,z},winter),true)
  await fetchModels()
  assert.equal(lacks({x,z},winter),false)
})
test('the headlamp is in the scene before anything is drawn, the welcome screen too',()=>{
  const main=src('main.js')
  assert.ok(main.indexOf('headlamp()')>0&&main.indexOf('headlamp()')<main.indexOf('await join('))
})
test('the time to the first picture is told apart by what it waited for',()=>{
  const tiles=Object.fromEntries([...Array(9).keys()].map(i=>[i,{core:3000+i*10,built:4000+i*500}]))
  const L={form:1000,join:2000,lift:20000,tiles,linksAtLift:80,log:[{ms:18000,ready:8000}]}
  assert.deepEqual(phases(L),{form:1,think:1,data:1.1,build:4.9,programs:2,first:10,wait:18,total:20,tiles:9,links:80})
  assert.equal(phases({...L,log:[{ms:18000,ready:null}]}).first,0,'lifted at the limit: nothing was ready')
})
test('the frames after the lift, for twenty seconds',()=>{
  const L={lift:1000,after:900,late:3,gaps:[[500,300],[900,200],[2000,40],[3000,120],[30000,900]]}
  assert.deepEqual(frames(L),{worst:200,lost:220,over100:2,fps:45,late:3})
  assert.equal(median([3,1,2]),2);assert.equal(median([4,1,2,3]),2.5)
  assert.match(table([{root:'a',place:'b',cache:'cold',worst:100},{root:'a',place:'b',cache:'cold',worst:300}],true),/a b cold ×2.*200 \(100–300\)/)
})
