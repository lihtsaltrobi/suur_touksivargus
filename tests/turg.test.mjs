// B2324: the smugglers' markets: the numbers, the goods on the way and the money.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/turg-rules.js'
import {spots} from '../public/turg-places.js'
import {turgKeeper} from '../server/turg.mjs'
import {sellers,meets,ends} from '../public/turg-lines.js'

const H=T.HOUR,t0=1.8e12
const purse=(cash,room=1e9)=>({cash,log:[],adjust(who,d,now,place,kind,why){if(this.cash+d<0)return null;this.cash+=d;this.log.push([why,d]);return {cash:this.cash}},room:()=>room,earn(who,n,now,why){this.cash+=n;this.log.push([why,n]);return {cash:this.cash}},
  fine(who,n){const took=Math.min(n,this.cash);this.cash-=took;return {took,state:{cash:this.cash}}}})
const at=m=>({uid:'u',id:1,room:'city',x:spots[m].x,z:spots[m].z,y:0})
test('every market has a place, a seller and words; every meeting has an end that is told',()=>{
  for(const m of T.M){assert.ok(spots[m],m);assert.ok(sellers[m]);assert.ok(Math.abs(Math.hypot(...spots[m].out)-1)<.01)}
  for(const [k,l] of Object.entries(T.meetings)){assert.ok(meets[k].wave);for(const how of l){assert.ok(meets[k].how[how]);for(let r=0;r<1;r+=.05)assert.ok(ends[T.ending(k,how,r,{udu:{n:3,paid:6}}).end],k+how)}}
})
test('buying raises the price and selling lowers it; there and back at once loses',()=>{
  for(const g of T.G){const mid=T.middle('s',t0,'tartu',g),cost=T.sum(mid,0,g,10,true),back=T.sum(mid,T.pushed(0,g,10,true),g,10,false);assert.ok(back<cost,g);assert.ok(T.pushed(0,g,10,true)>0&&T.pushed(0,g,10,false)<0)}
  assert.ok(Math.abs(T.fade(1,T.HALF)-.5)<1e-9);assert.equal(T.fade(.001,H),0)
})
test('bought in one town, sold in another: only what is over the price paid is earned',()=>{
  const k=turgKeeper(':memory:',{seed:'a'}),m=purse(500),p=at('kopli')
  assert.ok(k.buy({...p,x:p.x+50},'udu',5,t0,m).error,'only at the seller');assert.ok(k.buy(p,'nope',5,t0,m).error);assert.ok(k.buy(p,'udu',-5,t0,m).error);assert.ok(k.buy(p,'udu',NaN,t0,m).error)
  const b=k.buy(p,'udu',99,t0,m);assert.equal(b.n,10,'the pockets hold ten');assert.equal(m.cash,500-b.sum)
  const s=k.sell(at('tartu'),'udu',99,t0+H,m);assert.equal(s.n,10);assert.equal(m.cash,500-b.sum+s.sum)
  const by=Object.groupBy(m.log,q=>q[0]);if(s.gain>0)assert.equal(by.salakaup[0][1],s.gain);assert.equal(by['goods-back'][0][1],Math.min(s.sum,b.sum));assert.ok(k.sell(at('tartu'),'udu',1,t0+H,m).error)
  k.close()
})
test('a sale over the hour\'s earnings is refused whole and nothing is lost',()=>{
  const k=turgKeeper(':memory:',{seed:'a'}),m=purse(500,0);k.set('u',{bag:{kuld:{n:2,paid:1}}});assert.ok(k.sell(at('tartu'),'kuld',2,t0,m).error);assert.equal(k.of('u').bag.kuld.n,2);assert.equal(m.cash,500);k.close()
})
test('goods do not jump: they wait where they were bought',()=>{
  const k=turgKeeper(':memory:',{seed:'a'}),m=purse(500),a=at('kopli'),b=at('tartu');k.tick(t0,[a],new Set());k.buy(a,'udu',5,t0,m);k.tick(t0+1000,[a],new Set())
  assert.deepEqual(k.tick(t0+2000,[b],new Set()),[{who:'u',did:'maha',m:'kopli'}]);assert.equal(T.size(k.of('u').bag),0);assert.ok(k.fetch(b).error)
  const r=k.fetch(a);assert.equal(r.n,5);assert.equal(k.of('u').left,null);k.close()
})
test('an honest drive keeps them, meets somebody at last, and nothing is traded before the answer',()=>{
  const k=turgKeeper(':memory:',{seed:'a'}),m=purse(5000),a=at('kopli');k.buy(a,'udu',10,t0,m);let q={...a},now=t0,met=null
  for(let i=0;i<4000&&!met;i++){now+=1000;q={...q,x:q.x+30};const o=k.tick(now,[q],new Set());assert.ok(!o.some(e=>e.did==='maha'));met=o.find(e=>e.did==='kohtumine')}
  assert.ok(met);assert.ok(k.sell(at('tartu'),'udu',1,now,m).error);const l=T.meetings[k.of('u').meet];assert.equal(k.answer(q,'nope',now,m),null);assert.ok(k.answer(q,l[0],now,m).end);assert.equal(k.of('u').meet,'');k.close()
})
test('the boot goes with the car',()=>{
  const k=turgKeeper(':memory:',{seed:'a'}),m=purse(5000),a=at('kopli'),car={id:'c1',type:'sedan'};const b=k.buy(a,'udu',30,t0,m,car);assert.equal(b.n,30);assert.equal(k.of('u').boot.bag.udu.n,20)
  assert.equal(k.sell(at('kopli'),'udu',30,t0,m,null).n,10,'without the car only the pockets');k.tick(t0,[a],new Set(['c1']));assert.deepEqual(k.tick(t0+1000,[a],new Set()),[{who:'u',did:'auto-kadus'}]);assert.equal(k.of('u').boot,null);k.close()
})
test('an arrest takes the goods; the hiding place keeps them',()=>{
  const k=turgKeeper(':memory:',{seed:'a'}),m=purse(5000),a=at('kopli');k.buy(a,'udu',10,t0,m);assert.equal(k.hide(a,'udu',4).n,4);assert.ok(k.hide(at('tartu'),'udu',1).error);assert.ok(k.caught('u'));assert.equal(T.size(k.of('u').bag),0);assert.equal(k.of('u').hid.udu.n,4);assert.equal(k.hide(a,'udu',-9).n,4);k.close()
})
test('rumours are partly wrong',()=>{let n=0,ok=0;for(let i=0;i<4000;i++)for(const q of T.rumour('s',t0+i*T.EVENT)){n++;if(T.eventOf('s',q.k,q.m,q.g)===q.e)ok++}assert.ok(n>500);assert.ok(ok/n>.5&&ok/n<.9,String(ok/n))})
