// B2238: how a chasing police car drives among people (police-care-rules.js, server/msg/hits.mjs)
import test from 'node:test'
import assert from 'node:assert/strict'
import {danger,manners,paceBy,careless,aside,seen,LULL,WIDE,MOST} from '../public/police-care-rules.js'
import {hits} from '../server/msg/hits.mjs'

test('stars, and one more for a crime of violence',()=>{
  assert.equal(danger(0,true),0);assert.equal(danger(5),1);assert.equal(danger(15),2);assert.equal(danger(15,true),3);assert.equal(danger(50),5);assert.equal(danger(50,true),5)
})
// Towards one who stands 30 m ahead: the speed at which the car is there, or where it stood.
const run=stars=>{let gap=30,v=14,slow=0,t=0;while(gap>0&&v>.01&&t<30){v=paceBy(stars,14,v,gap,.02);gap-=v*.02;t+=.02;if(!slow&&v<9)slow=gap}return {gap,v,slow}}
test('all stop before one who stands there; the more dangerous the player, the later',()=>{
  const q=[1,2,3,4,5].map(run)
  for(const o of q)assert.ok(o.gap>.3,JSON.stringify(o))
  for(let i=1;i<5;i++)assert.ok(q[i].slow<q[i-1].slow,'later at '+(i+1))
  assert.equal(paceBy(1,14,14,Infinity,.02),14);assert.ok(paceBy(1,14,0,Infinity,.1)>0)
})
test('nobody is run over up to three stars, seldom above, never twice in a row',()=>{
  for(const s of [0,1,2,3])assert.ok(!careless(s,1e9,0))
  for(const s of [4,5]){assert.ok(careless(s,1e9,0));assert.ok(!careless(s,1e9,.2));assert.ok(!careless(s,LULL-1,0));assert.ok(manners[s].careless<=.1)}
})
test('round one who stands there: to the nearer free side, clear of them, never far off its line',()=>{
  const any=()=>true
  assert.ok(aside(.5,0,[.5],any)<0);assert.ok(aside(-.5,0,[-.5],any)>0)
  for(const r of [-1,-.3,.4,1.1]){const t=aside(r,0,[r],any);assert.ok(Math.abs(t-r)>WIDE);assert.ok(Math.abs(t)<=MOST)}
  assert.ok(aside(.5,0,[.5,-1.3],any)>0);assert.equal(aside(.5,0,[.5,-1.3,2.5],any),null);assert.equal(aside(0,0,[0],()=>false),null)
})
test('ahead and to the right of a car',()=>{
  const o=seen({x:0,z:0},0,2,3,-10,{});assert.equal(o.ahead,8);assert.equal(o.right,3)
})
test('the server tells of a passer-by run over by the police only in a chase, near by and once a minute',()=>{
  const out=[],w={all:m=>out.push(m),wanted:null},p={id:1,room:'city',x:0,z:0,wanted:45},c={},m=(o={},police={})=>({contact:{id:'1,2,3',x:0,y:0,z:-2.4,police:{x:0,y:0,z:0,a:0,v:9,...police},...o}})
  const go=(msg,q=p,now=1e6,k=c)=>hits.contact(msg,{s:{},p:q,now,c:k,w})
  go(m(),{...p,wanted:0});go(m({id:5}));go(m({id:'x'}));go(m({},{x:900}));go(m({x:30}));go(m({},{v:NaN}));go(m({},{v:0}));assert.equal(out.length,0)
  go(m());assert.equal(out.length,1);assert.equal(out[0].contact.id,'1,2,3');assert.ok(out[0].contact.strength>3)
  go(m(),p,1e6+5000);assert.equal(out.length,1);go(m(),p,1e6+61000);assert.equal(out.length,2)
})
