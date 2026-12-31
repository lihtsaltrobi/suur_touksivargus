import test from 'node:test'
import assert from 'node:assert/strict'
import {told,valid,formOf,turnOf,slowed,FAST} from '../public/craft-fall-rules.js'
import {body,settle,sample,pose} from '../public/topple-rules.js'
import {falls} from '../public/fall-core.js'
import {inside} from '../public/city.js'
import {normalAt} from '../public/crash.js'
import {load} from '../public/phys.js'

const phys=falls.phys=await load(),marks=[0,1,2,10,11,12,14,15]
const ways={heli:{k:0,a:.4,p:-.2,r:.1,v:[-6,-3,-12],w:.5},plane:{k:1,a:0,p:-.3,r:.2,v:[0,-9,-50]},jet:{k:2,a:1,p:-.2,r:-.3,v:[-70,-20,-60]},airliner:{k:10,a:0,p:-.1,r:.1,v:[0,-8,-80]}}
// Falls from `high` onto level ground, with walls: its last pose and the most it went.
function fall(f,high=12,walls=[]){
  const form=formOf(f.k),b=body({kind:'Kukkunud',kg:form.kg,made:'body',form,at:[0,high+form.com,0],q:turnOf(f.a,f.p,f.r),v:slowed(f.v),w:[0,f.w||0,0],moving:true,reach:f.k?75:45})
  settle([b],{height:()=>0,walls,inside,normalAt,phys})
  return {b,form}
}
test('B2332: what the pilot tells is short, checked, and nothing else passes',()=>{
  for(const f of Object.values(ways)){const e=told(f);assert.ok(valid(e),JSON.stringify(e));assert.ok(JSON.stringify(e).length<200)}
  assert.ok(valid(told({...ways.heli,t:'kotkas',c:0xff0000,i:'craft:ab12'})))
  for(const bad of [null,{},{...told(ways.heli),v:[1,2]},{...told(ways.heli),v:[1,NaN,2]},{...told(ways.heli),k:99},{...told(ways.heli),a:1e9},{...told(ways.heli),t:'<b>',c:1},{...told(ways.heli),i:'plane'}])assert.ok(!valid(bad),JSON.stringify(bad))
})
test('B2332: every craft that can be flown has a body whose points lie round its middle',()=>{
  for(const k of marks){const f=formOf(k);assert.ok(f.points.length>=8&&f.points.length<=32,k+' has '+f.points.length);const y=f.points.map(q=>q[1]);assert.ok(Math.min(...y)<0&&Math.max(...y)>0);assert.ok(Math.abs(Math.min(...y)+f.com)<1e-9)}
})
test('B2332: it comes to rest on the ground, not in it and not in the air, near where it fell',()=>{
  for(const [name,f] of Object.entries(ways)){
    const {b,form}=fall(f),r=Math.max(...form.points.map(q=>Math.hypot(...q)))
    assert.ok(b.p.every(Number.isFinite),name);assert.ok(b.p[1]>.2&&b.p[1]<r+.2,name+' lies at '+b.p[1]);assert.ok(Math.hypot(b.p[0],b.p[2])<130,name+' went '+Math.hypot(b.p[0],b.p[2]))
    assert.ok(b.way||b.code||b.trace,name)
  }
})
test('B2332: far out on the map it is played where it fell',()=>{
  const X=-536,Z=4033,form=formOf(0),b=body({kind:'Kukkunud',kg:form.kg,made:'body',form,at:[X,14+form.com,Z],q:turnOf(0,-.2,.1),v:[-3,-8,-6],w:[0,.4,0],moving:true,reach:45})
  b.home={x:b.p[0],y:b.p[1],z:b.p[2]};settle([b],{height:()=>0,walls:[],inside,normalAt,phys});const s=pose()
  assert.ok(b.way.end>.5)
  for(let t=0;t<=b.way.end+1;t+=.1){sample(b.way,t,s);assert.ok(Math.hypot(s.p[0]-X,s.p[2]-Z)<40&&s.p[1]<20&&s.p[1]>0,t+': '+s.p)}
})
test('B2332: against a house it falls down before it',()=>{
  const wall={x:0,z:-14,w:60,d:8,h:30,a:0,c:1,s:0},{b}=fall({k:0,a:0,p:-.2,r:0,v:[0,0,-16]},18,[wall])
  assert.ok(b.p[2]>-12,'at z '+b.p[2]);assert.ok(b.p[1]<4,'at y '+b.p[1])
})
test('B2332: a jet does not slide on through half the town',()=>{const v=slowed([-70,-60,-60]);assert.ok(Math.hypot(v[0],v[2])<=FAST+1e-9&&v[1]===-FAST)})
