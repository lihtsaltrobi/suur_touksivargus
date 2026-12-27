import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {fakeCanvas} from './helpers/canvas.mjs'
import {T} from '../public/art.js'
import {market,built,solids,crowd} from '../public/market.js'
import {marketLight,fetchModels} from '../public/market-art.js'
import {faults} from '../public/tile-guard.js'
import {looks,marketJob,layMarket,buffersOf,order,add,addFigure} from '../public/market-mesh-rules.js'
import {finish} from '../public/build-steps.js'
import {huts,shows,foodGoods,train,poles,tables} from '../public/market-layout.js'

const tile=()=>({x:600,z:0,g:new T.Group(),height:()=>0,keep:[],solids:[]})
const winter=Date.parse('2026-12-17T10:00Z')
const solid=(x,z,w,d,h,a)=>({x,z,w,d,h,a})
const triangles=m=>(m.geometry.index||m.geometry.attributes.position).count/3

test('a tile builds the market in small steps and ends with a handful of meshes',async t=>{
  // Only the canvas for the signs needs a browser.
  globalThis.document=fakeCanvas()
  t.after(()=>{delete globalThis.document;built.clear()})
  const area=tile(),steps=market(area,solid,winter)
  let n=0
  for(let r=steps.next();!r.done;r=steps.next()){
    // Everything that stands in the way is there from the first step.
    assert.equal(area.solids.length,solids(solid,()=>0).length)
    if(r.value==='wait')await fetchModels()
    n++
  }
  assert.ok(n>huts.length*2,'a step for each hut and each seller, not one long frame: '+n)
  const g=area.g.getObjectByName('Jõuluturg'),big=g.children.filter(o=>o.isMesh&&o.name)
  // B1688: the houses, the goods, the people, the lamps and the sheet on the ground: five draws and the signs.
  assert.deepEqual(big.map(m=>m.name),['Jõuluturu majad','Jõuluturu kaup','Jõuluturu rahvas','Jõulutuled','Jõuluturu maa'])
  assert.ok(g.getObjectByName('Jõulutuled').userData.lamps>3000)
  assert.ok(big.reduce((s,m)=>s+triangles(m),0)<330e3)
  assert.equal([...built].length,1)
  const {folk,people}=[...built][0]
  assert.equal(people.length,crowd().length)
  assert.equal(people.at(-1).from+people.at(-1).count,folk.geometry.attributes.position.count)
  for(const m of big)for(const v of m.geometry.attributes.position.array)if(!Number.isFinite(v))assert.fail(m.name)
})

// B1979: as B1962 did it, a seller throws.
test('a seller that throws is left out and told, and the market stands',async t=>{
  globalThis.document=fakeCanvas();t.mock.method(console,'error',()=>{})
  const h=huts[2],{k}=h;let once=true
  Object.defineProperty(h,'k',{configurable:true,get(){if(once){once=false;throw TypeError('matrixOf is not a function')}return k}})
  t.after(()=>{delete globalThis.document;built.clear();Object.defineProperty(h,'k',{value:k,writable:true,enumerable:true,configurable:true});faults.length=0})
  await fetchModels()
  const area=tile(),steps=market(area,solid,winter);for(let r=steps.next();!r.done;r=steps.next());
  assert.equal(faults.length,1);assert.equal(faults[0].part,'jõuluturu müüja');assert.deepEqual(faults[0].tile,[600,0]);assert.deepEqual([faults[0].x,faults[0].z],[Math.round(h.x),Math.round(h.z)])
  assert.equal(console.error.mock.callCount(),1)
  assert.ok(area.g.getObjectByName('Jõuluturu kaup')&&area.g.getObjectByName('Jõuluturu rahvas'))
  assert.equal([...built][0].people.length,crowd().length)
})
test('closed markets and other tiles add no work to the build queue',()=>{
  for(const [area,time] of [[tile(),Date.parse('2026-07-01')],[{...tile(),x:0},winter]]){
    assert.equal(market(area,solid,time).next().done,true)
    assert.equal(area.g.children.length,0)
    assert.equal(area.solids.length,0)
  }
})

test('the file from Blender holds every model, only known looks, and stays small',async()=>{
  const url=new URL('../public/models/market.glb',import.meta.url),M=await fetchModels()
  assert.ok((await stat(url)).size<800e3)
  for(const k of ['Long','Gable','Booth','Tree','Star','Carousel','Spin','Stage','Loco','Coach','Pole','Table'])assert.ok(M[k]?.parts.length,k)
  for(const k of [...foodGoods,...Object.values(shows).map(s=>s.goods)])assert.ok(M['Goods_'+k]?.parts.length,k)
  for(const [k,m] of Object.entries(M))for(const [look] of m.parts)assert.ok(look in looks,k+' '+look)
  // A hut and its parts fit what collides.
  for(const h of huts){assert.ok(M[h.kind].bulbs.length>50);assert.ok(h.show===undefined||shows[h.show].line.length<90)}
  assert.ok(train.every(v=>M[v.kind])&&poles.length&&tables.length)
  // The game does not ask for it at the start: only a tile with the open market does.
  assert.ok(!(await readFile(new URL('../public/sport-model.js',import.meta.url),'utf8')).includes('market.glb'))
})

test('B1982 what the tile worker gets is plain and in small parts, and it joins the same arrays as the page',async()=>{
  const M=await fetchModels(),geo=new T.BoxGeometry(.4,1.7,.3).toNonIndexed();geo.setAttribute('color',new T.BufferAttribute(new Float32Array(108).fill(.4),3))
  const big=order(),fine=order(),folk=order(),at={x:3,y:.2,z:-4,a:.7}
  for(const k of ['Long','Long','Tree'])add(big,k,at,{light:[[0,2,0,1]],wood:1,bare:true})
  add(fine,[['iron',new Float32Array([0,0,0,1,0,0,0,1,0])]],at);assert.equal(addFigure(folk,geo,at,.3,.2),36);addFigure(folk,geo,at,.6,.2);assert.equal(folk.n,72)
  const {job,parts}=marketJob(M,{big,fine,folk},[[1,2,3,1,0],[1,3,3,1.5,1]],[[0,1,0,1,0]])
  assert.equal(Object.keys(job).filter(k=>k[0]==='m').length,2,'a model goes once')
  // As tile-pool.js sends it and tile-worker.js puts it together.
  const rest={...job},had={};for(const keys of parts)for(const k of keys){Object.assign(had,structuredClone({[k]:rest[k]}));delete rest[k]}
  assert.deepEqual(Object.keys(rest),['pots','lights','lit'])
  const page=finish(layMarket(job)),worker=finish(layMarket({...had,...structuredClone(rest)}))
  assert.deepEqual(worker,page)
  assert.ok(page.big.at.length>3e4);assert.equal(page.folk.at.length,216);assert.equal(page.sparks.lamps,2);assert.equal(page.sparks.at.length,36)
  const all=buffersOf(page);assert.equal(all.length,3*3+4+1);assert.equal(new Set(all).size,all.length)
  assert.ok(!Object.values(job).some(v=>v?.isBufferAttribute))
})

test('the lamps burn low by day and full at night',()=>{
  assert.ok(marketLight(0)<.2);assert.equal(marketLight(1),1);assert.ok(marketLight(.5)>marketLight(.2))
})
