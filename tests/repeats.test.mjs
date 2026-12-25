import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {numbers,near,flat,slack,shared} from '../public/repeats-rules.js'

test('B1982: the numbers of a value, whatever holds them',()=>{
  const o=[]
  assert.equal(numbers(3,o),1);assert.equal(o[0],3)
  assert.equal(numbers(new T.Color(.1,.2,.3),o),3);assert.deepEqual(o.slice(0,3),[.1,.2,.3])
  assert.equal(numbers({x:1,y:2,z:3,w:4},o),4);assert.deepEqual(o,[1,2,3,4])
  assert.equal(numbers(new T.Vector2(5,6),o),2)
  for(const v of [null,undefined,[1,2],'a',new T.Matrix4()])assert.equal(numbers(v,o),-1)
})
test('B1982: a drift nobody sees is not sent, one that adds up is',()=>{
  const [rel,abs]=slack.color,held=[2,.5,0]
  assert.ok(near(held,[2.001,.5,0],3,rel,abs));assert.ok(!near(held,[2.01,.5,0],3,rel,abs))
  assert.ok(!near(held,[NaN,.5,0],3,rel,abs),'never kept when it cannot be told')
  assert.ok(near([1],[1],1));assert.ok(!near([1],[1+1e-7],1),'exact unless told otherwise')
  let have=1,sent=0
  for(let i=0;i<100;i++){const v=1+i*.0005;if(!near([have],[v],1,rel,abs)){have=v;sent++}assert.ok(Math.abs(have-v)<=.0022)}
  assert.ok(sent>5&&sent<40)
})
test('B1982: lists are laid out as three.js sends them',()=>{
  const out=new Float32Array(64),m=[new T.Matrix4().makeTranslation(1,2,3),new T.Matrix4()]
  assert.equal(flat(m,2,out),32);assert.deepEqual([...out.slice(12,16)],[1,2,3,1]);assert.equal(out[31],1)
  assert.equal(flat([new T.Vector4(1,2,3,4)],1,out),4);assert.deepEqual([...out.slice(0,4)],[1,2,3,4])
  assert.equal(flat([1,2,3],3,out),3)
  assert.equal(flat([],2,out),-1);assert.equal(flat(m,3,out),-1,'shorter than the program wants');assert.equal(flat(new Float32Array(99),99,out),-1)
})
test('B1982: what every material shares by reference is found, what three.js copies is not',()=>{
  const v={x:1,y:2,z:3},q=shared([{a:{value:v},b:{value:new T.Vector3()},c:{value:2},d:{value:[]},e:{value:null}},{f:{value:{x:0,y:0}},g:{value:new T.Color()}}])
  assert.deepEqual([...q.keys()],['a','f']);assert.equal(q.get('a').value,v)
  assert.equal(T.UniformsUtils.clone({a:{value:v}}).a.value,v,'three.js still hands a plain object on as it is')
  assert.ok(!near(q.get('a').held,[1,2,3],3),'sent the first time')
})
