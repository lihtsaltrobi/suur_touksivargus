import test from 'node:test'
import assert from 'node:assert/strict'
import {assign,flag,touch,drop,news,stand,RETURN} from '../public/plugins/ctf/rules.js'

const at=(t,dx=0)=>({...stand(t),x:dx})
const apply=(s,patch)=>({...s,...patch})

test('teams stay put and newcomers fill the smaller side',()=>{
  assert.deepEqual(assign({},[1]),{1:0})
  assert.deepEqual(assign({1:0},[1,2]),{1:0,2:1})
  assert.equal(assign({1:0,2:1},[1,2]),null)
  assert.deepEqual(assign({1:1,2:1},[1,2,3]),{1:1,2:1,3:0})
})

test('take, carry home and capture while the own flag is home',()=>{
  let s={}
  const members=[1,2]
  assert.equal(touch(s,0,1,at(0),members,0),null)
  s=apply(s,touch(s,0,1,at(1),members,0))
  assert.deepEqual(s.f1,{by:1})
  assert.equal(touch(s,1,2,at(1),members,0),null)
  // Blue's flag is taken too, so the capture waits.
  s=apply(s,touch(s,1,2,at(0),members,0))
  assert.equal(touch(s,0,1,at(0),members,0),null)
  s=apply(s,drop(s,1,2,{x:1,y:0,z:5},members,1000))
  assert.deepEqual(s.f0,{x:1,y:0,z:5,t:1000})
  assert.equal(news(flag({by:2},members,0),flag(s.f0,members,1000),0,String),'Sinine lipp kukkus maha')
  // Blue touches its dropped flag to return it, then captures.
  s=apply(s,touch(s,0,1,{x:1.5,y:0,z:5},members,2000))
  assert.equal(s.f0,null)
  s=apply(s,touch(s,0,1,at(0,.5),members,3000))
  assert.deepEqual([s.f1,s.scores,s.last],[null,[1,0],{by:1,team:0,t:3000}])
})

test('the third capture wins the round and resets everything',()=>{
  const s={scores:[2,1],f1:{by:1},f0:{by:2},round:4}
  assert.equal(touch(s,0,1,at(0),[1,2],0),null)
  const patch=touch({...s,f0:null},0,1,at(0),[1,2],9)
  assert.deepEqual(patch,{f0:null,f1:null,scores:[0,0],last:{by:1,team:0,t:9},won:{team:0,t:9},round:5})
})

test('a departed carrier or an old drop counts as home',()=>{
  assert.deepEqual(flag({by:3},[1,2],0),{home:true})
  assert.deepEqual(flag({x:1,z:2,t:0},[1],RETURN-1),{x:1,y:0,z:2,t:0})
  assert.deepEqual(flag({x:1,z:2,t:0},[1],RETURN),{home:true})
  assert.equal(drop({f1:{by:3}},0,3,{x:0,y:0,z:0},[1],0),null)
  assert.equal(news({home:true},{by:2},1,id=>'P'+id),'P2 võttis punase lipu')
  assert.equal(news({by:2},{home:true},1,String),'Punane lipp on oma kohal tagasi')
  assert.equal(news({by:2},{home:true},1,String,true),'')
})
