import test from 'node:test'
import assert from 'node:assert/strict'
import {OnKey} from '../public/on-key.js'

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

