// B2327: crates on each other: they stand, fall from a blow, and one that is set down on another stays there.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fromWasm} from '../public/phys.js'
import {body,forms,strike,settle,yawed} from '../public/topple-rules.js'
import {flight} from '../public/grab-rules.js'
import {inside} from '../public/shapes.js'
import {normalAt} from '../public/crash.js'

const phys=await fromWasm(readFileSync(new URL('../public/tuum/phys.wasm',import.meta.url)))
const {com,half}=forms.crate,tall=half[1]*2
const crate=(i,x=0,z=0,over={})=>body({kind:'crate',form:forms.crate,at:[x,com+i*tall,z],q:yawed(i*.07),ref:{x,y:0,z},...over})
const go=list=>settle(list,{height:()=>0,walls:[],inside,normalAt,phys}),went=b=>Math.hypot(b.p[0]-b.from[0],b.p[2]-b.from[1])
test('a stack of five stands when a cone falls beside it',()=>{
  const stack=[0,1,2,3,4].map(i=>crate(i)),cone=body({kind:'cone',form:forms.cone,at:[1.4,forms.cone.com+.6,0],v:[0,0,.1],moving:true});cone.woke=true
  go([cone,...stack])
  for(const [i,b] of stack.entries())assert.ok(went(b)<.05&&Math.abs(b.p[1]-com-i*tall)<.05,'crate '+i+' '+b.p)
})
test('struck low it comes down, all five lie on the ground or on each other, and the same every time',()=>{
  const run=()=>{const stack=[0,1,2,3,4].map(i=>crate(i));strike(stack[0],0,7,.3,0);go(stack);return stack}
  const a=run(),b=run()
  assert.ok(a.some(o=>went(o)>1));assert.ok(Math.max(...a.map(o=>o.p[1]))<com+3.2*tall,'it is no stack of five any more')
  for(const o of a)assert.ok(o.p[1]>half[1]*.7,'none is in the ground: '+o.p)
  assert.deepEqual(a.map(o=>[...o.p]),b.map(o=>[...o.p]))
})
test('one let go right over another stays on it; one thrown flies some metres',()=>{
  const below=crate(0),f=flight(0,0,0),top=crate(1,.03,.02,{v:f.v,w:f.w,moving:true});top.p[1]+=.15;top.woke=true
  go([top,below]);assert.ok(Math.abs(top.p[1]-com-tall)<.06&&went(top)<.1,'it lies at '+top.p)
  const t=flight(6,2.5,0),b=crate(0,0,0,{v:t.v,w:t.w,moving:true});b.p[1]=1.2;b.woke=true;go([b]);assert.ok(b.p[2]<-2.5&&b.p[2]>-9,'thrown to '+b.p)
})
