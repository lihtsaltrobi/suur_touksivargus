import test from 'node:test'
import assert from 'node:assert/strict'
import {OnKey,OneOf,Chain,onKeys} from '../public/on-key.js'

test('B1982: a table on its keys answers as a WeakMap does',()=>{
  const ours=new OnKey(),theirs=new WeakMap(),keys=[{},[1,2],()=>{},Object.freeze({a:1}),new Float32Array(3),new (class Q{})()],values=[1,0,null,undefined,false,{}]
  let seed=7;const rnd=n=>(seed=seed*16807%2147483647)%n
  for(let i=0;i<4000;i++){
    const k=keys[rnd(keys.length)],v=values[rnd(values.length)],what=rnd(4)
    if(what===0){assert.equal(ours.set(k,v),ours);theirs.set(k,v)}
    else if(what===1)assert.equal(ours.delete(k),theirs.delete(k))
    assert.equal(ours.get(k),theirs.get(k));assert.equal(ours.has(k),theirs.has(k))
  }
  for(const no of [undefined,null,3,'a']){assert.equal(ours.get(no),undefined);assert.equal(ours.has(no),false);assert.equal(ours.delete(no),false);assert.throws(()=>ours.set(no,1),TypeError)}
})

test('B1982: what copies a thing does not take its values along, and one made from another has its own',()=>{
  const t=new OnKey(),u=new OnKey(),a={x:1};t.set(a,'a')
  assert.deepEqual(Object.keys(a),['x']);assert.equal(JSON.stringify(a),'{"x":1}');assert.deepEqual(structuredClone(a),{x:1})
  for(const b of [{...a},Object.assign({},a),Object.create(a),Object.defineProperties({},Object.getOwnPropertyDescriptors(a))]){
    assert.equal(t.has(b),false);assert.equal(t.get(b),undefined);assert.equal(t.delete(b),false)
    t.set(b,'b');assert.equal(t.get(b),'b');assert.equal(t.get(a),'a');assert.equal(u.has(b),false)
  }
})

test('B1982: a table goes on from the WeakMap it takes over',()=>{
  const old=new WeakMap(),a={},b={};old.set(a,1).set(b,2)
  const t=new OnKey(old);assert.equal(t.get(a),1);t.set(a,3);assert.equal(t.get(a),3)
  assert.equal(t.delete(a),true);assert.equal(t.has(a),false);assert.equal(t.get(b),2)
})

test('B1982: of tables that share a place each knows only what is its own',()=>{
  const a=new OneOf(),b=new OneOf(),o={}
  a.set(o,1);assert.equal(a.get(o),1);assert.equal(b.has(o),false);assert.equal(b.delete(o),false)
  b.set(o,2);assert.equal(b.get(o),2);assert.equal(a.has(o),false);assert.equal(a.get(o),undefined)
  assert.equal(b.delete(o),true);assert.equal(b.has(o),false)
})

test('B1982: a chain of keys finds what three.js\'s ChainMap did',()=>{
  const c=new Chain(),d=new Chain(),[a,b,e,f]=[{},{},{},{}],keys=[a,b,e]
  c.set(keys,1);keys.length=0 // three.js uses one array for all its questions
  assert.equal(c.get([a,b,e]),1);assert.equal(c.get([a,b]),undefined);assert.equal(c.get([a,b,f]),undefined);assert.equal(d.get([a,b,e]),undefined)
  c.set([a,b,f],2);c.set([a,b,e],3);assert.equal(c.get([a,b,e]),3);assert.equal(c.get([a,b,f]),2)
  assert.equal(c.delete([a,b,e]),true);assert.equal(c.delete([a,b,e]),false);assert.equal(c.get([a,b,e]),undefined);assert.equal(c.get([a,b,f]),2)
})

test('B1982: a thing whose materials change does not gather what was drawn with the old ones',()=>{
  let now=0;const c=new Chain(undefined,()=>now),other=new Chain(),o={},stays={},far={};other.set([o,far],'other')
  for(let i=0;i<400;i++){now+=100;c.set([o,{}],i);c.get([o,stays])??c.set([o,stays],'stays')}
  let n=0;for(const s of Object.getOwnPropertySymbols(o))for(const v of o[s])if(Array.isArray(v))n=v.length
  assert.ok(n>2&&n<=60,'kept '+n);assert.equal(c.get([o,stays]),'stays');assert.equal(other.get([o,far]),'other')
})

test('B1982: three.js\'s own tables are replaced, each where it is asked',()=>{
  class Data{constructor(){this.data=new WeakMap()}}
  class Chains{constructor(){this.weakMaps={}}get(){}set(){}delete(){}getNode(s,c){let n=this.get([s,c]);if(!n)this.set([s,c],n={});return n}}
  const kept={},backend=new Data();backend.data.set(kept,'before')
  const nodes=Object.assign(new Data(),{nodeFrame:{updateMap:new WeakMap()},_createNodeBuilderState:b=>({observer:b.observer})})
  const r={info:{frame:0},backend,_nodes:nodes,_attributes:new Data(),_geometries:Object.assign(new Data(),{wireframes:new WeakMap(),attributeCall:new WeakMap()}),_objects:{chainMaps:{}},_renderContexts:{chainMaps:{}},_renderLists:{},_bundles:{},lighting:new Chains()}
  const t=onKeys(r)
  for(const m of [backend.data,nodes.data,r._attributes.data,r._geometries.data,r._geometries.attributeCall,nodes.nodeFrame.updateMap])assert.ok(m instanceof OnKey)
  assert.equal(backend.data.get(kept),'before')
  const map=r._objects.getChainMap('a');assert.ok(map instanceof Chain);assert.equal(r._objects.getChainMap('a'),map);assert.notEqual(r._objects.getChainMap(),map)
  const s={},c={};assert.equal(r.lighting.getNode(s,c),r.lighting.getNode(s,c));assert.notEqual(r.lighting.getNode(s,c),r.lighting.getNode(s,{}))
  const state=nodes._createNodeBuilderState({observer:{renderObjects:new WeakMap()}});assert.ok(state.observer.renderObjects instanceof OneOf)
  assert.equal(t.builder({}).getBindGroupsCache(),t.builder({}).getBindGroupsCache())
})

test('B1982: the tables stand in the three.js the game has',async()=>{
  const {readFileSync}=await import('node:fs'),text=readFileSync(new URL('../public/vendor/three.webgpu.min.js',import.meta.url),'utf8')
  for(const part of ['constructor(){this.data=new WeakMap}','constructor(){this.weakMaps={}}','getChainMap(e="default")','_getChainMap(e){','getBindGroupsCache(){','this.callHashCache=new','this.groupsData=new','this.attributeCall=new WeakMap','this.renderObjects=new WeakMap','this.updateBeforeMap=new WeakMap','this.lists=new','this.bundles=new'])assert.ok(text.includes(part),part)
})
