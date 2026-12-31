// B2121: how one stands with the parties and gangs: the server's own numbers, a reason for each change, one real effect a group; and the
// pacts of players' gangs, which both leaders must want.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as R from '../public/ties-rules.js'
import {tieStore} from '../server/ties.mjs'
import {ties,tiesTick} from '../server/msg/ties.mjs'
import {crewStore} from '../server/crew.mjs'
import {moneyStore} from '../server/money.mjs'
import {parties,cost} from '../public/election-rules.js'
import {targets,fresh,at,lads,hitter} from '../public/mob-rules.js'
const T=1.8e12

test('every party and gang has a tie with an effect both ways or one way; the parties are the made-up ones',()=>{
  assert.deepEqual(R.keys.filter(R.isParty),parties.map(q=>q.id))
  for(const k of R.keys){assert.ok(R.effect(k,60));assert.equal(R.effect(k,0),'');assert.equal(R.levelOf(0),'Ükskõik')}
  for(const k in R.against)assert.equal(R.against[R.against[k]],k)
})
test('helping one party upsets the other; one deed over and over moves less and less; all fades',()=>{
  let b={};for(let i=0;i<5;i++)for(const [k,a] of R.touches('tousk','leaflet'))b=R.did(b,k,a,T+i)
  const v=R.view(b,T+5);assert.ok(v.tousk.n>20&&v.ratas.n<0&&v.kass.n===0);assert.equal(v.tousk.why,'leaflet');assert.ok(v.tousk.d<7)
  for(let i=0;i<500;i++)b=R.did(b,'tousk','vote',T+9);assert.ok(b.tousk.n<=100);assert.ok(R.view(b,T+90*864e5).tousk.n<20)
  let s={};for(let d=0;d<40;d++)for(const p of parties)for(const [k,a] of R.touches(p.id,'leaflet'))s=R.did(s,k,a,T+d)
  assert.ok(Object.values(R.view(s,T+40)).every(e=>e.n<60),'nobody is an ally of all')
})
test('prices: a friend of the party in power pays a little less, an enemy gets no discount, nobody pays more than others',()=>{
  const base=10,c=cost('seapraad','food',base);assert.ok(R.priceBy(40,base,c)<c);assert.equal(R.priceBy(-40,base,c),base);assert.equal(R.priceBy(0,base,c),c)
  const d=cost('seapraad','drink',4);assert.equal(R.priceBy(-40,4,d),d);assert.equal(R.priceBy(40,4,d),d)
})
test('the masked gang leaves a friend alone until the friend hits them',()=>{
  const s=fresh(T),o=at(T,0,T+1000),q={id:1,uid:'a',name:'Mari',room:'city',x:o.x,z:o.z}
  assert.ok(targets(s,[q],T+1000).length);assert.equal(targets(s,[q],T+1000,()=>true).length,0);s.hits[hitter(q)]=5;assert.ok(targets(s,[q],T+1000,()=>true).length);assert.ok(lads.length)
})
test('a page says only whose side it took, seldom, and cannot write a number',()=>{
  const f=tieStore(),out=[],w={ties:f,peers:new Map(),send:(s,m)=>out.push(m)},p={uid:'a',room:'city'},c={};let now=T;const say=o=>ties.suhted({suhted:o},{s:1,p,now:now+=1000,c,w})
  for(const o of [{polva:100},{kaklus:'tousk'},{kaklus:'constructor'},{test:[['polva','backed',50]]},'x',null])say(o)
  assert.ok(Object.values(f.view('a',now)).every(e=>e.n===0))
  say({kaklus:'polva'});say({kaklus:'polva'});const v=f.view('a',now);assert.equal(v.polva.n,14);assert.equal(v.voru.n,-10)
  w.peers.set(1,p);tiesTick(w,now);assert.equal(out.at(-1).suhted.polva.n,14);f.hear('a','salakaup',20,now);tiesTick(w,now);assert.equal(out.at(-1).suhted.sukk.n,3);f.close()
})
test('two gangs: an alliance needs both leaders, spares the other’s district, and ends when one is taken',()=>{
  const money=moneyStore(),f=crewStore(':memory:',money),mk=(u,n)=>{money.open(u,'t',T);money.adjust(u,1000,T,'cash','bourse','test');const r=f.make(u,n,{name:n+' kamp',colour:1,sign:'kilu'},T);assert.ok(r.id,JSON.stringify(r));return r.id}
  const a=mk('a','Aabits'),b=mk('b','Beebi');f.test(b,{infl:{nomme:40}},T)
  f.join('c','Cc',a,T);assert.equal(f.pact('c',b,'liit',T).error,'leader');assert.equal(f.pact('a',a,'liit',T).error,'self');assert.equal(f.pact('a',999,'liit',T).error,'nocrew');assert.equal(f.pact('a',b,'xx',T).error,'busy')
  assert.equal(f.pact('a',b,'liit',T).did,'pakkus');assert.deepEqual(f.pacts(b).map(o=>[o.id,o.ask,o.mine]),[[a,'liit',false]])
  const n=()=>f.view(b,'b',T).infl.nomme.n;f.deed('a','thief','nomme',T);assert.equal(n(),36)
  assert.equal(f.pact('b',a,'liit',T).did,'jah');assert.equal(f.pacts(a)[0].kind,'liit');f.deed('a','mob','nomme',T);assert.equal(n(),36)
  assert.equal(f.pact('a',b,'soda',T+1000).error,'soon');assert.equal(f.pact('a',b,'soda',T+R.PACTGAP).kind,'soda');f.test(a,{infl:{nomme:0},fresh:true},T+R.PACTGAP);f.deed('a','mob','nomme',T+R.PACTGAP);assert.equal(n(),24)
  assert.equal(f.pact('a',b,'lopp',T+3*R.PACTGAP).error,'busy');f.pact('b',a,'rahu',T+3*R.PACTGAP);assert.equal(f.pact('a',b,'rahu',T+3*R.PACTGAP).kind,'rahu')
  f.test(a,{infl:{nomme:22}},T+3*R.PACTGAP);const r=f.deed('a','job','nomme',T+3*R.PACTGAP);assert.ok(r.turned&&r.from===b);assert.equal(f.pacts(b)[0].kind,'rivaal');assert.ok(f.pacts(b)[0].why.includes('Nõmme'))
  f.leave('b',T+4*R.PACTGAP);assert.equal(f.pacts(a).length,0);f.close();money.close()
})
