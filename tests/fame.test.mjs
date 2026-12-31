// B2118: the reputation in five directions: the table of deeds is whole, one kind of deed never fills a direction, what is
// done no more fades, and only the server writes it.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/fame-rules.js'
import {fameStore,gaps} from '../server/fame.mjs'
import {maine,fameTick} from '../server/msg/fame.mjs'
import {reasons} from '../server/economy.mjs'
import {crimes} from '../public/chase.js'
import {deeds} from '../public/stats-rules.js'
const DAY=864e5,T=1.8e12,often=(k,n,b={},t=T)=>{for(let i=0;i<n;i++)b=R.done(b,k,t+i);return b}

test('B2118: every pay, crime and deed has a row in the table or a reason why not',()=>{
  const need=[...Object.keys(reasons).filter(k=>reasons[k].kind==='in'),...Object.keys(crimes),...Object.keys(deeds)]
  for(const k of need)assert.ok(!!R.acts[k]!==!!R.none[k],k+' must stand in fame-rules.js acts or none, and in one of them only')
  for(const [k,a] of Object.entries(R.acts)){
    assert.ok(Object.values(a.to).every(v=>Number.isFinite(v)&&Math.abs(v)<=R.most),k);assert.ok(a.half>=7&&a.why,k)
    assert.ok(Object.values(a.to).some(Boolean),k+' moves nothing')
  }
})
test('one deed over and over never fills a direction, many kinds do',()=>{
  for(const k in R.acts){const s=R.scores(often(k,2000),T);for(const side of R.keys)assert.ok(Math.abs(s[side])<=48,k+' '+side+' '+s[side])}
  let b={};for(const k of ['parcel','taxi','haul','business','desk','waste'])b=often(k,60,b)
  assert.ok(R.scores(b,T).trade>75)
})
test('the same deed brings less each time and is forgotten',()=>{
  const at=n=>R.scores(often('theft',n),T).law
  assert.ok(at(1)<0&&at(5)<at(1)&&at(40)<at(20)&&at(40)-at(20)>at(20)-at(1)&&at(400)>-48)
  const b=often('theft',30);assert.ok(Math.abs(R.scores(b,T+R.acts.theft.half*DAY).law)<Math.abs(R.scores(b,T).law)*.65)
  assert.deepEqual(R.tidy(b,T+400*DAY),{})
})
test('a deed may move the directions opposite ways',()=>{const s=R.scores(often('salakaup',20),T);assert.ok(s.under>20&&s.law<-8)})
test('the old score is a memory, not lost',()=>{
  const f=fameStore(':memory:',{before:()=>-60}),v=f.view('a',T);assert.ok(v.s.law<-10&&v.s.folk<-20&&v.s.under>5);assert.equal(f.tick(T).size,0);f.close()
})
test('the ledger and the police tell the server, soon again counts once, an unknown word nothing',()=>{
  const f=fameStore();f.hear('a','taxi',20,T);f.hear('a','taxi',20,T+1000);f.hear('a','shop',-5,T);f.hear('a','fine',-50,T);f.crime({uid:'b'},'theft',T);f.hear('a','__proto__',5,T)
  assert.deepEqual([...f.tick(T+2000)].sort(),['a','b'])
  const v=f.view('a',T+2000);assert.deepEqual(v.log.map(e=>e.k),['fine','taxi']);assert.ok(v.s.trade>0&&v.s.law<=0)
  f.hear('a','taxi',20,T+gaps.pay+1);f.tick(T+gaps.pay+1);assert.ok(f.view('a',T+gaps.pay+1).s.trade>v.s.trade);f.close()
})
test('a page cannot write its own reputation',()=>{
  const f=fameStore(),out=[],w={fame:f,peers:new Map(),send:(s,m)=>out.push(m)},p={uid:'a',room:'city'},say=(o,now,c={})=>maine.maine({maine:o},{s:1,p,now,c,w})
  for(const o of [{s:{law:100}},{did:'race'},{did:'thief'},{did:'constructor'},{test:{race:50}},'x',null])say(o,T)
  assert.deepEqual(f.view('a',T).s,{law:0,folk:0,under:0,trade:0,fame:0})
  say({did:'careful'},T);const once=f.view('a',T).s.law;assert.ok(once>0);say({did:'careful'},T+5000);assert.equal(f.view('a',T).s.law,once)
  w.peers.set(1,p);f.crime(p,'pedestrian',T);fameTick(w,T);assert.ok(out.at(-1).maine.s.folk<0);f.close()
})
