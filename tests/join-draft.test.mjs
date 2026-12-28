// B2040: a change of the renderer on the welcome screen loads the page again; the name and the look come back.
import test from 'node:test'
import assert from 'node:assert/strict'
import {taken,filled,read} from '../public/join-draft.js'
const form=()=>({elements:[
  {tagName:'INPUT',type:'text',name:'nickname',value:'',maxLength:16},
  ...[0,1,2].map(i=>({tagName:'INPUT',type:'radio',name:'character',checked:i===0})),
  {tagName:'SELECT',type:'select-one',name:'hair',selectedIndex:0,options:[1,2,3]},
  {tagName:'SELECT',type:'select-one',name:'start',selectedIndex:1,options:[1,2],closest:q=>q==='#start'},
  {tagName:'BUTTON',type:'submit',name:''}]})
test('the name, the colours and the lists are taken and put back; the start place keeps itself',()=>{
  const a=form();a.elements[0].value='Tõnu';a.elements[1].checked=false;a.elements[3].checked=true;a.elements[4].selectedIndex=2
  const d=taken(a);assert.deepEqual(d,{nickname:'Tõnu',character:2,hair:2})
  const b=form();filled(b,JSON.parse(JSON.stringify(d)));assert.deepEqual(taken(b),d);assert.equal(b.elements[1].checked,false)
})
test('what does not fit is left as it was',()=>{
  const b=form();filled(b,{hair:9,nickname:'x'.repeat(40),character:'1'});assert.equal(b.elements[4].selectedIndex,0);assert.equal(b.elements[0].value.length,16);assert.equal(b.elements[1].checked,true)
  filled(b,null)
})
test('an old or broken one is none',()=>{
  const now=1e12,ok=JSON.stringify({at:now-1000,scene:'card',fields:{nickname:'A'}})
  assert.equal(read(ok,now).scene,'card');assert.equal(read(ok,now+11*60e3),null);assert.equal(read(ok,now-5000),null);assert.equal(read('{',now),null);assert.equal(read(null,now),null);assert.equal(read('{"at":1}',2),null)
})
